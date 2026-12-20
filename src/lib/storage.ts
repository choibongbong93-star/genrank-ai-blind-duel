// Local (device-only) quiz stats. Nothing leaves the browser.

export interface QuizStats {
  answered: number;
  correct: number;
  bestStreak: number;
  sessions: number;
  lastPlayed: string | null;
}

const KEY = 'genrank-blind-duel:v1';

const EMPTY: QuizStats = { answered: 0, correct: 0, bestStreak: 0, sessions: 0, lastPlayed: null };

export function loadStats(): QuizStats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<QuizStats>;
    return {
      answered: Number(parsed.answered) || 0,
      correct: Number(parsed.correct) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      sessions: Number(parsed.sessions) || 0,
      lastPlayed: typeof parsed.lastPlayed === 'string' ? parsed.lastPlayed : null,
    };
  } catch {
    return { ...EMPTY };
  }
}

export function saveStats(stats: QuizStats): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* private mode / storage full — stats are a nice-to-have */
  }
}
