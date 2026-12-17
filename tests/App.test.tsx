import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('App', () => {
  it('renderiza o jogo no nível 1 com HUD e tabuleiro', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Rede Labirinto/ })).toBeInTheDocument();
    expect(screen.getByText('Primeiro pacote')).toBeInTheDocument();
    expect(screen.getByLabelText(/Mapa da rede do nível 1/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enviar rota/ })).toBeInTheDocument();
    expect(screen.getByText('Latência da rota')).toBeInTheDocument();
    expect(screen.getByText(/\/ 40 ms/)).toBeInTheDocument();
  });

  it('completa o nível 1 clicando nos nós e mostra o cartão de conclusão', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Roteador A — nó/ }));
    await user.click(screen.getByRole('button', { name: /Servidor — nó/ }));
    await user.click(screen.getByRole('button', { name: /Enviar rota/ }));
    expect(await screen.findByText(/Pacote entregue/)).toBeInTheDocument();
    expect(screen.getByText(/844 pontos/)).toBeInTheDocument();
    expect(screen.getByText(/Você aprendeu: Roteamento/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Próximo nível/ })).toBeInTheDocument();
  });

  it('avisa quando o jogador tenta passar por nó comprometido', async () => {
    const user = userEvent.setup();
    render(<App />);
    // Vai para o nível 2 pela lista de níveis (o card do nível 2).
    await user.click(screen.getByRole('tab', { name: 'Níveis' }));
    await user.click(screen.getByRole('button', { name: /Nó comprometido/ }));
    await user.click(screen.getByRole('button', { name: /Nó invadido/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/comprometido/);
  });

  it('a aba Aprender lista os 9 conceitos', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Aprender' }));
    for (const title of [
      'Roteamento',
      'Latência',
      'Nó comprometido',
      'Firewall',
      'DNS',
      'TTL',
      'BGP',
      'Redundância',
      'Congestionamento',
    ]) {
      // O título aparece no <summary> e pode reaparecer no texto — basta
      // existir ao menos uma ocorrência.
      expect(screen.getAllByText(title, { exact: false }).length).toBeGreaterThanOrEqual(1);
    }
    expect(document.querySelectorAll('details')).toHaveLength(9);
  });

  it('a aba Como jogar explica o objetivo e a legenda', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Como jogar' }));
    expect(screen.getByText('O objetivo')).toBeInTheDocument();
    expect(screen.getByText('Legenda dos nós')).toBeInTheDocument();
    expect(screen.getByText('Pontuação')).toBeInTheDocument();
  });

  it('a lista de níveis mostra os 12 níveis', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Níveis' }));
    const section = screen.getByLabelText('Todos os níveis');
    expect(within(section).getAllByRole('button')).toHaveLength(12);
  });

  it('a dica mostra a rota ótima e cobra pontos', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Dica/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Dica/);
    const dicas = screen.getByText('Dicas usadas').closest('div');
    expect(dicas).toHaveTextContent('1');
  });
});
