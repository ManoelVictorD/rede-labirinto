/**
 * Progresso do jogador — salvo só no aparelho (localStorage), sem conta e
 * sem nenhum dado pessoal (baseline seção 3: jogo single-player local).
 *
 * O conteúdo é validado na leitura: qualquer valor fora do formato esperado
 * (edição manual, dado corrompido, versão antiga) é descartado e o jogo
 * volta ao progresso zerado, sem quebrar (A10).
 */

import { LEVELS } from './engine';

export interface LevelProgress {
  stars: 1 | 2 | 3;
  points: number;
}

export interface Progress {
  version: 1;
  completed: Record<string, LevelProgress>;
  totalPoints: number;
}

export const STORAGE_KEY = 'rede-labirinto:progresso:v1';

export function emptyProgress(): Progress {
  return { version: 1, completed: {}, totalPoints: 0 };
}

function isValidProgress(value: unknown): value is Progress {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (v.version !== 1) return false;
  if (typeof v.totalPoints !== 'number' || !Number.isFinite(v.totalPoints)) return false;
  if (typeof v.completed !== 'object' || v.completed === null || Array.isArray(v.completed)) {
    return false;
  }
  const validIds = new Set(LEVELS.map((l) => String(l.id)));
  for (const [key, entry] of Object.entries(v.completed as Record<string, unknown>)) {
    if (!validIds.has(key)) return false;
    if (typeof entry !== 'object' || entry === null) return false;
    const e = entry as Record<string, unknown>;
    if (e.stars !== 1 && e.stars !== 2 && e.stars !== 3) return false;
    if (
      typeof e.points !== 'number' ||
      !Number.isInteger(e.points) ||
      e.points < 0 ||
      e.points > 2000
    ) return false;
  }
  return true;
}

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return emptyProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidProgress(parsed)) return emptyProgress();
    // totalPoints é recalculado, nunca confiado do storage.
    const totalPoints = Object.values(parsed.completed).reduce(
      (sum, entry) => sum + entry.points,
      0,
    );
    return { ...parsed, totalPoints };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Armazenamento indisponível (modo privado, cota cheia): o jogo continua
    // sem salvar. Nunca quebrar por falha de persistência (A10).
  }
}

export function recordCompletion(
  progress: Progress,
  levelId: number,
  stars: 1 | 2 | 3,
  points: number,
): Progress {
  const key = String(levelId);
  const previous = progress.completed[key];
  const bestStars: 1 | 2 | 3 =
    previous === undefined ? stars : previous.stars >= stars ? previous.stars : stars;
  const bestPoints = previous === undefined ? points : Math.max(previous.points, points);
  const completed = { ...progress.completed, [key]: { stars: bestStars, points: bestPoints } };
  const totalPoints = Object.values(completed).reduce((sum, entry) => sum + entry.points, 0);
  return { version: 1, completed, totalPoints };
}

export function completedCount(progress: Progress): number {
  return Object.keys(progress.completed).length;
}
