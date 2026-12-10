import { describe, expect, it } from 'vitest';
import { CONCEPTS } from '../src/lib/concepts';
import { LEVELS, validateLevelDef } from '../src/lib/engine';

describe('definições dos níveis', () => {
  it('existem 12 níveis com ids 1–12, sem repetição', () => {
    expect(LEVELS).toHaveLength(12);
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('todos os níveis passam na validação (solúveis dentro do orçamento)', () => {
    for (const level of LEVELS) {
      expect(() => validateLevelDef(level), `nível ${level.id}`).not.toThrow();
    }
  });

  it('nomes de nível são únicos e curtos', () => {
    const names = LEVELS.map((l) => l.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name.length).toBeLessThanOrEqual(60);
  });

  it('todo nível ensina um conceito que existe no modo Aprender', () => {
    const conceptIds = new Set(CONCEPTS.map((c) => c.id));
    for (const level of LEVELS) {
      expect(conceptIds.has(level.conceptId), `nível ${level.id}`).toBe(true);
    }
  });

  it('todo conceito do modo Aprender é ensinado em ao menos um nível', () => {
    const taught = new Set(LEVELS.map((l) => l.conceptId));
    for (const concept of CONCEPTS) {
      expect(taught.has(concept.id), `conceito ${concept.id}`).toBe(true);
    }
  });

  it('conceitos têm explicação, uso no jogo e exemplo real', () => {
    expect(CONCEPTS.length).toBeGreaterThanOrEqual(8);
    for (const c of CONCEPTS) {
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.explanation.length).toBeGreaterThan(50);
      expect(c.inGame.length).toBeGreaterThan(20);
      expect(c.realLife.length).toBeGreaterThan(20);
    }
  });

  it('nenhum nível usa nó comprometido como única saída da origem', () => {
    for (const level of LEVELS) {
      const origin = level.nodes.find((n) => n.kind === 'origem');
      const exits = level.edges.filter((e) => e.a === origin?.id || e.b === origin?.id);
      const safeExits = exits.filter((e) => {
        const other = e.a === origin?.id ? e.b : e.a;
        return level.nodes.find((n) => n.id === other)?.kind !== 'comprometido';
      });
      expect(safeExits.length, `nível ${level.id}`).toBeGreaterThan(0);
    }
  });
});
