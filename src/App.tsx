import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import {
  DEFAULT_EXPRESSIONS,
  DEFAULT_SCENE_CONFIG,
  DEFAULT_STORYBOARD,
} from './data/presets';
import { AnimationStyle, BeatClipAudio, BeatKey, SceneConfig, StoryboardBeat } from './types';
import { getWavDurationSec } from './utils/audio';
import { exportFullFilmVideo } from './utils/videoExport';
import { VocabularyPage } from './components/VocabularyPage';
import { Step4Video } from './components/Step4Video';

type PageView = 'vocabulary' | 'video';

export default function App() {
  const [page, setPage] = useState<PageView>('vocabulary');
  const [scene, setScene] = useState<SceneConfig>(DEFAULT_SCENE_CONFIG);
  const [audioMap, setAudioMap] = useState<Partial<Record<BeatKey, BeatClipAudio>>>({});
  const [isGeneratingAllAudio, setIsGeneratingAllAudio] = useState(false);
  const [generatingAudioBeatId, setGeneratingAudioBeatId] = useState<BeatKey | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportPercent, setExportPercent] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);

  const generateBeatTts = async (
    beat: StoryboardBeat,
    options?: { force?: boolean; retryOn429?: boolean }
  ): Promise<BeatClipAudio> => {
    const callOnce = async () => {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: beat.englishLines,
          voiceName: scene.voiceName,
          mood: beat.mood,
          force: options?.force ?? false,
        }),
      });
      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await response.json()
        : { error: `Voice API returned status ${response.status}.` };
      return { response, data };
    };

    let { response, data } = await callOnce();
    if (response.status === 429 && options?.retryOn429 !== false) {
      await new Promise((r) => setTimeout(r, 2500));
      ({ response, data } = await callOnce());
    }

    if (!response.ok || !data.audioBase64) {
      throw new Error(data.error || `Failed to generate voiceover for ${beat.label}.`);
    }
    return {
      beatId: beat.id,
      audioBase64: data.audioBase64,
      mimeType: data.mimeType || 'audio/wav',
      durationSec: getWavDurationSec(data.audioBase64),
      spokenText: beat.englishLines,
    };
  };

  const handleGenerateSingleBeatAudio = async (beat: StoryboardBeat) => {
    setAudioNotice(null);
    setGeneratingAudioBeatId(beat.id);
    try {
      const clip = await generateBeatTts(beat, { force: Boolean(audioMap[beat.id]) });
      setAudioMap((prev) => ({ ...prev, [beat.id]: clip }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice generation unavailable.';
      setAudioNotice(
        `${msg} Browser English voice will play automatically during video playback.`
      );
    } finally {
      setGeneratingAudioBeatId(null);
    }
  };

  const handleGenerateAllAudio = async () => {
    setAudioNotice(null);
    setIsGeneratingAllAudio(true);
    const forceRegenerate = DEFAULT_STORYBOARD.every((b) => Boolean(audioMap[b.id]?.audioBase64));
    try {
      for (let i = 0; i < DEFAULT_STORYBOARD.length; i++) {
        const beat = DEFAULT_STORYBOARD[i];
        if (!forceRegenerate && audioMap[beat.id]?.audioBase64) continue;
        setGeneratingAudioBeatId(beat.id);
        const clip = await generateBeatTts(beat, { force: forceRegenerate });
        setAudioMap((prev) => ({ ...prev, [beat.id]: clip }));
        if (i < DEFAULT_STORYBOARD.length - 1) {
          await new Promise((r) => setTimeout(r, 400));
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice generation unavailable.';
      setAudioNotice(
        `${msg} Browser English voice will play automatically during video playback.`
      );
    } finally {
      setGeneratingAudioBeatId(null);
      setIsGeneratingAllAudio(false);
    }
  };

  // Preload Gemini TTS voiceovers in the background while viewing vocabulary page
  useEffect(() => {
    void handleGenerateAllAudio();
  }, []);

  const handleStyleChange = (style: AnimationStyle) => {
    setScene((prev) => ({ ...prev, style }));
  };

  const handleNavigate = (nextPage: PageView) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadVideo = async () => {
    setExportError(null);
    setIsExporting(true);
    setExportPercent(0);
    try {
      const blob = await exportFullFilmVideo({
        beats: DEFAULT_STORYBOARD,
        style: scene.style,
        look: scene.look,
        audioMap,
        authorName: 'Dahyun',
        onProgress: (pct) => setExportPercent(pct),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'the-night-before-the-exam.webm';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to export video in this browser.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F5] text-[#1E292B]">
      {/* Header with 2-page switch (1. 주요 어휘 -> 2. 영상) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E3E6E1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('vocabulary')}
            className="text-base sm:text-lg font-bold tracking-tight text-[#1E292B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            The Night Before The Exam
          </button>

          <nav aria-label="Pages" className="flex items-center gap-4 sm:gap-6 text-sm font-medium text-[#556367]">
            <button
              type="button"
              onClick={() => handleNavigate('vocabulary')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                page === 'vocabulary'
                  ? 'text-[#1E292B] border-[#334E36] font-semibold'
                  : 'border-transparent hover:text-[#1E292B]'
              }`}
            >
              1. 주요 어휘
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('video')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                page === 'video'
                  ? 'text-[#1E292B] border-[#3B5B6D] font-semibold'
                  : 'border-transparent hover:text-[#1E292B]'
              }`}
            >
              2. Video
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {page === 'vocabulary' ? (
              <button
                type="button"
                onClick={() => handleNavigate('video')}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#334E36] hover:bg-[#283E2B] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                영상 보기
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDownloadVideo}
                disabled={isExporting}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#3B5B6D] hover:bg-[#304B5A] disabled:opacity-70 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {isExporting ? `Exporting (${exportPercent}%)` : 'Download 30s Video'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6">
        {page === 'vocabulary' ? (
          <VocabularyPage
            expressions={DEFAULT_EXPRESSIONS}
            onGoToVideo={() => handleNavigate('video')}
          />
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => handleNavigate('vocabulary')}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white border border-[#DCE1DA] hover:bg-[#EFF2EE] text-sm font-medium text-[#2E3C40] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>주요 어휘 다시 보기</span>
            </button>

            {exportError && (
              <div
                role="alert"
                className="bg-[#FDF2F2] border border-[#E5B8B8] rounded-2xl p-4 text-sm text-[#822B2B]"
              >
                {exportError}
              </div>
            )}

            <Step4Video
              beats={DEFAULT_STORYBOARD}
              scene={scene}
              audioMap={audioMap}
              onChangeStyle={handleStyleChange}
              onGenerateAllAudio={handleGenerateAllAudio}
              onGenerateSingleBeatAudio={handleGenerateSingleBeatAudio}
              generatingBeatId={generatingAudioBeatId}
              isGeneratingAllAudio={isGeneratingAllAudio}
              audioNotice={audioNotice}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-[#E3E6E1] bg-white/60 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[#556367]">
          <span>The Night Before The Exam · 30-Second Animated Clip</span>
          <span>Made with Google AI Studio · Script by [Dahyun]</span>
        </div>
      </footer>
    </div>
  );
}
