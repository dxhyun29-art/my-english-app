import React from 'react';
import { ArrowRight } from 'lucide-react';
import { MovieExpression } from '../types';

interface VocabularyPageProps {
  expressions: MovieExpression[];
  onGoToVideo: () => void;
}

export const VocabularyPage: React.FC<VocabularyPageProps> = ({
  expressions,
  onGoToVideo,
}) => {
  return (
    <section className="space-y-8 max-w-4xl mx-auto py-2 sm:py-4">
      <div className="space-y-2.5">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2E4A32]">
          사용한 주요 어휘 {expressions.length}개
        </h1>
        <p className="text-base sm:text-lg text-[#4F5D61] leading-relaxed">
          30초 애니메이션 영상에 등장하는 영화 속 핵심 영어 표현을 먼저 확인해 보세요.
        </p>
      </div>

      {/* Vocabulary Table matching reference layout */}
      <div className="bg-white border border-[#DCE3D7] rounded-xl overflow-hidden shadow-sm">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#334E36] text-white">
              <th
                scope="col"
                className="px-3.5 sm:px-5 py-3.5 sm:py-4 text-sm sm:text-lg font-bold border-r border-[#49674C] w-[38%]"
              >
                표현
              </th>
              <th
                scope="col"
                className="px-3.5 sm:px-5 py-3.5 sm:py-4 text-sm sm:text-lg font-bold border-r border-[#49674C] w-[38%]"
              >
                뜻
              </th>
              <th
                scope="col"
                className="px-3.5 sm:px-5 py-3.5 sm:py-4 text-sm sm:text-lg font-bold w-[24%]"
              >
                영화
              </th>
            </tr>
          </thead>
          <tbody>
            {expressions.map((item, idx) => (
              <tr
                key={item.id}
                className={
                  idx % 2 === 0
                    ? 'bg-[#F5F7F2] border-t border-[#E1E7DC]'
                    : 'bg-white border-t border-[#E1E7DC]'
                }
              >
                <td className="px-3.5 sm:px-5 py-3.5 sm:py-5 text-sm sm:text-lg font-bold text-[#2D4730] border-r border-[#E1E7DC] align-top">
                  {item.expression}
                </td>
                <td className="px-3.5 sm:px-5 py-3.5 sm:py-5 text-sm sm:text-lg font-medium text-[#36403B] border-r border-[#E1E7DC] align-top">
                  {item.koreanMeaning}
                </td>
                <td className="px-3.5 sm:px-5 py-3.5 sm:py-5 text-sm sm:text-lg font-medium text-[#46514C] align-top">
                  {item.movie}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Big Primary Action Button to Watch the Video */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onGoToVideo}
          className="w-full sm:w-auto min-h-[54px] px-8 py-3.5 rounded-xl bg-[#334E36] hover:bg-[#283E2B] text-white font-semibold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-sm"
        >
          <span>영상 보러 가기</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
};
