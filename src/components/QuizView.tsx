import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bundle, CategoryRow, Meta } from '../lib/types';
import { getCategory } from '../lib/api';
import { changeLabel, compactNumber, gradeForScore, josa, scoreText, shuffle } from '../lib/format';
import { loadStats, saveStats } from '../lib/storage';
import { downloadBlob, renderResultCard, shareCard, type CardData, type RoundResult } from '../lib/share';
import { SHORT_SURFACE_NAMES } from './RadarChart';
import { IconArrow, IconCheck, IconClose, IconDownload, IconFlame, IconRefresh, IconShare } from './Icons';

type Phase = 'idle' | 'loading' | 'playing' | 'revealed' | 'result';

interface Props {
  meta: Meta;
  categories: CategoryRow[];
  onOpenCompare: (key: string) => void;
}

const ROUNDS = 5;
const PASS_STREAK_KEY = 'genrank-blind-duel:last-results';

export default function QuizView({ meta, categories, onOpenCompare }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [queue, setQueue] = useState<string[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [streak, setStreak] = useState(0);
  const [runMaxStreak, setRunMaxStreak] = useState(0);
  const [stats, setStats] = useState(loadStats);
  const [error, setError] = useState<string | null>(null);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const cardUrlRef = useRef<string | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);

  const featured = useMemo(() => categories.slice(0, 12), [categories]);

  function buildQueue(firstKey?: string): string[] {
    const all = categories.map((c) => c.key);
    const rest = shuffle(all.filter((k) => k !== firstKey)).slice(0, firstKey ? ROUNDS - 1 : ROUNDS);
    return firstKey ? [firstKey, ...rest] : rest;
  }

  async function loadQuestion(key: string) {
    setPhase('loading');
    setError(null);
    try {
      const b = await getCategory(key);
      if (!b.rankings.length) throw new Error('empty');
      const pool = b.rankings.slice(0, 4).map((r) => r.name);
      setBundle(b);
      setOptions(shuffle(pool));
      setChoice(null);
      setPhase('playing');
      requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setError('이 카테고리 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      setPhase('idle');
    }
  }

  function startSession(firstKey?: string) {
    const q = buildQueue(firstKey);
    if (!q.length) return;
    setQueue(q);
    setQIndex(0);
    setResults([]);
    setStreak(0);
    setRunMaxStreak(0);
    setBundle(null);
    setToast(null);
    loadQuestion(q[0]);
  }

  function answer(name: string) {
    if (phase !== 'playing' || !bundle) return;
    const answerName = bundle.rankings[0].name;
    const correct = name === answerName;
    const r: RoundResult = {
      key: bundle.category.key,
      category: bundle.category.name,
      emoji: bundle.category.emoji,
      chosen: name,
      answer: answerName,
      correct,
    };
    const nextResults = [...results, r];
    const nextStreak = correct ? streak + 1 : 0;
    const nextMax = Math.max(runMaxStreak, nextStreak);
    setChoice(name);
    setResults(nextResults);
    setStreak(nextStreak);
    setRunMaxStreak(nextMax);
    setPhase('revealed');
  }

  function finish(currentResults = results, maxStreak = runMaxStreak) {
    if (!currentResults.length) {
      setPhase('idle');
      setBundle(null);
      return;
    }
    const correctCount = currentResults.filter((r) => r.correct).length;
    const next: typeof stats = {
      answered: stats.answered + currentResults.length,
      correct: stats.correct + correctCount,
      bestStreak: Math.max(stats.bestStreak, maxStreak),
      sessions: stats.sessions + 1,
      lastPlayed: new Date().toISOString(),
    };
    setStats(next);
    saveStats(next);
    try {
      localStorage.setItem(PASS_STREAK_KEY, JSON.stringify({ results: currentResults, week: meta.week_label }));
    } catch {
      /* ignore */
    }
    setPhase('result');
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function next() {
    if (qIndex + 1 < queue.length) {
      const ni = qIndex + 1;
      setQIndex(ni);
      loadQuestion(queue[ni]);
    } else {
      finish();
    }
  }

  // Build the shareable result card once the result screen opens.
  useEffect(() => {
    if (phase !== 'result' || !results.length) return;
    let cancelled = false;
    (async () => {
      try {
        const data: CardData = {
          results,
          correct: results.filter((r) => r.correct).length,
          total: results.length,
          bestStreak: Math.max(stats.bestStreak, runMaxStreak),
          weekLabel: meta.week_label,
          edition: meta.edition,
        };
        const blob = await renderResultCard(data);
        if (cancelled) return;
        if (cardUrlRef.current) URL.revokeObjectURL(cardUrlRef.current);
        const url = URL.createObjectURL(blob);
        cardUrlRef.current = url;
        setCardBlob(blob);
        setCardUrl(url);
      } catch {
        setToast('결과 카드 이미지를 만들지 못했어요. 공유 문구는 복사할 수 있어요.');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => {
    if (cardUrlRef.current) URL.revokeObjectURL(cardUrlRef.current);
  }, []);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return categories.filter((c) => c.name.toLowerCase().includes(q) || c.parent.toLowerCase().includes(q)).slice(0, 12);
  }, [search, categories]);

  const total = results.length;
  const correctCount = results.filter((r) => r.correct).length;
  const grade = gradeForScore(correctCount, total);
  const answerName = bundle?.rankings[0]?.name ?? '';
  const isCorrect = choice === answerName && phase === 'revealed';
  const agree = bundle?.analysis.top_pick_agreement;
  const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : null;

  return (
    <section className="quiz" ref={topRef}>
      {/* ───────────────────────── HOME ───────────────────────── */}
      {phase === 'idle' && (
        <>
          <div className="hero">
            <div className="hero-badges">
              <span className="pill pill-lime">{meta.week_label}주 · {meta.edition} 에디션</span>
              <span className="pill">AI 서비스 6곳</span>
              <span className="pill">매주 일요일 갱신</span>
              <span className="pill pill-ghost">출처: GenRank.com</span>
            </div>
            <h1 className="hero-title">
              같은 질문, 6개의 AI.
              <br />
              <span className="hl">1위는 누가 뽑았을까?</span>
            </h1>
            <p className="hero-desc">
              ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭.
              <br className="hide-sm" /> GenRank.com이 매주 같은 질문을 6개 AI 서비스에 던져 브랜드 언급 순위를 냅니다.
              내가 아는 1위가 AI의 1위와 같은지, 5라운드로 겨뤄보세요.
            </p>
            <div className="hero-cta">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => startSession()}>
                <IconFlame width={20} height={20} /> 5라운드 챌린지 시작 <IconArrow width={18} height={18} />
              </button>
              <button type="button" className="btn btn-ghost btn-lg" onClick={() => startSession(featured[0]?.key)}>
                {featured[0]?.emoji || '🍔'} {featured[0]?.name || '인기 카테고리'}부터 도전
              </button>
            </div>
            <p className="hero-note">
              {stats.answered > 0 && accuracy != null ? (
                <>
                  내 기록 <b>정답률 {accuracy}%</b> · 총 {stats.answered}문제 · 최고 <b>{stats.bestStreak}연속</b>
                </>
              ) : (
                <>5문제면 충분해요 — 약 40초, 로그인도 설치도 필요 없어요.</>
              )}
            </p>
            {error && <p className="error-box">{error}</p>}
          </div>

          <div className="section-head">
            <div>
              <p className="eyebrow">카테고리 골라서 도전</p>
              <h2>이 중 하나, AI 6곳의 1위는?</h2>
            </div>
            <p className="section-sub">카드를 고르면 그 문제부터 5라운드가 이어져요. 정답은 누르는 순간 공개!</p>
          </div>

          <div className="cat-grid">
            {featured.map((c) => (
              <button key={c.key} type="button" className="cat-card" onClick={() => startSession(c.key)}>
                <span className="cat-emoji" aria-hidden="true">
                  {c.emoji}
                </span>
                <span className="cat-body">
                  <span className="cat-name">{c.name}</span>
                  <span className="cat-meta">
                    질문 {c.questions ?? '–'} · 브랜드 {compactNumber(c.brands)}개
                  </span>
                </span>
                <span className="cat-go" aria-hidden="true">
                  <IconArrow width={18} height={18} />
                </span>
              </button>
            ))}
          </div>

          {categories.length > featured.length && (
            <div className="more-cats">
              <button type="button" className="btn btn-link" onClick={() => setShowAll((v) => !v)}>
                {showAll ? '카테고리 검색 닫기' : `더 많은 카테고리에서 고르기 (${categories.length}개)`}
              </button>
              {showAll && (
                <>
                  <input className="search-input" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="카테고리 검색 (예: 은행, 카페, 이커머스)" aria-label="카테고리 검색" />
                  <div className="search-results">
                    {searchResults.map((c) => (
                      <button key={c.key} type="button" className="cat-chip" onClick={() => startSession(c.key)}>
                        <span aria-hidden="true">{c.emoji}</span>
                        {c.name}
                      </button>
                    ))}
                    {search.trim() && !searchResults.length && <span className="empty-note">검색 결과가 없어요.</span>}
                  </div>
                </>
              )}
            </div>
          )}

          <div className="how-grid">
            <div className="how-card">
              <span className="how-num">1</span>
              <b>내 직관으로 1위 고르기</b>
              <p>브랜드 4개 중 AI 6곳이 가장 많이 언급한 1위를 골라요.</p>
            </div>
            <div className="how-card">
              <span className="how-num">2</span>
              <b>6곳의 표심 확인</b>
              <p>어느 AI가 같은 1위를 불렀고 어느 AI가 다른 브랜드를 밀었는지 바로 보여요.</p>
            </div>
            <div className="how-card">
              <span className="how-num">3</span>
              <b>결과 카드 공유</b>
              <p>5라운드 점수를 이미지 카드로 저장해 친구와 겨뤄보세요.</p>
            </div>
          </div>
        </>
      )}

      {/* ───────────────────────── LOADING ───────────────────────── */}
      {phase === 'loading' && (
        <div className="panel loading-panel" aria-live="polite">
          <div className="spinner" />
          <p>GenRank.com 데이터를 불러오는 중…</p>
        </div>
      )}

      {/* ───────────────────────── PLAYING / REVEALED ───────────────────────── */}
      {(phase === 'playing' || phase === 'revealed') && bundle && (
        <div className="play">
          <div className="play-top">
            <div className="progress-dots" aria-label={`라운드 ${qIndex + 1} / ${queue.length}`}>
              {queue.map((_, i) => {
                const r = results[i];
                return (
                  <span key={i} className={`dot ${i === qIndex ? 'is-current' : ''} ${r ? (r.correct ? 'is-ok' : 'is-bad') : ''}`}>
                    {r ? r.correct ? '✓' : '✕' : i + 1}
                  </span>
                );
              })}
            </div>
            <span className="round-count">
              라운드 {qIndex + 1} / {queue.length}
            </span>
            <span className={`streak-chip ${streak > 0 ? 'is-hot' : ''}`}>
              <IconFlame width={15} height={15} /> {streak}연속
            </span>
            <button type="button" className="btn btn-text" onClick={() => finish()}>
              그만하기
            </button>
          </div>

          <div className="q-card">
            <div className="q-cat">
              <span className="q-emoji" aria-hidden="true">
                {bundle.category.emoji}
              </span>
              <div>
                <span className="q-cat-name">{bundle.category.name}</span>
                <span className="q-cat-meta">
                  질문 {bundle.category.questions ?? '–'} · 브랜드 {compactNumber(bundle.category.brands)}개 · {meta.week_label}주 · 출처: GenRank.com
                </span>
              </div>
            </div>
            <h2 className="q-title">AI 6곳이 이 카테고리에서 가장 많이 언급한 1위는?</h2>
            <p className="q-sub">GenRank.com 점수(6개 AI 답변의 언급 빈도·위치 가중합) 기준</p>

            <div className="options" role="group" aria-label="답안 선택">
              {options.map((name, i) => {
                const isAnswer = phase === 'revealed' && name === answerName;
                const isWrong = phase === 'revealed' && name === choice && name !== answerName;
                const dim = phase === 'revealed' && !isAnswer && !isWrong;
                return (
                  <button
                    key={name}
                    type="button"
                    className={`option ${isAnswer ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''} ${dim ? 'is-dim' : ''}`}
                    onClick={() => answer(name)}
                    disabled={phase !== 'playing'}
                    aria-pressed={choice === name}
                  >
                    <span className="opt-letter">{String.fromCharCode(65 + i)}</span>
                    <span className="opt-name">{name}</span>
                    {isAnswer && (
                      <span className="opt-flag">
                        <IconCheck width={18} height={18} /> 정답
                      </span>
                    )}
                    {isWrong && (
                      <span className="opt-flag">
                        <IconClose width={18} height={18} /> 내 선택
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {phase === 'revealed' && (
            <div className={`reveal ${isCorrect ? 'is-ok' : 'is-bad'}`}>
              <div className="reveal-head">
                <span className="reveal-emoji" aria-hidden="true">
                  {isCorrect ? '🎉' : '😮'}
                </span>
                <div>
                  <p className="reveal-title">
                    {isCorrect ? (
                      <>
                        정답! AI 6곳의 1위는 <b>{answerName}</b>
                      </>
                    ) : (
                      <>
                        아쉬워요! AI 6곳의 1위는 <b>{answerName}</b>
                      </>
                    )}
                  </p>
                  <p className="reveal-sub">
                    내 선택: <b>{choice}</b> · {isCorrect ? 'AI의 취향을 정확히 읽었어요.' : '다음 라운드에서 만회해 보세요!'}
                  </p>
                </div>
              </div>

              {agree && (
                <div className="picks-block">
                  <p className="picks-title">
                    AI 6곳 중 <b>{agree.agree}곳</b>이 '{answerName}'{josa(answerName, '을', '를')} 1위로 지목했어요
                  </p>
                  <div className="picks-row">
                    {agree.picks.map((p) => {
                      const surface = bundle.matrix.surfaces.find((s) => s.id === p.surface_id);
                      return (
                        <span key={p.surface_id} className={`pick-chip ${p.matches_overall ? 'is-agree' : 'is-dissent'}`} title={`${p.name}의 1위: ${p.entity}`}>
                          <i style={{ background: surface?.color || '#94A3B8' }} />
                          <span className="pick-surface">{SHORT_SURFACE_NAMES[p.surface_id] || p.name}</span>
                          <span className="pick-entity">{p.entity}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mini-rank">
                {bundle.rankings.slice(0, 4).map((r) => {
                  const ec = bundle.analysis.entity_consensus.find((e) => e.name === r.name);
                  const ch = changeLabel(r.change, r.previous_rank);
                  const width = bundle.rankings[0]?.score ? Math.max(8, ((r.score || 0) / (bundle.rankings[0].score || 1)) * 100) : 50;
                  return (
                    <div key={r.name} className={`mini-row ${r.rank === 1 ? 'is-first' : ''}`}>
                      <span className="mini-rank-no">{r.rank}위</span>
                      <span className="mini-name">{r.name}</span>
                      <span className="mini-bar">
                        <i style={{ width: `${width}%` }} />
                      </span>
                      <span className="mini-score">{scoreText(r.score)}점</span>
                      <span className={`chg chg-${ch.tone}`}>{ch.text}</span>
                      <span className="mini-cons" title="6개 AI가 이 브랜드를 얼마나 고르게 언급했는지 (합의도)">
                        합의도 {ec ? `${ec.consensus_pct}%` : '–'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="reveal-actions">
                <button type="button" className="btn btn-primary" onClick={next}>
                  {qIndex + 1 < queue.length ? '다음 라운드' : '결과 보기'} <IconArrow width={17} height={17} />
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => onOpenCompare(bundle.category.key)}>
                  이 카테고리 비교·리포트 보기
                </button>
              </div>
              <p className="source-mini">
                출처: GenRank.com · {meta.week_label}주 ({meta.edition} 에디션, 방법론 {meta.methodology_version || 'v7.2'}) · AI 추천 언급 기준이며 품질·매출 순위가 아니에요.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────── RESULT ───────────────────────── */}
      {phase === 'result' && (
        <div className="result">
          <div className="result-head">
            <span className="result-emoji" aria-hidden="true">
              {grade.emoji}
            </span>
            <div>
              <p className="eyebrow">5라운드 챌린지 결과</p>
              <h2 className="result-title">{grade.title}</h2>
              <p className="result-desc">{grade.desc}</p>
            </div>
            <div className="result-score">
              <span className="result-score-num">{correctCount}</span>
              <span className="result-score-den">/ {total}</span>
            </div>
          </div>

          <div className="result-grid">
            <div className="result-card-col">
              {cardUrl ? <img className="result-card-img" src={cardUrl} alt="내 퀴즈 결과 카드" /> : <div className="result-card-placeholder">결과 카드 준비 중…</div>}
              <div className="result-actions">
                <button type="button" className="btn btn-primary" disabled={!cardBlob} onClick={() => cardBlob && downloadBlob(cardBlob, `genrank-blind-duel-${meta.week_label}.png`)}>
                  <IconDownload width={17} height={17} /> 결과 카드 저장
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={!cardBlob}
                  onClick={async () => {
                    if (!cardBlob) return;
                    const how = await shareCard(cardBlob, { results, correct: correctCount, total, bestStreak: Math.max(stats.bestStreak, runMaxStreak), weekLabel: meta.week_label, edition: meta.edition });
                    setToast(how === 'shared' ? '공유 창을 열었어요.' : how === 'copied' ? '공유 문구를 복사하고 이미지를 저장했어요.' : '결과 이미지를 저장했어요.');
                  }}
                >
                  <IconShare width={17} height={17} /> 공유하기
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => startSession()}>
                  <IconRefresh width={17} height={17} /> 다시 도전
                </button>
              </div>
              {toast && (
                <p className="toast" role="status">
                  {toast}
                </p>
              )}
            </div>

            <div className="recap">
              <h3 className="recap-title">라운드 다시 보기</h3>
              {results.map((r, i) => (
                <div key={i} className={`recap-row ${r.correct ? 'is-ok' : 'is-bad'}`}>
                  <span className="recap-mark">{r.correct ? '✓' : '✕'}</span>
                  <div className="recap-main">
                    <span className="recap-cat">
                      {i + 1}라운드 · {r.emoji} {r.category}
                    </span>
                    <span className="recap-line">
                      {r.correct ? (
                        <>정답 · {r.answer}</>
                      ) : (
                        <>
                          내 선택 {r.chosen} → 정답 {r.answer}
                        </>
                      )}
                    </span>
                  </div>
                  <button type="button" className="btn btn-text" onClick={() => onOpenCompare(r.key)}>
                    분석 보기
                  </button>
                </div>
              ))}
              <div className="recap-foot">
                <span>최고 연속 정답 {Math.max(stats.bestStreak, runMaxStreak)}연속</span>
                <span>누적 정답률 {accuracy ?? 0}% · {stats.answered}문제</span>
              </div>
              <button type="button" className="btn btn-link" onClick={() => setPhase('idle')}>
                카테고리 목록으로 돌아가기
              </button>
              <p className="source-mini">출처: GenRank.com · {meta.week_label}주 ({meta.edition} 에디션)</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
