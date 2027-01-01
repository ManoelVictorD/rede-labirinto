# SLO e recuperação — Rede Labirinto

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Caixa-preta e caixa-branca em 31/12/2026

Referência: Google SRE Book, capítulo Monitoring Distributed
Systems. Sintoma caixa-preta deste produto: o tabuleiro abrir e a rota desenhada ser julgada na tela. Sinal
caixa-branca correspondente: a latência por enlace, o custo de firewall e o bônus de DNS calculados no motor. Chamado imediato só quando o
sintoma atinge quem usa ou quando a causa iminente está nomeada e
bem definida; detalhe interno sem sintoma vai para painel e
registro de investigação, sem chamado por cada variação interna.
Falha escondida por repetição automática conta como causa a
investigar no sinal interno, mesmo com a tela ainda respondendo.

## Quando chamar uma pessoa (ESP-20, 2027-01-01)

No labirinto, interromper alguém pede três sinais juntos: a rota
para de ser avaliada ou o nível trava para quem joga, existe correção
executável agora (reverter a entrega, consertar o motor de rotas ou
restaurar o progresso local) e a frustração é visível, com conceito de
rede ensinado errado pelo caminho. Dica cara demais, estrela difícil
e erro de QA sem sintoma na tela vão para registro e painel, para
ajuste calmo na próxima revisão.
