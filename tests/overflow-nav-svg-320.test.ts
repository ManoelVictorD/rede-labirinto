import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Regressão AUD-02 21/12/2026: em 320px o botão "Como jogar" vazava até
// 356px (nav flex sem quebra, overflow de 36px) e o SVG do tabuleiro
// tinha largura mínima de 34rem (544px), vazando até 560px.
const app = readFileSync('src/App.tsx', 'utf8');
const board = readFileSync('src/components/Board.tsx', 'utf8');

describe('overflow horizontal em 320px (nav e SVG)', () => {
  it('nav de abas quebra de linha', () => {
    expect(app).toContain('flex max-w-6xl flex-wrap gap-2');
  });
  it('SVG responsivo com viewBox, sem largura mínima fixa', () => {
    expect(board).toContain('viewBox="0 0 1000 620"');
    expect(board).toContain('w-full max-w-full');
    expect(board).not.toContain('min-w-[34rem]');
  });
});
