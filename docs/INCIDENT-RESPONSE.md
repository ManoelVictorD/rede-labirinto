# Resposta a Incidente — Rede Labirinto

> Plano curto (baseline A26): o que fazer quando uma vulnerabilidade
> ou incidente for encontrado neste projeto.
>
> Contexto: jogo web 100% local, sem servidor, sem conta, sem segredo e sem
> pagamento. Não há dado em nuvem para vazar nem servidor para derrubar —
> os cenários abaixo são os que realmente se aplicam (ver THREAT-MODEL.md).

## 1. Quem age

- **Responsável:** Manoel Victor Duarte (mantenedor, e-mail
  victorduarterabelo@gmail.com).
- **Repórter:** quem encontrou o problema (ver SECURITY.md — o
  reporte é por advisory privado, nunca em issue pública).

## 2. Como conter

| Cenário | Contenção imediata |
| ------- | ------------------ |
| Dependência vulnerável (HIGH/CRITICAL) ou comprometida | Fixar a versão anterior no `package-lock.json` (nunca a versão comprometida — ver A36 no THREAT-MODEL) e travar o deploy: o Pages só publica o que passa no CI verde, e o CI bloqueia o merge até resolver |
| Action ou workflow comprometido (supply-chain no CI) | Revogar o que o workflow tocou, fixar as Actions por SHA no commit anterior conhecido, rodar o zizmor e o `gh actions-lock --verify` antes de qualquer novo push |
| XSS ou corrupção de rota achada em produção | Corrigir a validação ou o motor, publicar patch; o impacto é local (não há dado em servidor para corrigir em massa) |
| Nível impossível ou conceito errado no ar | Corrigir a definição do nível ou o texto do conceito e publicar patch; avisar no README e na release qual nível/conceito estava errado |
| Site fora do ar (Pages) | O workflow de uptime (`.github/workflows/uptime.yml`) abre a issue de alerta; checar o run do Deploy Pages e o status do GitHub; não há dado de usuário em risco (tudo local) |
| Perda de progresso do jogador (localStorage apagado) | Não há backup em nuvem por premissa do produto — o progresso é refeito jogando; orientar o jogador a não limpar os dados do site se quiser manter as estrelas |
| Segredo vazado | O projeto **não tem segredo nenhum** (nem chave de API, nem token). Se um dia houver: revogar/rotacionar imediatamente — segredo vazado = comprometido — e varrer o histórico com Gitleaks |

## 3. Prazos

- **Crítico (XSS executável, dependência comprometida no build, nível impossível no ar):** correção
  em até **24 h** após a confirmação.
- **Alto (dependência HIGH/CRITICAL):** correção na próxima janela
  de trabalho, no máximo **7 dias**.
- **Outros:** próximo ciclo, com prazo registrado na issue.

## 4. Como comunicar

- Jogadores afetados: aviso no README (seção de segurança) e na
  release de correção, com o que fazer (ex.: jogar o nível corrigido de novo).
- O repórter recebe retorno em até 5 dias úteis (ver SECURITY.md).
- Sem dado sensível na comunicação pública: o jogo não coleta dado pessoal
  nenhum — não há o que reproduzir.

## 5. Como registrar (post-mortem)

Toda correção de incidente ganha uma entrada no THREAT-MODEL.md
(seção 10, histórico de auditoria) e, se mudar a superfície de ataque,
uma revisão do modelo de ameaça com:

- o que aconteceu, o vetor, o impacto;
- o controle que falhou e o que mudou;
- o teste (adversário, de regressão) que passa a
  cobrir o vetor — ver `docs/TESTE-ADVERSARIO.md`.
