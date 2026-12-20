import type { Meta } from '../lib/types';

export default function Footer({ meta }: { meta: Meta }) {
  return (
    <footer className="foot">
      <div className="foot-inner">
        {meta.notice && (
          <p className="foot-notice">
            <span className="foot-notice-tag">데이터 안내</span>
            {meta.notice}
          </p>
        )}
        <div className="foot-grid">
          <div>
            <p className="foot-source">
              <a href={meta.source_url} target="_blank" rel="noopener noreferrer">
                출처: GenRank.com
              </a>
              <span>
                {' '}
                · {meta.week_label}주 ({meta.week_start} 시작) · {meta.edition} 에디션
                {meta.methodology_version ? ` · 방법론 ${meta.methodology_version}` : ''}
              </span>
            </p>
            <p className="foot-fine">
              GenRank.com 점수는 AI 서비스 6곳이 답변에서 브랜드를 얼마나 자주, 앞에서 언급했는지를 가중 합산한 값이에요. 품질·매출·인지도 순위가
              아니며 같은 카테고리·같은 주 안에서만 비교할 수 있어요.
            </p>
          </div>
          <div className="foot-right">
            <span>AI 6인의 선택 — GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작</span>
            <span>
              데이터 갱신: {meta.generated_at ? new Date(meta.generated_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) : '–'}
            </span>
            <span>
              <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer">
                GenRank.com API v2 문서
              </a>{' '}
              ·{' '}
              <a href="https://www.genrank.com/terms#data-license" target="_blank" rel="noopener noreferrer">
                데이터 이용 조건
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
