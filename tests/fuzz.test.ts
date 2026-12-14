/**
 * Fuzz/property A46 (auditoria 14/12/2026, regressão A69): entradas não
 * confiáveis = localStorage (progresso) e rota digitada (engine).
 * Gerador determinístico (semente fixa, sem dependência nova).
 * Invariantes: loadProgress nunca lança e devolve progresso válido com
 * totalPoints recalculado; evaluateRoute nunca lança, rota válida só
 * sem nó comprometido/loop e dentro do orçamento/TTL.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { LEVELS, MAX_ROUTE_HOPS, evaluateRoute } from '../src/lib/engine';
import { STORAGE_KEY, emptyProgress, loadProgress } from '../src/lib/storage';

let estado = 0xBADA55;
function rnd(): number {
  estado |= 0; estado = (estado + 0x6d2b79f5) | 0;
  let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const escolher = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
function valorAleatorio(prof: number): unknown {
  const r = rnd();
  if (prof > 2 || r < 0.45) {
    return escolher([null, true, 0, -5, 1e308, 'x', '', '__proto__', '1', 3, 2000, 2001]);
  }
  if (r < 0.65) return Array.from({ length: Math.floor(rnd() * 4) }, () => valorAleatorio(prof + 1));
  const obj: Record<string, unknown> = {};
  for (const k of ['version', 'completed', 'totalPoints', 'stars', 'points', '1', 'abc']) {
    if (rnd() < 0.8) obj[k] = valorAleatorio(prof + 1);
  }
  return obj;
}

afterEach(() => window.localStorage.clear());

describe('fuzz A46 — storage + engine', () => {
  it('loadProgress sobre 500 payloads aleatórios nunca quebra nem confia no total', () => {
    for (let i = 0; i < 500; i++) {
      const bruto = rnd() < 0.2 ? String(valorAleatorio(0)).slice(0, 200)
        : JSON.stringify(valorAleatorio(0));
      window.localStorage.setItem(STORAGE_KEY, bruto);
      const p = loadProgress();
      expect(p.version).toBe(1);
      const soma = Object.values(p.completed).reduce((s, e) => s + e.points, 0);
      expect(p.totalPoints).toBe(soma);
      for (const e of Object.values(p.completed)) {
        expect([1, 2, 3]).toContain(e.stars);
        expect(e.points).toBeGreaterThanOrEqual(0);
        expect(e.points).toBeLessThanOrEqual(2000);
      }
    }
    window.localStorage.setItem(STORAGE_KEY, '{"version":1,"completed":{},"totalPoints":99999}');
    expect(loadProgress()).toEqual(emptyProgress());
  });

  it('evaluateRoute sobre 500 rotas aleatórias nunca lança e válida é segura', () => {
    for (let i = 0; i < 500; i++) {
      const level = escolher(LEVELS);
      const ids = [...level.nodes.map((n) => n.id), 'inexistente', '', '__proto__'];
      const rota = Array.from({ length: Math.floor(rnd() * 25) }, () => escolher(ids));
      const ev = evaluateRoute(level, rota as string[]);
      expect(typeof ev.valid).toBe('boolean');
      if (ev.valid) {
        expect(ev.hops).toBeLessThanOrEqual(MAX_ROUTE_HOPS);
        expect(ev.totalMs).toBeLessThanOrEqual(level.budgetMs);
        expect(new Set(rota).size).toBe(rota.length);
        for (const id of rota) {
          expect(level.nodes.find((n) => n.id === id)?.kind).not.toBe('comprometido');
        }
      } else {
        expect(ev.reason).toBeTruthy();
      }
    }
  });
});
