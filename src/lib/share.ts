// Shareable result card rendered on a <canvas> (1080×1350, Instagram-friendly 4:5).
// Everything is drawn locally in the browser — no upload.

export interface RoundResult {
  key: string;
  category: string;
  emoji: string;
  chosen: string;
  answer: string;
  correct: boolean;
}

export interface CardData {
  results: RoundResult[];
  correct: number;
  total: number;
  bestStreak: number;
  weekLabel: string;
  edition: string;
}

const W = 1080;
const H = 1350;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

export async function renderResultCard(data: CardData): Promise<Blob> {
  try {
    await document.fonts.ready;
  } catch {
    /* ignore */
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');

  // background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0A1024');
  bg.addColorStop(0.55, '#0C1226');
  bg.addColorStop(1, '#141033');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow1 = ctx.createRadialGradient(W * 0.85, H * 0.08, 0, W * 0.85, H * 0.08, 560);
  glow1.addColorStop(0, 'rgba(215,255,63,0.22)');
  glow1.addColorStop(1, 'rgba(215,255,63,0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W * 0.08, H * 0.95, 0, W * 0.08, H * 0.95, 620);
  glow2.addColorStop(0, 'rgba(124,92,255,0.28)');
  glow2.addColorStop(1, 'rgba(124,92,255,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // header
  ctx.fillStyle = '#D7FF3F';
  roundRect(ctx, 72, 76, 72, 72, 20);
  ctx.fill();
  ctx.fillStyle = '#0A1024';
  ctx.font = '900 44px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('6', 108, 114);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F4F6FB';
  ctx.font = '800 44px Pretendard, sans-serif';
  ctx.fillText('AI 6인의 선택', 168, 104);
  ctx.fillStyle = '#98A4BF';
  ctx.font = '500 26px Pretendard, sans-serif';
  ctx.fillText('블라인드 1위 월드컵 · GenRank.com 데이터', 168, 140);

  // score block
  ctx.fillStyle = '#98A4BF';
  ctx.font = '600 30px Pretendard, sans-serif';
  ctx.fillText('나의 AI 1위 맞히기 점수', 72, 252);
  ctx.fillStyle = '#F4F6FB';
  ctx.font = '900 190px Pretendard, sans-serif';
  ctx.fillText(String(data.correct), 68, 372);
  const numWidth = ctx.measureText(String(data.correct)).width;
  ctx.fillStyle = '#6E7B96';
  ctx.font = '800 84px Pretendard, sans-serif';
  ctx.fillText(`/ ${data.total}`, 68 + numWidth + 26, 404);

  // streak pill
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  roundRect(ctx, 730, 280, 280, 108, 28);
  ctx.fill();
  ctx.fillStyle = '#FFB020';
  ctx.font = '700 28px Pretendard, sans-serif';
  ctx.fillText('최고 연속 정답', 762, 314);
  ctx.fillStyle = '#F4F6FB';
  ctx.font = '900 48px Pretendard, sans-serif';
  ctx.fillText(`${data.bestStreak}연속`, 762, 358);

  // round rows
  let y = 520;
  const rows = data.results.slice(0, 5);
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    ctx.fillStyle = r.correct ? 'rgba(62,224,143,0.12)' : 'rgba(255,92,122,0.10)';
    roundRect(ctx, 72, y, W - 144, 128, 28);
    ctx.fill();
    ctx.strokeStyle = r.correct ? 'rgba(62,224,143,0.4)' : 'rgba(255,92,122,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = r.correct ? '#3EE08F' : '#FF5C7A';
    ctx.font = '900 54px Pretendard, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.correct ? '✓' : '✕', 108, y + 66);

    ctx.fillStyle = '#98A4BF';
    ctx.font = '600 24px Pretendard, sans-serif';
    ctx.fillText(`${i + 1}라운드 · ${r.emoji} ${fitText(ctx, r.category, 620)}`, 186, y + 42);

    ctx.fillStyle = '#F4F6FB';
    ctx.font = '800 40px Pretendard, sans-serif';
    const line = r.correct ? `정답 ${fitText(ctx, r.answer, 600)}` : `내 선택 ${fitText(ctx, r.chosen, 280)} → 정답 ${fitText(ctx, r.answer, 280)}`;
    ctx.fillText(line, 186, y + 92);
    y += 146;
  }

  // footer
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(72, H - 132, W - 144, 2);
  ctx.fillStyle = '#D7FF3F';
  ctx.font = '800 30px Pretendard, sans-serif';
  ctx.fillText('출처: GenRank.com', 72, H - 86);
  ctx.fillStyle = '#98A4BF';
  ctx.font = '500 26px Pretendard, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${data.weekLabel}주 · ${data.edition} 에디션`, W - 72, H - 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E7B96';
  ctx.font = '500 24px Pretendard, sans-serif';
  ctx.fillText('GenRank.com API 데이터 기반 · AI 추천 언급 기준(품질·매출 순위 아님)', 72, H - 44);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('이미지 생성에 실패했어요.'))), 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function shareText(data: CardData): string {
  const { correct, total, weekLabel, edition } = data;
  return [
    `AI 6인의 선택 — 블라인드 1위 월드컵에서 ${total}문제 중 ${correct}문제를 맞혔어요!`,
    `같은 질문을 AI 6곳에 물었을 때 누가 1위로 뽑혔는지 맞히는 퀴즈예요.`,
    `${weekLabel}주 · ${edition} 에디션 · 출처: GenRank.com`,
  ].join('\n');
}

export async function shareCard(blob: Blob, data: CardData): Promise<'shared' | 'copied' | 'downloaded'> {
  const text = shareText(data);
  const file = new File([blob], 'genrank-blind-duel-result.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (typeof navigator.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'AI 6인의 선택 — 블라인드 1위 월드컵', text });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return 'shared';
    }
  }
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'AI 6인의 선택 — 블라인드 1위 월드컵', text });
      return 'shared';
    } catch {
      /* fall through to clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    downloadBlob(blob, 'genrank-blind-duel-result.png');
    return 'copied';
  } catch {
    downloadBlob(blob, 'genrank-blind-duel-result.png');
    return 'downloaded';
  }
}
