# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/rede-labirinto/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: padrão repetido de IA, sem erro grosseiro na primeira tela
Correção: camada de personalidade onda 3 com motivo do domínio
Regressão: tests/design-personalidade.*

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `b3da626` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 07) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (labirinto de rede) na folha de contato 07; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 13 elementos interativos, foco de teclado em BUTTON:Níveis, overflow 0px, erros de console 0; tablet: HTTP 200, 13 elementos interativos, foco de teclado em BUTTON:Níveis, overflow 0px, erros de console 0; mobile: HTTP 200, 13 elementos interativos, foco de teclado em BUTTON:Níveis, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |

## Onda G6 2026-12-19 — classes novas (wf-codeql-linguagens, gh-workflows-ativos)

- Causa/correcao: gh-workflows-ativos: workflow CI estava disabled_manually e foi reativado via API (PUT actions/workflows/<id>/enable) antes deste push; matriz CodeQL conferida com javascript-typescript (security-extended, build-mode none, category por linguagem). Race de caminho em scripts/format-check.mjs e scripts/lint-real.mjs corrigida com Dirent (withFileTypes) + leitura por fd com O_NOFOLLOW/fstatSync, executados localmente.
- Verificacao: diff conferido arquivo a arquivo, scripts alterados executados localmente quando aplicavel e CI no HEAD deste commit acompanhado ate concluir; alertas CodeQL nao-Scorecard abertos conferidos apos o run.
- AUD-01..09: PASSA na ultima ocorrencia registrada (auditoria de 2026-12-19), sem regressao introduzida por esta correcao.

## Auditoria especializada 2026-12-21 05:30 -03 — Frente C (AUD-02 layout visual / A149)

Erro medido ao vivo nas Pages em 320px: overflow horizontal de 36px; botão Como jogar de 283px até 356px (nav de abas flex sem quebra) e SVG do tabuleiro de 16px até 560px (largura mínima fixa de 34rem).
Correção de raiz na mesma passada: nav de abas com flex-wrap; SVG responsivo com viewBox, w-full e max-w-full, sem largura mínima fixa, contêiner com min-width:0.
Regressão nomeada pelo erro: `tests/overflow-nav-svg-320.test.ts`.
Verificação renderizada local pós-correção (build local, larguras
320/390/768/1024/1440): overflow horizontal 0px nas cinco larguras,
console sem erro novo, captura de 320px olhada como espectador.
Suíte local: vitest 68/68 testes verdes.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA (mantido) | Sem mudança de identidade nesta correção; veredito mantido da última ocorrência registrada e da base de 2026-12-21 04:40, sem reauditoria nesta frente. |
| AUD-02 Layout visual | PASSA (pós-correção) | Overflow em 320px zerado na verificação renderizada local nas cinco larguras, captura de 320px olhada; correção de raiz descrita acima, sem corte de conteúdo. |
| AUD-03 UX/navegação/responsivo | PASSA (mantido) | Responsividade em 320px restabelecida pela correção; demais itens mantidos da última ocorrência/base 04:40. |
| AUD-04 Acessibilidade/performance visual | PASSA (mantido) | Região rolável focável e nomeada quando aplicável; demais itens mantidos da última ocorrência/base 04:40. |
| AUD-05 Front-end/console | PASSA (mantido) | Console sem erro novo nas cinco larguras; suíte local verde. |
| AUD-06 Back-end/API/dados/segurança | PASSA (mantido) | Sem mudança de contrato, dado ou superfície de segurança; veredito mantido da última ocorrência/base 04:40. |
| AUD-07 Full-stack/integração | PASSA (mantido) | Fluxo principal renderizado nas cinco larguras; suíte local verde. |
| AUD-08 Arsenal/referências aplicadas | PASSA (mantido) | Cadeia referência→decisão→evidência já registrada neste documento e em `docs/DESIGN.md`; sem alteração nesta frente. |
| AUD-09 Cético independente | PASSA (mantido) | Segunda verificação: medição renderizada pós-correção confere o erro nomeado zerado; nenhum PASSA novo sem evidência nesta seção. |
