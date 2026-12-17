// Testes antecipatórios (A109, 17/12/2026): metamórfico, golden e
// combinatorial sobre o motor de roteamento.
import { describe, expect, it } from 'vitest';
import { LEVELS, evaluateRoute, shortestSafeRoute } from '../src/lib/engine';

describe('antecipatórios — metamórfico', () => {
  it('rota ótima nunca passa por nó comprometido, em nenhum nível', () => {
    for (const level of LEVELS) {
      const best = shortestSafeRoute(level);
      expect(best, level.name).not.toBeNull();
      const kinds = best!.route.map((id) => level.nodes.find((n) => n.id === id)?.kind);
      expect(kinds).not.toContain('comprometido');
    }
  });
  it('enlaces são direcionados: inverter a rota não é válido', () => {
    const level = LEVELS[0];
    const ida = evaluateRoute(level, ['origem', 'a', 'destino']);
    const volta = evaluateRoute(level, ['destino', 'a', 'origem']);
    expect(ida.valid).toBe(true);
    expect(volta.valid).toBe(false);
  });
  it('a ótima nunca custa mais que qualquer rota válida conhecida', () => {
    const level = LEVELS[0];
    const best = shortestSafeRoute(level)!;
    for (const rota of [['origem', 'a', 'destino'], ['origem', 'b', 'destino']]) {
      const avaliada = evaluateRoute(level, rota);
      if (avaliada.valid) expect(best.totalMs).toBeLessThanOrEqual(avaliada.totalMs);
    }
  });
});

describe('antecipatórios — golden + combinatorial', () => {
  it('golden: 12 níveis, ótima do nível 1 é origem→a→destino (26 ms)', () => {
    expect(LEVELS).toHaveLength(12);
    expect(shortestSafeRoute(LEVELS[0])).toEqual({ route: ['origem', 'a', 'destino'], totalMs: 26 });
  });
  it('combinatorial: toda rota ótima cabe no orçamento do nível', () => {
    for (const level of LEVELS) {
      const best = shortestSafeRoute(level)!;
      expect(best.totalMs, level.name).toBeLessThanOrEqual(level.budgetMs);
      expect(evaluateRoute(level, best.route).valid, level.name).toBe(true);
    }
  });
});
