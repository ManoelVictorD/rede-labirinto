# Runbook de operacao: Rede Labirinto

Procedimento derivado do README, dos workflows em `.github/workflows/`
e de `docs/SLO.md` e `docs/ROLLBACK.md` deste repositorio. Nada aqui
foi inventado: sem endpoint, contato ou etapa que o repositorio nao
tenha.

## Escopo

Jogo web 100% local em pt-BR para aprender redes conectando origem
e destino, somando latencia e desviando de firewall, publicado no
GitHub Pages. Sem servidor, sem conta, sem segredo e sem
pagamento.

## Subida local

Comandos do README, na raiz do repositorio:

```bash
npm ci
npm test
npm run lint
npm run build
npm run dev
```

`npm run build` faz o typecheck e o build de producao com Vite;
`npm run dev` sobe o jogo em desenvolvimento.

## Publicacao

O workflow `pages.yml` publica o jogo no GitHub Pages a partir da
branch principal, com `ci.yml` verde no commit. Fase nova ou
mudanca de regra entra com teste na suite, nunca so com ajuste
visual.

## Saude e verificacao

- Uptime: `uptime.yml`. DAST: `zap.yml`.
- CI de push: `ci.yml`, `fuzz.yml`, `ia-adversarial.yml`,
  `secret-scan.yml`, `scorecard.yml`, `socket.yml` e
  `pre-commit.yml`.
- Mutacao agendada: `mutacao.yml`.
- Objetivo de `docs/SLO.md`: demonstracao ou servico disponivel e
  integro, com orcamento de erro mensal de 1% das verificacoes de
  uptime quando ha uptime. Falha de deteccao so fecha com recuperacao
  verificada, nunca por silencio.
- Nunca acesse a URL do canario A49, em nenhuma hipotese: ela existe
  para detectar acesso indevido, nao para teste.

## Incidente

- Site fora do ar ou adulterado: reverta para o ultimo commit
  integro e republica pelo `pages.yml`.
- Reporte de seguranca: GitHub Security Advisories, como registra
  `SECURITY.md`, com confirmacao em ate 5 dias uteis.
- Plano completo em `docs/INCIDENT-RESPONSE.md`, proporcional a
  jogo local sem dado em nuvem.
- Registre o observado, o commit em producao e o horario antes de
  corrigir. Correcao entra pelo fluxo normal, com CI verde, nunca por
  edicao direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue publica:
  siga o canal privado de `SECURITY.md`. Duvida de uso e bug sem
  detalhe exploravel seguem os templates citados em `SUPPORT.md`.

## Rollback

1. Identifique a ultima release ou tag boa em GitHub Releases.
2. Restaure o artefato dela sem tocar dado do usuario.
3. Verifique a demonstracao abrindo, o console limpo e a suite verde
   no commit restaurado.
4. Registre causa e correcao no CHANGELOG antes de nova release.
Pages: redeploy do commit da tag boa pelo workflow de
publicacao.
Drill: exercitar este roteiro a cada release maior, como manda
`docs/ROLLBACK.md`.
