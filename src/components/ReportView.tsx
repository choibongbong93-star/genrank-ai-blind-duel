import type { CategoryRow, EntityConsensus, Meta } from '../lib/types';
import { useCategoryBundle } from '../lib/useBundle';
import { compactNumber, pct } from '../lib/format';
import CategoryChips from './CategoryChips';
import Gauge from './Gauge';
import DonutChart from './DonutChart';
import AgreementMatrix from './AgreementMatrix';
import { SHORT_SURFACE_NAMES } from './RadarChart';
import { IconArrow, IconBars, IconSpark } from './Icons';

interface Props {
  meta: Meta;
  categories: CategoryRow[];
  selectedKey: string | null;
  onSelectKey: (key: string) => void;
  onOpenCompare: () => void;
}

function EntityBars({ entity, colors }: { entity: EntityConsensus; colors: Record<string, string> }) {
  const max = Math.max(...entity.rates.map((r) => r.rate), 0.001);
  return (
    <div className="ebars">
      {entity.rates.map((r) => (
        <div key={r.surface_id} className="ebar-row">
          <span className="ebar-name">{SHORT_SURFACE_NAMES[r.surface_id] || r.surface_id}</span>
          <span className="ebar-track">
            <i style={{ width: `${Math.max(4, (r.rate / max) * 100)}%`, background: colors[r.surface_id] || '#D7FF3F' }} />
          </span>
          <span className="ebar-val">{pct(r.rate, 1)}</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportView({ meta, categories, selectedKey, onSelectKey, onOpenCompare }: Props) {
  const { loading, bundle, error } = useCategoryBundle(selectedKey);
  if (!selectedKey) return <p className="empty-note">카테고리를 선택해 주세요.</p>;

  const analysis = bundle?.analysis;
  const surfaces = bundle?.matrix.surfaces || [];
  const colors = Object.fromEntries(surfaces.map((s) => [s.id, s.color || '#D7FF3F']));
  const overallTop1 = bundle?.rankings[0]?.name || '';

  return (
    <section className="report">
      <div className="view-head">
        <div>
          <p className="eyebrow">AI 편향 리포트</p>
          <h2 className="view-title">
            {bundle ? (
              <>
                <span aria-hidden="true">{bundle.category.emoji}</span> {bundle.category.name} — AI 6곳은 한마음이었을까?
              </>
            ) : (
              '불러오는 중…'
            )}
          </h2>
          {bundle && (
            <p className="view-meta">
              질문 {bundle.category.questions ?? '–'} · 브랜드 {compactNumber(bundle.category.brands)}개 · {meta.week_label}주 ({meta.edition} 에디션) · 방법론 {meta.methodology_version || 'v7.2'} · 출처: GenRank.com
            </p>
          )}
        </div>
        {bundle && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenCompare}>
            <IconBars width={15} height={15} /> 서비스 비교로
          </button>
        )}
      </div>

      <CategoryChips categories={categories} activeKey={selectedKey} onChange={onSelectKey} label="리포트를 볼 카테고리" />

      {loading && !bundle && (
        <div className="panel loading-panel">
          <div className="spinner" />
          <p>편향 리포트를 계산하는 중…</p>
        </div>
      )}
      {error && <p className="error-box">{error}</p>}

      {bundle && analysis && (
        <>
          {/* ── headline card ── */}
          <div className="panel report-hero">
            <div className="report-gauge-col">
              <Gauge value={analysis.consensus_index} tone={analysis.grade.code as 'strong' | 'mixed' | 'split' | 'unknown'} />
              <div className="grade-line">
                <span className="grade-emoji" aria-hidden="true">
                  {analysis.grade.emoji}
                </span>
                <div>
                  <b className="grade-label">{analysis.grade.label}</b>
                  <span className="grade-desc">{analysis.grade.desc}</span>
                </div>
              </div>
              <p className="divergence-line">
                AI 편향도 <b>{analysis.divergence_index ?? '–'}</b> / 100 <span>— 합의도가 높을수록 6개 AI가 같은 브랜드를 불렀다는 뜻이에요.</span>
              </p>
            </div>
            <div className="report-headlines">
              <p className="eyebrow">
                <IconSpark width={14} height={14} /> 이번 주 핵심 요약
              </p>
              <ul className="headline-list">
                {analysis.headlines.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
              <p className="source-mini">
                출처: GenRank.com · {meta.week_label}주 ({meta.edition} 에디션) · GenRank.com 점수는 AI 추천 언급 기준이며 품질·매출 순위가 아니에요.
              </p>
            </div>
          </div>

          {/* ── 6 AI votes ── */}
          <div className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">6개 AI의 1위 표심</p>
                <h3>
                  {analysis.top_pick_agreement.agree}곳이 전체 1위 '{overallTop1}'를 지목
                </h3>
              </div>
              <span className="panel-tag">
                일치 {analysis.top_pick_agreement.agree} / {analysis.top_pick_agreement.total}
              </span>
            </div>
            <div className="votes-grid">
              {analysis.top_pick_agreement.picks.map((p) => {
                const profile = analysis.surface_profiles.find((x) => x.surface_id === p.surface_id);
                const s = surfaces.find((x) => x.id === p.surface_id);
                return (
                  <div key={p.surface_id} className={`vote-card ${p.matches_overall ? 'is-agree' : 'is-dissent'}`}>
                    <div className="vote-top">
                      <i style={{ background: s?.color }} />
                      <span className="vote-surface">{p.name}</span>
                      <span className={`vote-flag ${p.matches_overall ? 'ok' : 'bad'}`}>{p.matches_overall ? '일치' : '이견'}</span>
                    </div>
                    <div className="vote-entity">{p.entity ?? '–'}</div>
                    <div className="vote-sub">
                      {p.entity_rank ? `${p.entity_rank}위` : '–'} · {p.matches_overall ? '전체 1위와 같은 픽' : `전체 1위 '${overallTop1}' 대신 지목`}
                    </div>
                    {profile && (
                      <div className="vote-sub muted">
                        {profile.lean_label} · 상위 5개 평균 언급률 {pct(profile.avg_rate, 1)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── most divisive / most consistent ── */}
          <div className="grid-2">
            {analysis.most_divisive && (
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <p className="eyebrow">가장 갈린 브랜드</p>
                    <h3>
                      {analysis.most_divisive.name} <span className="rank-pill">{analysis.most_divisive.rank}위</span>
                    </h3>
                  </div>
                  <span className="panel-tag">합의도 {analysis.most_divisive.consensus_pct}%</span>
                </div>
                <EntityBars entity={analysis.most_divisive} colors={colors} />
                <p className="table-foot">
                  AI 서비스마다 언급률이 크게 달라요(최고 {pct(analysis.most_divisive.max_rate, 1)} vs 최저 {pct(analysis.most_divisive.min_rate, 1)}). 어느 AI에게 묻느냐에 따라 추천이 달라질 수 있어요.
                </p>
              </div>
            )}
            {analysis.most_consistent && (
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <p className="eyebrow">가장 고른 브랜드</p>
                    <h3>
                      {analysis.most_consistent.name} <span className="rank-pill">{analysis.most_consistent.rank}위</span>
                    </h3>
                  </div>
                  <span className="panel-tag">합의도 {analysis.most_consistent.consensus_pct}%</span>
                </div>
                <EntityBars entity={analysis.most_consistent} colors={colors} />
                <p className="table-foot">
                  6개 AI가 거의 비슷한 비율로 언급했어요(평균 언급률 {pct(analysis.most_consistent.mean_rate, 1)}). 어느 AI에게 물어도 비슷한 답이 나올 가능성이 높아요.
                </p>
              </div>
            )}
          </div>

          {/* ── surface profiles + pairwise agreement ── */}
          <div className="grid-2">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">AI 서비스별 성향</p>
                  <h3>누가 넓게, 누가 아껴 언급할까</h3>
                </div>
              </div>
              <div className="table-scroll">
                <table className="profile-table">
                  <thead>
                    <tr>
                      <th>AI 서비스</th>
                      <th>가중치</th>
                      <th>상위 5개 평균 언급률</th>
                      <th>1위 픽</th>
                      <th>성향</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.surface_profiles.map((p) => (
                      <tr key={p.surface_id}>
                        <td>
                          <span className="hm-dot" style={{ background: colors[p.surface_id] }} />
                          {p.name}
                          <span className="pt-model">{p.model}</span>
                        </td>
                        <td>{p.weight != null ? `${Math.round(p.weight * 100)}%` : '–'}</td>
                        <td>{pct(p.avg_rate, 1)}</td>
                        <td>
                          {p.top_pick} <span className="pt-rank">{p.top_pick_rank}위</span>
                        </td>
                        <td>
                          <span className={`lean lean-${p.lean}`}>{p.lean_label}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="table-foot">'넓게 언급'은 6곳 평균보다 12% 이상 자주, '아껴 언급'은 20% 이상 적게 브랜드를 언급한다는 뜻이에요.</p>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">서비스 간 순위 일치도</p>
                  <h3>6×6 취향 궁합</h3>
                </div>
                <span className="panel-tag">스피어만 상관 1에 가까울수록 일치</span>
              </div>
              <AgreementMatrix ids={analysis.pairwise_agreement.surface_ids} names={Object.fromEntries(surfaces.map((s) => [s.id, s.name]))} values={analysis.pairwise_agreement.values} />
            </div>
          </div>

          {/* ── movers + source bias ── */}
          <div className="grid-2">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">이번 주 무브</p>
                  <h3>지난주와 달라진 점</h3>
                </div>
                <span className="panel-tag">지난주 {meta.previous_week} 대비</span>
              </div>
              <div className="movers">
                <div>
                  <p className="movers-title up">▲ 상승</p>
                  {analysis.movers.risers.length ? (
                    analysis.movers.risers.map((m) => (
                      <div key={m.name} className="mover-row">
                        <span className="mover-name">{m.name}</span>
                        <span className="mover-delta up">
                          {m.previous_rank}위 → <b>{m.rank}위</b>
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="empty-note small">상승한 브랜드가 없어요.</p>
                  )}
                </div>
                <div>
                  <p className="movers-title down">▼ 하락</p>
                  {analysis.movers.fallers.length ? (
                    analysis.movers.fallers.map((m) => (
                      <div key={m.name} className="mover-row">
                        <span className="mover-name">{m.name}</span>
                        <span className="mover-delta down">
                          {m.previous_rank}위 → <b>{m.rank}위</b>
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="empty-note small">하락한 브랜드가 없어요.</p>
                  )}
                </div>
                <div>
                  <p className="movers-title new">✦ 신규 진입</p>
                  {analysis.movers.newcomers.length ? (
                    analysis.movers.newcomers.map((m) => (
                      <div key={m.name} className="mover-row">
                        <span className="mover-name">{m.name}</span>
                        <span className="mover-delta new">
                          NEW <b>{m.rank}위</b>
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="empty-note small">신규 진입이 없어요.</p>
                  )}
                </div>
              </div>
              <p className="table-foot">상위 10개 브랜드의 지난주 에디션 대비 순위 변동이에요.</p>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">출처 쏠림</p>
                  <h3>AI는 어디를 근거로 들었을까</h3>
                </div>
                <span className="panel-tag">이번 주 답변 기준</span>
              </div>
              {analysis.source_bias && analysis.source_bias.types.length ? (
                <>
                  <DonutChart types={analysis.source_bias.types} size={148} />
                  <div className="source-highlights">
                    {analysis.source_bias.top_named_type && (
                      <p>
                        출처 유형 1위 <b>'{analysis.source_bias.top_named_type.label}'</b> {pct(analysis.source_bias.top_named_type.share, 0)}
                        <span>
                          ('그 외' {pct(analysis.source_bias.top_type?.share ?? 0, 0)} 제외 기준 — 긴 꼬리 사이트가 많아요)
                        </span>
                      </p>
                    )}
                    {analysis.source_bias.top_domain && (
                      <p>
                        가장 많이 인용된 사이트 <b>{analysis.source_bias.top_domain.domain}</b> ({analysis.source_bias.top_domain.type_label} · {analysis.source_bias.top_domain.responses}회)
                      </p>
                    )}
                  </div>
                  <p className="table-foot">같은 카테고리라도 어떤 출처가 AI 답변에 자주 등장하는지 보면 추천의 근거가 어디에 쏠려 있는지 알 수 있어요. 출처: GenRank.com</p>
                </>
              ) : (
                <p className="empty-note">이번 주 인용 출처 데이터가 아직 없어요.</p>
              )}
            </div>
          </div>

          <div className="panel method-box">
            <h3>읽는 법 & 한계</h3>
            <ul>
              <li>
                <b>합의도</b>는 브랜드별로 6개 AI 서비스의 언급률(언급 수 ÷ 답변 수)이 얼마나 고른지 계산한 값이에요. 변동계수(σ/μ)를 1에서 뺀 뒤 0~100으로 환산했고, <b>AI 합의도 지수</b>는 상위 5개 브랜드 합의도의 평균이에요.
              </li>
              <li>
                <b>AI 편향도</b> = 100 − 합의도 지수. 6개 AI가 서로 다른 브랜드를 밀수록 높아져요.
              </li>
              <li>
                GenRank.com 점수는 AI 서비스 6곳이 답변에서 브랜드를 <b>더 자주, 더 앞에서 언급</b>했는지를 가중 합산한 값이에요. 품질·매출·인지도 순위가 아니며, 같은 카테고리·같은 주 안에서만 비교할 수 있어요.
              </li>
              <li>질문 단위 수치는 방향성을 보여 주는 참고값이고, 카테고리 집계가 판단 기준이에요(GenRank.com 방법론 안내).</li>
              <li>
                모든 수치는 {meta.week_label}주({meta.edition} 에디션, {meta.week_start} 시작) · 방법론 {meta.methodology_version || 'v7.2'} 기준 · <b>출처: GenRank.com</b>
              </li>
            </ul>
          </div>

          <div className="cta-strip">
            <div>
              <p className="eyebrow">숫자 다음은 내 직관</p>
              <h3>이 카테고리로 블라인드 1위 퀴즈에 도전해 보세요.</h3>
            </div>
            <button type="button" className="btn btn-primary" onClick={onOpenCompare}>
              <IconArrow width={18} height={18} /> AI 서비스별 언급 자세히 보기
            </button>
          </div>
        </>
      )}
    </section>
  );
}
