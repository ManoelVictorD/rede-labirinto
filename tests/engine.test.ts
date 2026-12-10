import { describe, expect, it } from 'vitest';
import {
  LEVELS,
  evaluateRoute,
  hintRoute,
  scoreRoute,
  shortestSafeRoute,
} from '../src/lib/engine';

describe('evaluateRoute', () => {
  const level = LEVELS[0]; // Nível 1: origem-a-destino 26 ms; origem-b-destino 34 ms.

  it('aceita a rota ótima do nível 1 com o custo exato', () => {
    const result = evaluateRoute(level, ['origem', 'a', 'destino']);
    expect(result.valid).toBe(true);
    expect(result.totalMs).toBe(26);
    expect(result.hops).toBe(2);
    expect(result.linkMs).toBe(26);
    expect(result.firewallMs).toBe(0);
    expect(result.dnsBonusMs).toBe(0);
  });

  it('aceita rota mais cara dentro do orçamento', () => {
    const result = evaluateRoute(level, ['origem', 'b', 'destino']);
    expect(result.valid).toBe(true);
    expect(result.totalMs).toBe(34);
  });

  it('rejeita rota que não começa na origem', () => {
    expect(evaluateRoute(level, ['a', 'destino']).valid).toBe(false);
  });

  it('rejeita rota que não termina no destino', () => {
    expect(evaluateRoute(level, ['origem', 'a']).valid).toBe(false);
  });

  it('rejeita salto sem enlace', () => {
    const result = evaluateRoute(level, ['origem', 'a', 'b', 'destino']);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/enlace/);
  });

  it('rejeita loop (nó repetido)', () => {
    const result = evaluateRoute(level, ['origem', 'a', 'origem', 'a', 'destino']);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/loop/);
  });

  it('rejeita rota com nó inexistente', () => {
    const result = evaluateRoute(level, ['origem', 'fantasma', 'destino']);
    expect(result.valid).toBe(false);
  });

  it('rejeita rota vazia e rota de um nó só', () => {
    expect(evaluateRoute(level, []).valid).toBe(false);
    expect(evaluateRoute(level, ['origem']).valid).toBe(false);
  });

  it('rejeita rota que passa por nó comprometido', () => {
    const level2 = LEVELS[1];
    const result = evaluateRoute(level2, ['origem', 'x', 'c', 'destino']);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/comprometido/);
  });

  it('rejeita rota acima do orçamento', () => {
    // Nível 4: sem DNS a rota custa 47 ms, acima do orçamento de 30 ms.
    const level4 = LEVELS[3];
    const result = evaluateRoute(level4, ['origem', 'a', 'destino']);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/orçamento/);
    expect(result.totalMs).toBe(47);
  });

  it('soma o custo do firewall e o bônus do DNS', () => {
    const level3 = LEVELS[2];
    const fw = evaluateRoute(level3, ['origem', 'fw', 'destino']);
    expect(fw.valid).toBe(true);
    expect(fw.firewallMs).toBe(15);
    expect(fw.totalMs).toBe(43);

    const level4 = LEVELS[3];
    const dns = evaluateRoute(level4, ['origem', 'dns', 'destino']);
    expect(dns.valid).toBe(true);
    expect(dns.dnsBonusMs).toBe(10);
    expect(dns.totalMs).toBe(15);
  });

  it('rejeita rota acima do TTL do nível', () => {
    // Nível sintético com TTL 2: a rota de 3 saltos existe nos enlaces,
    // mas o pacote morre antes de chegar.
    const ttlLevel = {
      ...LEVELS[0],
      maxHops: 2,
      nodes: [
        { id: 'origem', x: 90, y: 310, kind: 'origem' as const, label: 'Você' },
        { id: 'a', x: 300, y: 200, kind: 'roteador' as const, label: 'Roteador A' },
        { id: 'b', x: 500, y: 200, kind: 'roteador' as const, label: 'Roteador B' },
        { id: 'destino', x: 700, y: 310, kind: 'destino' as const, label: 'Servidor' },
      ],
      edges: [
        { a: 'origem', b: 'a', latency: 5 },
        { a: 'a', b: 'b', latency: 5 },
        { a: 'b', b: 'destino', latency: 5 },
      ],
    };
    const result = evaluateRoute(ttlLevel, ['origem', 'a', 'b', 'destino']);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/TTL/);
    // E o nível 6 real tem TTL 3 e rota ótima de 3 saltos — dentro do limite.
    expect(evaluateRoute(LEVELS[5], ['origem', 'a', 'c', 'destino']).valid).toBe(true);
  });
});

describe('shortestSafeRoute', () => {
  it('encontra a rota ótima exata de cada nível', () => {
    const expected: Record<number, { totalMs: number; hops: number }> = {
      1: { totalMs: 26, hops: 2 },
      2: { totalMs: 34, hops: 3 },
      3: { totalMs: 43, hops: 2 },
      4: { totalMs: 15, hops: 2 },
      5: { totalMs: 18, hops: 3 },
      6: { totalMs: 24, hops: 3 },
      7: { totalMs: 32, hops: 3 },
      8: { totalMs: 26, hops: 3 },
      9: { totalMs: 24, hops: 3 },
      10: { totalMs: 52, hops: 3 },
      11: { totalMs: 38, hops: 5 },
      12: { totalMs: 34, hops: 5 },
    };
    for (const level of LEVELS) {
      const best = shortestSafeRoute(level);
      expect(best, `nível ${level.id}`).not.toBeNull();
      expect(best?.totalMs, `nível ${level.id}`).toBe(expected[level.id].totalMs);
      expect(best?.route.length, `nível ${level.id}`).toBe(expected[level.id].hops + 1);
      // A rota ótima nunca passa por nó comprometido.
      for (const id of best?.route ?? []) {
        const node = level.nodes.find((n) => n.id === id);
        expect(node?.kind).not.toBe('comprometido');
      }
    }
  });

  it('a dica é a rota ótima e é uma rota válida', () => {
    for (const level of LEVELS) {
      const hint = hintRoute(level);
      expect(hint).not.toBeNull();
      const check = evaluateRoute(level, hint ?? []);
      expect(check.valid, `nível ${level.id}`).toBe(true);
    }
  });
});

describe('scoreRoute', () => {
  it('3 estrelas para a rota ótima sem dica', () => {
    const level = LEVELS[0];
    const evaluation = evaluateRoute(level, ['origem', 'a', 'destino']);
    const score = scoreRoute(level, evaluation, 0);
    expect(score.stars).toBe(3);
    expect(score.points).toBe(1000 - 26 * 6);
  });

  it('2 estrelas para rota até 50% acima da ótima', () => {
    const level = LEVELS[0];
    const evaluation = evaluateRoute(level, ['origem', 'b', 'destino']); // 34 ms vs 26 ms ótima
    const score = scoreRoute(level, evaluation, 0);
    expect(score.stars).toBe(2);
  });

  it('dica tira uma estrela (nunca abaixo de 1)', () => {
    const level = LEVELS[0];
    const evaluation = evaluateRoute(level, ['origem', 'a', 'destino']);
    expect(scoreRoute(level, evaluation, 1).stars).toBe(2);
    expect(scoreRoute(level, evaluation, 1).points).toBeLessThan(
      scoreRoute(level, evaluation, 0).points,
    );
  });

  it('pontuação nunca fica abaixo de 100', () => {
    const level = LEVELS[11];
    // Rota válida pelo sul (44 ms) com 5 dicas: 1000 − 44×6 − 5×150 < 0 → piso 100.
    const evaluation = evaluateRoute(level, ['origem', 'b', 'c', 'g', 'h', 'destino']);
    expect(evaluation.valid).toBe(true);
    expect(evaluation.totalMs).toBe(44);
    expect(scoreRoute(level, evaluation, 5).points).toBe(100);
  });
});
