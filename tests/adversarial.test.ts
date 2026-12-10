/**
 * Testes adversariais (baseline A21): entradas malformadas, hostis ou
 * absurdas NUNCA quebram o motor — devolvem `valid: false` ou lançam um
 * erro controlado e legível. Nada aqui depende de rede, DOM ou relógio.
 */
import { describe, expect, it } from 'vitest';
import { LEVELS, evaluateRoute, shortestSafeRoute, validateLevelDef } from '../src/lib/engine';

describe('evaluateRoute com entrada hostil', () => {
  const level = LEVELS[0];

  it('não quebra com rota null, undefined ou não-array', () => {
    expect(evaluateRoute(level, null as unknown as string[]).valid).toBe(false);
    expect(evaluateRoute(level, undefined as unknown as string[]).valid).toBe(false);
    expect(evaluateRoute(level, 'origem' as unknown as string[]).valid).toBe(false);
  });

  it('não quebra com ids de tipo errado dentro da rota', () => {
    const weird = ['origem', 42, null, {}, 'destino'] as unknown as string[];
    expect(evaluateRoute(level, weird).valid).toBe(false);
  });

  it('não quebra com rota gigante (mil saltos de loop)', () => {
    const giant = Array.from({ length: 1000 }, (_, i) => (i % 2 === 0 ? 'origem' : 'a'));
    const result = evaluateRoute(level, [...giant, 'destino']);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/saltos|loop/);
  });

  it('não quebra com string vazia ou id com caracteres de controle', () => {
    expect(evaluateRoute(level, ['origem', '', 'destino']).valid).toBe(false);
    expect(evaluateRoute(level, ['origem', 'a\nb', 'destino']).valid).toBe(false);
  });

  it('rota que tenta "pular" por cima do grafo é rejeitada', () => {
    // origem -> destino não tem enlace direto no nível 1.
    expect(evaluateRoute(level, ['origem', 'destino']).valid).toBe(false);
  });
});

describe('validateLevelDef com definição hostil', () => {
  const good = LEVELS[0];

  it('rejeita nível sem origem', () => {
    const bad = { ...good, nodes: good.nodes.filter((n) => n.kind !== 'origem') };
    expect(() => validateLevelDef(bad)).toThrow(/origens/);
  });

  it('rejeita nível sem destino', () => {
    const bad = { ...good, nodes: good.nodes.filter((n) => n.kind !== 'destino') };
    expect(() => validateLevelDef(bad)).toThrow(/destino/);
  });

  it('rejeita ids de nó duplicados', () => {
    const bad = { ...good, nodes: [...good.nodes, { ...good.nodes[1] }] };
    expect(() => validateLevelDef(bad)).toThrow(/duplicado/);
  });

  it('rejeita enlace para nó inexistente', () => {
    const bad = { ...good, edges: [...good.edges, { a: 'a', b: 'fantasma', latency: 5 }] };
    expect(() => validateLevelDef(bad)).toThrow(/inexistente/);
  });

  it('rejeita latência zero, negativa ou absurda', () => {
    for (const latency of [0, -5, 201]) {
      const bad = { ...good, edges: good.edges.map((e) => ({ ...e, latency })) };
      expect(() => validateLevelDef(bad)).toThrow(/latência/);
    }
  });

  it('rejeita nível impossível (orçamento abaixo da rota mais barata)', () => {
    const bad = { ...good, budgetMs: 1 };
    expect(() => validateLevelDef(bad)).toThrow(/orçamento/);
  });

  it('rejeita nível sem rota segura (tudo comprometido no caminho)', () => {
    const bad = {
      ...good,
      nodes: good.nodes.map((n) => (n.kind === 'roteador' ? { ...n, kind: 'comprometido' as const } : n)),
    };
    expect(() => validateLevelDef(bad)).toThrow(/rota segura/);
  });

  it('shortestSafeRoute devolve null quando não há rota segura', () => {
    const blocked = {
      ...good,
      nodes: good.nodes.map((n) => (n.kind === 'roteador' ? { ...n, kind: 'comprometido' as const } : n)),
    };
    expect(shortestSafeRoute(blocked)).toBeNull();
  });
});
