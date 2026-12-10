# Política de segurança

## Reportar uma vulnerabilidade

**Não abra uma issue pública** para reportar uma vulnerabilidade de segurança.

Reporte de forma privada em [GitHub Security Advisories](https://github.com/ManoelVictorD/rede-labirinto/security/advisories/new)
("Report a vulnerability"). Descreva o problema, os passos para reproduzir e,
se possível, o impacto.

## O que acontece depois

1. Confirmamos o recebimento em até 5 dias úteis.
2. Investigamos, corrigimos e publicamos a correção com crédito a quem reportou
   (se desejar).
3. Divulgamos a correção no CHANGELOG e, quando aplicável, em um advisory do
   GitHub.

## Escopo

Este projeto é um jogo web 100% local: não há servidor, conta, nem dado pessoal
trafegando. O escopo de segurança cobre o código do jogo, suas dependências e
o pipeline de CI (incluindo o deploy no GitHub Pages). O modelo de ameaça
completo está em [`THREAT-MODEL.md`](THREAT-MODEL.md).

## Boas práticas para quem joga

- O progresso (estrelas e pontos) fica no navegador do aparelho
  (localStorage): limpar os dados do navegador apaga tudo.
- O jogo nunca pede senha, Pix ou dado de pagamento: qualquer tela que peça
  isso não é o Rede Labirinto.
- As latências do jogo são valores educativos para ensinar os conceitos: o
  jogo não mede a sua rede e não faz nenhuma afirmação sobre ela.
