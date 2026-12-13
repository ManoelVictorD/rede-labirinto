# Modelo de ameaça — Rede Labirinto

> Jogo web 100% local (React + Vite), sem servidor, sem conta, sem
> pagamento, sem service worker. A baseline aplicada é a seção 1 (todos os
> projetos) + seção 3 (sites estáticos / jogo single-player local) do
> documento `seguranca-baseline-projetos.md`. Itens da seção 2
> (back-end/dados de usuários) não se aplicam — não há back-end nem dado de
> usuário fora do aparelho — ver §6.

## 1. O que o jogo é — e o que ele não é

- **É:** um puzzle educativo de roteamento. O jogador monta uma rota da
  origem ao destino desviando de nós comprometidos e aprende conceitos reais
  de redes (roteamento, latência, DNS, firewall, BGP, TTL) jogando.
- **Não é:** simulador de rede real, ferramenta de diagnóstico, nem fonte
  de medição: as latências são valores de jogo, ditos como tais no README e
  no rodapé do app. Não mede a rede do usuário, não envia nada para lugar
  nenhum.
- **Dado que o jogo toca:** só o progresso do jogador (estrelas e pontos por
  nível), no `localStorage` do aparelho. Nenhum dado pessoal.

## 2. Ativos (o que precisa ser protegido)

| Ativo | Onde vive | Impacto se comprometido |
| ----- | --------- | ----------------------- |
| Progresso do jogador | localStorage, só no aparelho | Perda do progresso (baixo impacto — é dado de jogo, não pessoal) |
| Definições dos níveis | `src/lib/engine.ts` | Nível impossível ou com rota ótima errada → jogador travado ou aprendendo errado. Por isso todo nível passa por `validateLevelDef` nos testes |
| Conteúdo educativo | `src/lib/concepts.ts` | Conceito errado ensinado como certo. Por isso as explicações seguem as definições padrão e o jogo marca os valores como valores de jogo |
| Código e pipeline (CI/Pages) | GitHub | Código adulterado no build ou no deploy atinge todos os jogadores do Pages |

## 3. Atores de ameaça

| Ator | Motivação | Capacidade |
| ---- | --------- | ---------- |
| Jogador que edita o progresso | Ganhar estrelas sem jogar | Alta no próprio aparelho — e irrelevante: o progresso é só dele, não há ranking nem competição |
| Atacante de supply-chain | Comprometer dependência ou Action e adulterar o build no Pages | Alta — é o vetor principal de um site estático (ver §4.4) |
| Site malicioso que emoldura o jogo (clickjacking) | Fazer o usuário interagir com o jogo sem perceber | Média — compensado pelo frame-buster (§4.3) |
| Quem tem acesso físico ao aparelho | Ler ou apagar o progresso | Fora do modelo: o jogo não promete proteger dado de quem tem o aparelho desbloqueado (§7) |

## 4. Vetores e controles

### 4.1 Dado hostil no progresso salvo (corrupção de localStorage)

- **Vetor:** `localStorage` editado à mão, corrompido ou de versão antiga;
  `localStorage` indisponível (modo privado, cota cheia).
- **Controles:**
  - Leitura validada (`src/lib/storage.ts`): versão, tipos, faixas e formato
    de chave conferidos; qualquer valor fora do formato é descartado e o
    jogo volta ao progresso zerado, sem quebrar.
  - Escrita em `try/catch`: falha de persistência nunca quebra o jogo.
  - `recordCompletion` nunca regride o melhor resultado (estrelas e pontos
    guardam o máximo).
- **Verificação:** `tests/storage.test.ts` (8 valores corrompidos + falha de
  escrita), `docs/TESTE-ADVERSARIO.md`.

### 4.2 Nível impossível ou com rota ótima errada (integridade do conteúdo)

- **Vetor:** nível sem rota segura, orçamento abaixo da rota mais barata,
  par acima da rota ótima, enlace para nó inexistente.
- **Controles:**
  - `validateLevelDef` em `src/lib/engine.ts` rejeita a definição inválida
    com o motivo; **todos os 12 níveis** passam por ela nos testes
    (`tests/levels.test.ts`).
  - A rota ótima de cada nível é calculada por enumeração exata de caminhos
    simples e tem o valor exato travado em teste (`tests/engine.test.ts`).
  - O motor nunca usa Dijkstra: o bônus do DNS é peso negativo e Dijkstra
    não aceita peso negativo (ver `docs/architecture.md` §3).
- **Verificação:** `tests/levels.test.ts` + `tests/engine.test.ts`.

### 4.3 Framing / clickjacking (baseline A7 + A39)

- **Vetor:** o jogo emoldurado num iframe de site malicioso.
- **Controles:**
  - `frame-ancestors` **não** vai para a `<meta>` CSP (só vale por header
    e o navegador emite mensagem no console — A39).
  - Compensação real: frame-buster em `src/main.tsx` (sai do iframe; falha
    silenciosa se a origem for cruzada — sem mensagem no console).
- **Verificação:** console silencioso (A39); `grep frame-ancestors
  index.html` retorna vazio.

### 4.4 Cadeia de suprimentos (dependências e Actions)

- **Vetor:** dependência vulnerável ou maliciosa (MAL-*), Action
  comprometida, tag movida.
- **Controles:**
  - `npm audit --audit-level=high` bloqueante no CI; `npm ci` (lockfile)
    no CI, nunca `npm install` sem lockfile.
  - Checagem A36: lockfile sem as versões comprometidas conhecidas
    (ChainDrop/Shai-Hulud: `flat-cache@6.1.24`, `file-entry-cache@11.1.6/
    11.1.7`, `keyv@6.0.0`, `cacheable-request@13.0.20`, entre outras).
  - Dependabot alerts + security updates (A4); SAST Semgrep + CodeQL
    `security-extended` com SARIF (A3/A19); Trivy fs (A2).
  - Actions fixadas por SHA (A17) + `.github/workflows/actions.lock`
    verificado no CI (A34); zizmor nos workflows; `permissions:` mínimas
    (A23); sem `pull_request_target`; `persist-credentials: false`.
- **Verificação:** CI verde; `grep` no lockfile pelas versões
  comprometidas; `docs/TESTE-ADVERSARIO.md` §26.

### 4.5 Segredos no código

- **Vetor:** token ou chave commitado.
- **Controles:** o projeto **não tem segredo nenhum** (nenhuma chave de API,
  nenhum token). Gitleaks bloqueante no CI com `fetch-depth: 0`; secret
  scanning + push protection habilitados no repositório.
- **Verificação:** job `gitleaks` verde; `GET /repos/.../rede-labirinto`
  → `security_and_analysis`.

### 4.6 XSS via conteúdo do jogo

- **Vetor:** texto de nível ou de conceito renderizado como HTML.
- **Controles:** nenhum `dangerouslySetInnerHTML`, `innerHTML` ou `eval(`
  em `src/` — todo texto é renderizado pelo React (escape automático). Os
  textos dos níveis e conceitos são dados estáticos versionados, não
  entrada de usuário (o jogo não tem nenhum campo de texto livre).
- **Verificação:** `grep` por `dangerouslySetInnerHTML|innerHTML|eval(`
  em `src/` retorna vazio; Semgrep + CodeQL no CI.

## 5. Mapa OWASP Top 10:2025 (baseline A30)

| Categoria | Aplica? | Estado |
| --------- | ------- | ------ |
| A01 Broken Access Control | Não — sem login, sem multiusuário | N/A (§6) |
| A02 Security Misconfiguration | Sim — CSP, CI | CSP restrita; sem header próprio (Pages); frame-buster |
| A03 Software Supply Chain Failures | Sim — dependências e Actions | A2/A4/A16/A17/A34/A36 (ver §4.4) |
| A04 Cryptographic Failures | Não — sem dado em trânsito nem em repouso fora do aparelho | N/A (§6) |
| A05 Injection | Parcial — sem entrada livre de texto | Sem campo de texto; escape do React (§4.6) |
| A06 Insecure Design | Sim — o conteúdo é o produto | Níveis validados, rota ótima travada em teste (§4.2) |
| A07 Authentication Failures | Não — sem autenticação | N/A (§6) |
| A08 Software or Data Integrity Failures | Sim — build | SHA pins, actions.lock, SBOM (A25) |
| A09 Security Logging and Alerting Failures | Parcial — sem servidor | Uptime monitorado (A28); sem log de usuário (por desenho) |
| A10 Mishandling of Exceptional Conditions | Sim — dado inconsistente | Fail-closed: progresso corrompido descartado, rota inválida rejeitada com motivo, nunca crash |

**Fail-closed (A10):** erro em validação, em definição de nível ou no
armazenamento local resulta em negação/degradação — nunca em rota aceita com
dado inválido nem em crash.

## 6. Itens da baseline que NÃO se aplicam (seção 3)

- **Seção 2 (B1–B16, B18–B31):** não há back-end, banco remoto, conta,
  pagamento, upload, sessão nem webhook. Não há o que autenticar,
  autorizar por RLS, criptografar em repouso remoto ou limitar por rate
  limiting de servidor.
- **A7 (headers de servidor):** o GitHub Pages não permite cabeçalho
  customizado — compensado com CSP via `<meta>` + frame-buster (nenhuma
  dependência externa — nada a assinar com SRI).
- **A20 (timeout/limite de payload):** sem servidor; o jogo não recebe
  payload.
- **A24 (container):** sem Docker.
- **A27 (domínio):** o jogo não tem domínio próprio (usa `*.github.io`).
- **A29 (PWA/service worker):** o jogo **não tem service worker** — não há
  o que cachear além do shell servido pelo Pages, e nenhum dado de usuário
  em cache.
- **A31/A37 (Supabase/RLS):** sem Supabase.
- **A33 (descompactação):** o jogo não extrai arquivo.
- **A38 (acesso remoto):** item de estação de trabalho, não do repositório.

## 7. Riscos residuais aceitos

- **Acesso físico ao aparelho:** quem tem o aparelho desbloqueado lê ou
  apaga o progresso (localStorage). O jogo não promete proteger dado de
  quem tem o aparelho — e o dado é só progresso de jogo, não pessoal.
- **Trapaça local:** o jogador pode editar o próprio progresso no
  DevTools. Sem ranking e sem competição, o impacto é zero para os outros
  jogadores — e o jogo não afirma que o progresso é à prova de edição.
- **Conteúdo educativo simplificado:** firewall como "+15 ms", DNS como
  "−10 ms" e BGP como "escolha por política" são simplificações declaradas
  no README e no modo Aprender — o jogo ensina o conceito, não o protocolo
  completo.

## 8. Plano de resposta a incidente (baseline A26)

Ver [`docs/INCIDENT-RESPONSE.md`](docs/INCIDENT-RESPONSE.md): quem age
(Manoel Victor Duarte), contenção por cenário, prazos (crítico em até 24 h),
comunicação e registro (post-mortem no §10 deste documento).

## 9. Exceções registradas

**Nenhuma.** Registrar exceção não é cumprir (redefinição do Manoel,
2026-12-08): todo item obrigatório da baseline está aplicado; o que não se
aplica está no §6 com o motivo.

## 10. Histórico de auditoria

- **2026-12-10 — v1.0.0 (publicação):** build + testes verdes; baseline
  verificada item a item (seção 1 + seção 3); console totalmente silencioso
  por leitura real com Playwright headless (0 mensagens); teste adversário
  em `docs/TESTE-ADVERSARIO.md` sem vetor burlado.
- **2026-12-10 — achados do OSSF Scorecard (A18, P2 — melhoria, não
  bloqueiam o deploy):** 4 alertas abertos no code scanning, todos da
  ferramenta Scorecard (nenhum do Semgrep nem do CodeQL, que estão com 0
  findings):
  - `FuzzingID` — sem integração com OSS-Fuzz/ClusterFuzzLite: o jogo é
    um site estático e a superfície de entrada é coberta pelos testes
    adversariais (`tests/adversarial.test.ts`).
  - `CIIBestPracticesID` — sem selo CII Best Practices: repositório
    criado hoje; o selo é um passo futuro, não um controle de segurança.
  - `MaintainedID` — repositório criado em 10/12/2026: o check precisa
    de histórico de atividade, que ainda não existe.
  - `CodeReviewID` — sem revisão por PR: por desenho (baseline A15
    proíbe exigir PR; os pushes vão via API com CI bloqueante).
  O mesmo estado existe no repositório de referência dosimetria-lgpd
  (3 dos 4 alertas abertos lá), e a baseline A18 registra o motivo aqui
  em vez de bloquear o deploy.
- **2026-12-10 — baseline v2.7 (A32):** Node 24.22.3 → 24.24.0 (release de segurança de 09/dez/2026, 17 CVEs) — `engines`, CI (`setup-node`), pages.yml e README; CI re-verificado verde no novo HEAD.

## Canary token (A49)

- **Status: PLANTADA 11/12/2026.** URL: https://canarytokens.com/images/terms/tags/ia9ocy2h4bai5in5sseezjrbu/contact.php — alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial).
- **Como foi plantada:** token do tipo URL gerado em canarytokens.org em 11/12/2026, com o memo `rede-labirinto-readme`; URL colada no README (seção Segurança) e registrada aqui.
- **Gatilho de revisita:** se o alerta não chegar num teste de disparo, revisar o token no canarytokens.org.
- **NUNCA plantar canary do tipo credencial** (chave falsa): ela tripularia o A1 (Gitleaks) e enfraqueceria a detecção de segredos reais.

- **A46 (fuzzing):** N/A registrado na auditoria integral de 13/12/2026 — jogo local; entrada é interação do jogador no estado do jogo, sem parser de arquivo nem API externa. Se entrar parser de arquivo, descompactação ou API com dado externo, o fuzzing em CI vira obrigatório na mesma passada.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web.
Nível ASVS (A58): L1 aplicável (estático/sem login). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | N/A | superfície inexistente neste repo (auth/backend/dados) — nunca por improbabilidade |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |
