import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEVELS, evaluateRoute, shortestSafeRoute } from '../src/lib/engine';

// MC/DC: rota valida exige comecar na origem E terminar no destino
// E nao passar por no comprometido. Cada violacao sozinha invalida.
describe('A200 MC/DC e codificacao segura', () => {
  it('cada condicao da rota decide de forma independente', () => {
    const nivel = LEVELS[0]!;
    const segura = shortestSafeRoute(nivel);
    expect(segura).not.toBeNull();
    const rota = segura!.route;
    expect(evaluateRoute(nivel, rota).valid).toBe(true);
    expect(evaluateRoute(nivel, [...rota].reverse()).valid).toBe(false);
    expect(evaluateRoute(nivel, rota.slice(0, -1)).valid).toBe(false);
    const comprometido = nivel.nodes.find((n) => n.kind === 'comprometido');
    if (comprometido) {
      const comRisco = [rota[0]!, comprometido.id, rota[rota.length - 1]!];
      expect(evaluateRoute(nivel, comRisco).valid).toBe(false);
    }
  });
  it('padrao de codificacao e analisador presentes', () => {
    expect(readFileSync('docs/CODIFICACAO-SEGURA.md', 'utf8')).toContain('PW.5.1');
    expect(readFileSync('eslint.config.js', 'utf8').length).toBeGreaterThan(0);
    expect(readFileSync('docs/SLO.md', 'utf8')).toContain('Caixa-preta');
  });
});
