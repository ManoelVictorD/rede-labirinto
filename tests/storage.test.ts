import { afterEach, describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  emptyProgress,
  loadProgress,
  recordCompletion,
  saveProgress,
} from '../src/lib/storage';

afterEach(() => {
  window.localStorage.clear();
});

describe('progresso local (localStorage)', () => {
  it('começa vazio quando não há nada salvo', () => {
    expect(loadProgress()).toEqual(emptyProgress());
  });

  it('salva e recarrega o progresso', () => {
    const next = recordCompletion(emptyProgress(), 1, 3, 844);
    saveProgress(next);
    const loaded = loadProgress();
    expect(loaded.completed['1']).toEqual({ stars: 3, points: 844 });
    expect(loaded.totalPoints).toBe(844);
  });

  it('guarda o melhor resultado (nunca regride)', () => {
    let p = recordCompletion(emptyProgress(), 1, 3, 844);
    p = recordCompletion(p, 1, 1, 500);
    expect(p.completed['1']).toEqual({ stars: 3, points: 844 });
    expect(p.totalPoints).toBe(844);
    p = recordCompletion(p, 2, 2, 700);
    expect(p.totalPoints).toBe(1544);
  });

  it('dado corrompido volta ao progresso zerado sem quebrar', () => {
    const corrupted = [
      'não é json {',
      '{"version": 99, "completed": {}, "totalPoints": 0}',
      '{"version": 1, "completed": {"1": {"stars": 5, "points": 1}}, "totalPoints": 1}',
      '{"version": 1, "completed": {"abc": {"stars": 3, "points": 1}}, "totalPoints": 1}',
      '{"version": 1, "completed": [], "totalPoints": 0}',
      '{"version": 1, "completed": {"1": {"stars": 3, "points": -5}}, "totalPoints": 0}',
      'null',
      '[]',
    ];
    for (const raw of corrupted) {
      window.localStorage.setItem(STORAGE_KEY, raw);
      expect(loadProgress(), `entrada: ${raw}`).toEqual(emptyProgress());
    }
  });

  it('falha de escrita não quebra o jogo', () => {
    const original = window.localStorage.setItem.bind(window.localStorage);
    window.localStorage.setItem = () => {
      throw new Error('quota cheia');
    };
    expect(() => saveProgress(emptyProgress())).not.toThrow();
    window.localStorage.setItem = original;
  });
});
