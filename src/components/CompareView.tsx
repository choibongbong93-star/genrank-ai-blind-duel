import { useEffect, useMemo, useState } from 'react';
import type { CategoryRow, Meta } from '../lib/types';
import { useCategoryBundle } from '../lib/useBundle';
import { changeLabel, compactNumber, pct, scoreText, shortDate } from '../lib/format';
import CategoryChips from './CategoryChips';
import Heatmap from './Heatmap';
import RadarChart, { SHORT_SURFACE_NAMES } from './RadarChart';
import BumpChart from './BumpChart';
import DonutChart from './DonutChart';
import { IconArrow, IconExternal, IconTarget } from './Icons';

interface Props {
  meta: Meta;
  categories: CategoryRow[];
  selectedKey: string | null;
  onSelectKey: (key: string) => void;
  onOpenReport: () => void;
}

export default function CompareView({ meta, categories, selectedKey, onSelectKey, onOpenReport }: Props) {
  const { loading, bundle, error } = useCategoryBundle(selectedKey);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);

  useEffect(() => {
    if (bundle?.rankings?.length) setSelectedBrand(bundle.rankings[0].name);
  }, [bundle?.category.key, bundle?.rankings]);

  const surfaces = bundle?.matrix.surfaces?.length ? bundle.matrix.surfaces : meta.surfaces;
  const entity = useMemo(() => bundle?.analysis.entity_consensus.find((e) => e.name === selectedBrand) || bundle?.analysis.entity_consensus[0] || null, [bundle, selectedBrand]);

  const radarValues = useMemo(() => {
    if (!bundle || !entity) return [];
    return surfaces.map((s) => entity.rates.find((r) => r.surface_id === s.id)?.rate ?? 0);
  }, [bundle, entity, surfaces]);

  const compareValues = useMemo(() => {
    if (!bundle) return null;
    return surfaces.map((s) => bundle.analysis.surface_profiles.find((p) => p.surface_id === s.id)?.avg_rate ?? 0);
  }, [bundle, surfaces]);

  if (!selectedKey) return <p className="empty-note">카테고리를 선택해 주세요.</p>;

  return (
    <section className="compare">
      <div className="view-head">
        <div>
          <p className="eyebrow">AI 서비스 비교</p>
          <h2 className="view-title">
            {bundle ? (
              <>
                <span aria-hidden="true">{bundle.category.emoji}</span> {bundle.category.name}
              </>
            ) : (
              '불러오는 중…'
            )}
          </h2>
          {bundle && (
            <p className="view-meta">
              질문 {bundle.category.questions ?? '–'} · 브랜드 {compactNumber(bundle.category.brands)}개 · AI 서비스 {surfaces.length}곳 · {meta.week_label}주 ({meta.edition} 에디션) · 방법론 {meta.methodology_version || 'v7.2'} · 출처: GenRank.com
            </p>
          )}
        </div>
        {bundle && (
          <a className="btn btn-ghost btn-sm" href={bundle.category.source_url} target="_blank" rel="noopener noreferrer">
            GenRank.com 원본 <IconExternal width={15} height={15} />
          </a>
        )}
      </div>

      <CategoryChips categories={categories} activeKey={selectedKey} onChange={onSelectKey} label="비교할 카테고리" />

      {loading && !bundle && (
        <div className="panel loading-panel">
          <div className="spinner" />
          <p>카테고리 데이터를 불러오는 중…</p>
        </div>
      )}
      {error && <p className="error-box">{error}</p>}

      {bundle && (
        <>
          {bundle.meta.mode === 'snapshot' && (
            <p className="inline-notice">
              <b>스냅샷 모드</b> · {bundle.meta.notice}
            </p>
          )}

          <div className="panel weights-panel">
            <span className="weights-title">측정 패널 가중치</span>
            {bundle.analysis.surface_profiles.map((p) => {
              const s = surfaces.find((x) => x.id === p.surface_id);
              return (
                <span key={p.surface_id} className="weight-chip" title={`${p.name} — ${p.model}`}>
                  <i style={{ background: s?.color }} />
                  {SHORT_SURFACE_NAMES[p.surface_id] || p.name}
                  <b>{p.weight != null ? `${Math.round(p.weight * 100)}%` : '–'}</b>
                </span>
              );
            })}
          </div>

          <div className="grid-2">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">차원 1 · AI 서비스별 차이</p>
                  <h3>AI 서비스별 언급 히트맵</h3>
                </div>
                <span className="panel-tag">상위 8개 브랜드</span>
              </div>
              <Heatmap matrix={bundle.matrix} surfaces={surfaces} selected={selectedBrand} onSelect={setSelectedBrand} />
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">차원 2 · 브랜드별 편향 레이더</p>
                  <h3>
                    {entity?.name || '–'} <span className="rank-pill">{entity ? `${entity.rank}위` : ''}</span>
                  </h3>
                </div>
                <label className="brand-select">
                  <span className="sr-only">레이더로 볼 브랜드</span>
                  <select value={selectedBrand || ''} onChange={(e) => setSelectedBrand(e.target.value)}>
                    {bundle.matrix.rows.slice(0, 8).map((r) => (
                      <option key={r.name} value={r.name}>
                        {r.rank}위 {r.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {entity ? (
                <>
                  <RadarChart surfaces={surfaces} values={radarValues} compareValues={compareValues} brandName={entity.name} compareName="상위 5개 평균" />
                  <p className="radar-note">
                    합의도 <b>{entity.consensus_pct}%</b> · 가장 많이 언급한 AI{' '}
                    <b>
                      {SHORT_SURFACE_NAMES[
                        [...entity.rates].sort((a, b) => b.rate - a.rate)[0]?.surface_id || ''
                      ] || '–'}
                    </b>{' '}
                    ({pct(Math.max(...entity.rates.map((r) => r.rate)), 1)}) · 가장 적게 언급한 AI{' '}
                    <b>
                      {SHORT_SURFACE_NAMES[
                        [...entity.rates].sort((a, b) => a.rate - b.rate)[0]?.surface_id || ''
                      ] || '–'}
                    </b>{' '}
                    ({pct(Math.min(...entity.rates.map((r) => r.rate)), 1)})
                  </p>
                </>
              ) : (
                <p className="empty-note">선택한 브랜드의 AI 서비스별 언급 데이터가 없어요.</p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">차원 3 · 순위 변화</p>
                <h3>최근 {bundle.history.weeks.length}주 순위 추이</h3>
              </div>
              <span className="panel-tag">상위 5개 브랜드 · 매주 일요일 갱신</span>
            </div>
            <BumpChart history={bundle.history} rankings={bundle.rankings} />
            <p className="table-foot">
              각 점은 그 주(일요일 시작) 에디션의 카테고리 순위예요. 측정 주: {shortDate(bundle.history.weeks[0])} ~ {shortDate(bundle.history.weeks[bundle.history.weeks.length - 1])} · 출처: GenRank.com
            </p>
          </div>

          <div className="grid-2">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">이번 주 순위 & 변동</p>
                  <h3>TOP 8</h3>
                </div>
                <span className="panel-tag">{meta.week_label}주</span>
              </div>
              <ol className="rank-list">
                {bundle.rankings.slice(0, 8).map((r) => {
                  const ch = changeLabel(r.change, r.previous_rank);
                  const width = bundle.rankings[0]?.score ? Math.max(6, ((r.score || 0) / (bundle.rankings[0].score || 1)) * 100) : 40;
                  return (
                    <li key={r.name} className={r.rank === 1 ? 'is-first' : ''}>
                      <span className="rl-rank">{r.rank}</span>
                      <span className="rl-name">
                        {r.name}
                        <span className={`chg chg-${ch.tone}`}>{ch.text}</span>
                      </span>
                      <span className="rl-bar">
                        <i style={{ width: `${width}%` }} />
                      </span>
                      <span className="rl-score">{scoreText(r.score)}</span>
                    </li>
                  );
                })}
              </ol>
              <p className="table-foot">점수는 같은 카테고리·같은 주 안에서만 비교할 수 있어요. ▲▼는 지난주 에디션 대비 순위 변동.</p>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">차원 4 · AI가 인용한 출처</p>
                  <h3>출처 유형 & 자주 인용된 사이트</h3>
                </div>
                <span className="panel-tag">이번 주 답변 기준</span>
              </div>
              {bundle.citations && bundle.citations.types.length ? (
                <>
                  <DonutChart types={bundle.citations.types} />
                  <ul className="domain-list">
                    {bundle.citations.domains.slice(0, 5).map((d) => (
                      <li key={d.domain}>
                        <span className="dl-rank">{d.rank}</span>
                        <span className="dl-domain">{d.domain}</span>
                        <span className="dl-type">{d.type_label}</span>
                        <span className="dl-count">{d.responses}회</span>
                      </li>
                    ))}
                  </ul>
                  <p className="table-foot">숫자는 이 카테고리 질문의 답변이 해당 사이트·유형을 인용한 답변 수예요. 출처: GenRank.com</p>
                </>
              ) : (
                <p className="empty-note">이번 주 인용 출처 데이터가 아직 없어요.</p>
              )}
            </div>
          </div>

          <div className="cta-strip">
            <div>
              <p className="eyebrow">이 카테고리의 6개 AI, 얼마나 한마음일까?</p>
              <h3>AI 편향 리포트에서 합의도·표심·이견을 한눈에 확인하세요.</h3>
            </div>
            <button type="button" className="btn btn-primary" onClick={onOpenReport}>
              <IconTarget width={18} height={18} /> 편향 리포트 보기 <IconArrow width={17} height={17} />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
