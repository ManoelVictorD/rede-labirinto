# Rede Labirinto

[![CI](https://github.com/ManoelVictorD/rede-labirinto/actions/workflows/ci.yml/badge.svg)](https://github.com/ManoelVictorD/rede-labirinto/actions/workflows/ci.yml)
[![Pages](https://github.com/ManoelVictorD/rede-labirinto/actions/workflows/pages.yml/badge.svg)](https://github.com/ManoelVictorD/rede-labirinto/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-mint.svg)](LICENSE)

**Redes de computadores são abstratas — ninguém visualiza roteamento. Aqui você vê.**

> Jogue no ar: **https://manoelvictord.github.io/rede-labirinto/**

## A dor

Roteamento, latência, DNS, firewall, BGP, TTL — os conceitos de redes são
abstratos e quem está aprendendo não consegue *ver* o que acontece com um
pacote. O que existe hoje é livro, slide ou simulador pesado em inglês
(Packet Tracer exige instalação e conta) — nada que um estudante brasileiro
abra no navegador e aprenda jogando em 5 minutos, em pt-BR, de graça.

O **Rede Labirinto** resolve isso como puzzle: você conecta a origem ao
destino clicando nos nós da rede, soma a latência de cada enlace, desvia de
nós comprometidos, atravessa firewalls, usa o cache do DNS e respeita o TTL.
Cada nível ensina um conceito real — e o modo **Aprender** explica o mesmo
conceito em linguagem simples, com o "no jogo" e o "na vida real".

## O que a v1 faz

- **12 níveis jogáveis** — do primeiro pacote à rede inteira (DNS + firewall + nó invadido no mesmo mapa), com orçamento de latência, par de saltos e TTL.
- **Mecânica de roteamento real** — custo por salto em ms, firewall que soma 15 ms de inspeção, DNS que devolve 10 ms de cache, nó comprometido proibido, TTL que mata o pacote.
- **Pontuação e estrelas** — 3 estrelas para a rota ótima sem dica; dica mostra a rota ótima tracejada e custa 150 pontos e uma estrela.
- **Modo Aprender** — 9 conceitos (roteamento, latência, nó comprometido, firewall, DNS, TTL, BGP, redundância, congestionamento) explicados sem jargão.
- **Cartão de conceito ao concluir** — cada nível termina explicando o conceito que você acabou de praticar.
- **Progresso local** — estrelas e pontos ficam só no seu navegador (localStorage); nada é enviado a servidor nenhum.
- **100% local, offline, sem conta, grátis.**

## Exemplo verificado à mão

Nível 1, rota ótima: Você → Roteador A → Servidor.

| Passo | Cálculo | Valor |
| ----- | ------- | ----- |
| Enlace Você–Roteador A | latência do enlace | 12 ms |
| Enlace Roteador A–Servidor | latência do enlace | 14 ms |
| **Total** | | **26 ms** |
| Orçamento do nível | | 40 ms |
| Pontos | 1000 − 26 × 6 | **844** |
| Estrelas | rota ótima, sem dica | **★★★** |

A rota alternativa (Você → Roteador B → Servidor) custa 34 ms — válida, mas
2 estrelas. O motor calcula a rota ótima por enumeração exata de caminhos
simples (não por Dijkstra: o bônus do DNS é peso negativo) — ver
`docs/architecture.md`.

## Como jogar

1. Clique num nó ligado por uma linha ao último nó da sua rota.
2. Desvie dos nós vermelhos com **X** (comprometidos): passar por eles é proibido.
3. Some as latências: a rota tem que caber no orçamento do nível.
4. Clique em **Enviar rota**. Se for válida, o pacote viaja e você vê o cartão de conclusão.
5. Clicar no nó anterior desfaz um salto; clicar na origem recomeça a rota.

## Como rodar

```bash
npm ci
npm test        # testes (Vitest)
npm run lint    # ESLint
npm run build   # build de produção (tsc + Vite)
npm run dev     # servidor de desenvolvimento
```

Requer Node ≥ 24.24.0 (release de segurança de 09/dez/2026 — baseline A32).

## Arquitetura

Ver [`docs/architecture.md`](docs/architecture.md): motor puro de roteamento
(`src/lib/engine.ts`, sem React nem DOM), 12 níveis como dados validados,
UI em React + SVG, progresso em `localStorage` com validação na leitura.

## Segurança

Jogo single-player 100% local: sem servidor, sem conta, sem dado pessoal, sem
rede. Modelo de ameaça em [`THREAT-MODEL.md`](THREAT-MODEL.md), resposta a
incidente em [`docs/INCIDENT-RESPONSE.md`](docs/INCIDENT-RESPONSE.md) e teste
adversário em [`docs/TESTE-ADVERSARIO.md`](docs/TESTE-ADVERSARIO.md). CI com
Gitleaks, `npm audit`, Trivy, Semgrep + CodeQL (`security-extended`), zizmor,
Dependency Review, SBOM e verificação de console silencioso (A39).
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/images/terms/tags/ia9ocy2h4bai5in5sseezjrbu/contact.php — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.
## Fontes e honestidade

- Os conceitos (roteamento, DNS, TTL, BGP, firewall) seguem as definições
  padrão da área; as latências do jogo são **valores de jogo** para ensinar
  os conceitos — o README e o rodapé do jogo dizem isso com todas as letras.
- Nenhum número de medição real é apresentado: o jogo não mede rede nenhuma.

## Roadmap

- Modo contrarrelógio (entregar N pacotes contra o relógio).
- Editor de níveis (monte sua rede e compartilhe por link — tudo local).
- Níveis sobre IPv6, NAT e roteamento por política.
- Trilha sonora opcional (sem autoplay, sem rede).

## Licença

MIT — ver [LICENSE](LICENSE).


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
