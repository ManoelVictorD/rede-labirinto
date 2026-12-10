# Teste Adversário — Rede Labirinto (baseline A21)

> Antes de cada release, um teste adversário tenta QUEBRAR o sistema.
> Vetores tentados, resultado de cada um e correções. Os vetores
> automatizados vivem em `tests/adversarial.test.ts` (rodam em todo
> `npm test`).
>
> Superfície de ataque deste jogo (100% local, sem servidor, sem SQL, sem
> login, sem campo de texto livre): o vetor é a **rota montada pelo
> jogador** (que vira avaliação e pontuação), a **definição dos níveis** e
> o **progresso salvo no localStorage**. Não há autenticação para burlar,
> nem banco remoto para injetar, nem upload para atravessar — ver
> THREAT-MODEL.md §4.

## Vetores automatizados (todos bloqueados ou tratados)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 1 | Rota `null` / `undefined` / string no lugar de array | Rejeitada (`valid: false`), sem exceção |
| 2 | Id de tipo errado dentro da rota (`42`, `null`, `{}`) | Rejeitado, sem exceção |
| 3 | Rota gigante (1000 saltos de loop) | Rejeitada (teto de saltos / loop), sem travar |
| 4 | Id vazio ou com caracteres de controle (`'a\nb'`) | Rejeitado |
| 5 | Rota que "pula" o grafo (origem → destino sem enlace) | Rejeitada — sem enlace direto |
| 6 | Rota com loop (nó repetido) | Rejeitada |
| 7 | Rota por nó comprometido (o atalho mais barato) | Rejeitada — entrega o pacote |
| 8 | Rota acima do orçamento | Rejeitada, com o custo e o orçamento no motivo |
| 9 | Rota acima do TTL | Rejeitada, com o TTL no motivo |
| 10 | Nível sem origem / sem destino | `validateLevelDef` lança erro legível |
| 11 | Id de nó duplicado na definição | Rejeitado por `validateLevelDef` |
| 12 | Enlace para nó inexistente | Rejeitado por `validateLevelDef` |
| 13 | Latência 0, negativa ou 201 | Rejeitada por `validateLevelDef` |
| 14 | Orçamento abaixo da rota mais barata (nível impossível) | Rejeitado por `validateLevelDef` |
| 15 | Todos os roteadores comprometidos (sem rota segura) | Rejeitado; `shortestSafeRoute` devolve `null` |
| 16 | Progresso corrompido (8 formatos: JSON inválido, versão 99, estrelas 5, chave não numérica, array, pontos negativos, `null`, `[]`) | Descartado — volta ao progresso zerado, sem quebrar |
| 17 | Falha de escrita no localStorage (cota cheia) | Não quebra o jogo (escrita em `try/catch`) |
| 18 | `recordCompletion` com resultado pior que o salvo | Melhor resultado preservado — nunca regride |

## Vetores verificados fora dos testes (manual, nesta release)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 19 | `dangerouslySetInnerHTML` / `innerHTML` / `eval(` no código | Nenhuma ocorrência em `src/` |
| 20 | URL `http://` fora de localhost em código, config ou docs | Nenhuma ocorrência |
| 21 | `fetch(` para domínio externo em `src/` | Nenhuma ocorrência — o jogo não faz rede |
| 22 | CSP via `<meta>` no HTML servido | Presente (`default-src 'self'`, sem `unsafe-inline`/`unsafe-eval`); `frame-ancestors` **não** está na meta (A39 — a diretiva só vale por header e gerava mensagem no console; a proteção contra framing é o frame-buster em `src/main.tsx`) |
| 23 | Dependência comprometida conhecida (verme ChainDrop/Shai-Hulud, A36) | Lockfile limpo: sem as versões comprometidas listadas; `npm audit --audit-level=high`: 0 vulnerabilidades |
| 24 | Console do navegador (A39) | **Totalmente silencioso** — leitura real do console com Playwright headless (chromium_headless_shell): 0 mensagens de qualquer nível, 0 page errors, 0 requisições falhadas, com o nível 1 concluído de verdade (verificado em 10/12/2026) |
| 25 | Rota ótima de cada nível conferida à mão | Os 12 valores exatos estão travados em `tests/engine.test.ts` (26, 34, 43, 15, 18, 24, 32, 26, 24, 52, 38, 34 ms) |

## Vetores NÃO tentados nesta release (limitação registrada)

- Teste de carga / DoS: o jogo é 100% local, sem servidor — não há endpoint
  para sobrecarregar; o teto de saltos e a validação de rota são a defesa
  contra entrada gigante.
- Bypass de autenticação / escalação de privilégio: não há autenticação nem
  multiusuário — não há o que burlar (THREAT-MODEL §5, A01/A07 N/A).
- Roubo de dado por acesso físico ao aparelho: fora do modelo de ameaça
  (THREAT-MODEL §7) — o jogo não promete proteger dado de quem tem o
  aparelho desbloqueado, e o dado é só progresso de jogo.
- Trapaça local (editar o próprio progresso no DevTools): fora do modelo
  (THREAT-MODEL §7) — sem ranking, o impacto é zero para os outros jogadores.

## Conclusão

Nenhum vetor burlado. O sistema nega por padrão (fail-closed) em todos os
vetores de validação, rejeita rota inválida com o motivo em pt-BR, descarta
progresso corrompido sem quebrar e escapa todo texto pelo React.
