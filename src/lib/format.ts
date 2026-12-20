// Formatting helpers shared by the screens.

export function pct(rate: number | null | undefined, digits = 0): string {
  if (rate == null || Number.isNaN(rate)) return '–';
  return `${(rate * 100).toFixed(digits)}%`;
}

export function compactNumber(n: number | null | undefined): string {
  if (n == null) return '–';
  return n.toLocaleString('ko-KR');
}

export function scoreText(score: number | null | undefined): string {
  if (score == null) return '–';
  return Number.isInteger(score) ? score.toFixed(0) : score.toFixed(1);
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '–';
  const [, m, d] = iso.split('-');
  return `${Number(m)}.${Number(d)}`;
}

export function changeLabel(change: number | null | undefined, previousRank?: number | null): { text: string; tone: 'up' | 'down' | 'flat' | 'new' | 'none' } {
  if (change == null) {
    if (previousRank === null || previousRank === undefined) return { text: 'NEW', tone: 'new' };
    return { text: '–', tone: 'none' };
  }
  if (change > 0) return { text: `▲${change}`, tone: 'up' };
  if (change < 0) return { text: `▼${Math.abs(change)}`, tone: 'down' };
  return { text: '–', tone: 'flat' };
}

export function teamNo(n: number): string {
  return String(n).padStart(2, '0');
}

export function gradeForScore(correct: number, total: number): { title: string; emoji: string; desc: string } {
  const ratio = total > 0 ? correct / total : 0;
  if (total === 0) return { title: '도전 준비 완료', emoji: '🎯', desc: '카테고리를 골라 첫 라운드를 시작해 보세요.' };
  if (ratio === 1) return { title: 'AI 6곳과 완벽 동기화!', emoji: '🧠', desc: '6개의 AI가 무엇을 1위로 부를지 정확히 꿰뚫었어요.' };
  if (ratio >= 0.8) return { title: 'AI 취향을 거의 읽었어요', emoji: '🔥', desc: '한 문제만 더 맞혔다면 만점이었어요.' };
  if (ratio >= 0.6) return { title: 'AI 감각 제법 좋은데요', emoji: '✨', desc: '절반 넘게 적중! 다음엔 만점에 도전해 보세요.' };
  if (ratio >= 0.4) return { title: 'AI는 내 생각과 조금 다르네요', emoji: '🤔', desc: '편향 리포트에서 AI 6곳의 취향을 들여다보세요.' };
  return { title: 'AI 6곳의 선택이 궁금하다면', emoji: '🔍', desc: '비교 탭에서 6개 AI가 각각 무엇을 밀었는지 확인해 보세요.' };
}

export function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Korean particle helper: josa('맘스터치', '을', '를') → '를' */
export function josa(word: string, withBatchim: string, withoutBatchim: string): string {
  const last = (word || '').trim().slice(-1);
  if (!last) return withoutBatchim;
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 ? withBatchim : withoutBatchim;
  return withoutBatchim;
}
