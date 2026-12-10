# Arquitetura — Rede Labirinto

> Jogo web 100% local. Nenhum servidor, nenhuma conta, nenhuma rede, nenhum
> service worker. O diagrama é curto porque o sistema é curto — a
> complexidade vive no motor de roteamento e nos níveis validados, não na
> infra.

## Visão geral

```
┌─────────────────────────────────────────────────────────────┐
│  Navegador do jogador (GitHub Pages, HTTPS)                │
│                                                             │
│  index.html ── CSP restrita via <meta> (sem frame-ancestors)│
│  src/main.tsx ── frame-buster + monta o React               │
│  src/App.tsx ── abas: Jogar · Níveis · Aprender · Como jogar│
│  src/components/Board.tsx ── tabuleiro SVG (nós + enlaces) │
│                                                             │
│  ┌──────────────────┐   ┌──────────────────────────────┐   │
│  │ UI (React)       │   │ engine.ts (motor puro)       │   │
│  │  ├─ rota (cliques)│──▶│  evaluateRoute               │   │
│  │  ├─ HUD          │   │  shortestSafeRoute (ótima)   │   │
│  │  └─ cartão final │   │  scoreRoute · LEVELS (12)    │   │
│  └──────────────────┘   └──────────────┬───────────────┘   │
│                                        │                   │
│  ┌──────────────────┐   ┌──────────────▼───────────────┐   │
│  │ Aprender         │   │ concepts.ts (9 conceitos)    │   │
│  │  (9 conceitos)   │   │  explicação · no jogo · real  │   │
│  └──────────────────┘   └──────────────────────────────┘   │
│                                                             │
│  localStorage ── progresso (estrelas + pontos, validado)   │
└─────────────────────────────────────────────────────────────┘
```

## Decisões

### 1. Motor puro, testável sem React

`engine.ts` é TypeScript puro: nível + rota → avaliação, sem efeito
colateral, sem DOM, sem rede. Isso permite travar o comportamento em teste:
a rota ótima de cada nível tem o valor exato registrado
(`tests/engine.test.ts`), e todo nível passa por `validateLevelDef`
(`tests/levels.test.ts`) — nenhum nível impossível entra no jogo.

### 2. Nível é dado, não código

Cada nível é um `LevelDef`: nós (posição, tipo, rótulo), enlaces (latência
em ms), orçamento, par e TTL. O motor só lê a definição. Criar um nível novo
é adicionar um objeto ao array `LEVELS` — e os testes de validação cobrem
ele automaticamente (inclusive a prova de que existe rota segura dentro do
orçamento).

### 3. A rota ótima NÃO é Dijkstra — é enumeração exata

O bônus do DNS (−10 ms) é um peso **negativo**, e Dijkstra não aceita peso
negativo: com Dijkstra, o resultado poderia divergir da regra oficial do
jogador. Por isso `shortestSafeRoute` enumera todos os caminhos simples por
busca em profundidade e reavalia cada um com `evaluateRoute` — a mesma
função que julga a rota do jogador. Os níveis têm no máximo 11 nós, então a
enumeração é instantânea e o resultado é exato por construção. A decisão
está documentada no comentário da função.

### 4. Firewall e DNS são simplificações declaradas

- Firewall: +15 ms fixos por travessia (na vida real, a inspeção varia por
  regra, hardware e carga).
- DNS: −10 ms fixos na primeira visita (na vida real, o cache evita uma
  consulta cuja latência varia).
- Latências dos enlaces: valores de jogo, não medições.

As três simplificações estão declaradas no README, no rodapé do jogo e no
THREAT-MODEL §7 — o jogo ensina o conceito, não o protocolo completo.

### 5. Progresso local com validação na leitura

O progresso vive no `localStorage` e é validado ao ler (`src/lib/storage.ts`):
versão, tipos, faixas e formato de chave. Dado corrompido, editado à mão ou
de versão antiga é descartado e o jogo volta zerado, sem quebrar (A10).
Escrita em `try/catch`: sem armazenamento, o jogo continua sem salvar.
`recordCompletion` nunca regride o melhor resultado.

### 6. Sem service worker, por decisão

O jogo não tem PWA nem service worker (A29 N/A, ver THREAT-MODEL §6): o
shell é servido pelo Pages a cada visita e nenhum dado de usuário entraria
em cache de qualquer forma. Menos superfície, menos risco.

### 7. Validação da dor (6 perguntas, seção 8 de conhecimento-engenharia)

1. **Quem sente?** Estudantes e iniciantes de redes, professores, concurseiros de TI.
2. **Qual é a dor?** Roteamento é abstrato: não dá para *ver* o pacote viajando.
3. **O que usam hoje?** Livros, slides e simuladores pesados em inglês (Packet Tracer exige instalação e conta).
4. **Quanto vale resolver?** Aprendizado gratuito, em pt-BR, no navegador, sem instalar nada, em 5 minutos por nível.
5. **Por que agora?** Redes seguem base de concursos e do bootcamp de Cybersecurity; o formato "aprenda jogando" já provou funcionar nos jogos do programa (brecha-72h, phishing-sim, deepfake-detetive).
6. **Por que nós?** Puzzle jogável + modo de aprendizado com conceitos reais, 100% local e grátis — nenhum concorrente gratuito em pt-BR junta as duas coisas.

## Testes

| Suíte | O que cobre |
| ----- | ----------- |
| `tests/engine.test.ts` | Avaliação de rota (válida/inválida, firewall, DNS, TTL, orçamento), rota ótima exata dos 12 níveis, pontuação e estrelas |
| `tests/levels.test.ts` | Validação de todos os níveis, conceitos ensinados, unicidade de nomes |
| `tests/adversarial.test.ts` | Entrada hostil no motor e nas definições de nível (A21) |
| `tests/storage.test.ts` | Progresso local, dado corrompido, falha de escrita |
| `tests/App.test.tsx` | Renderização, completar o nível 1, nó comprometido, abas, dica |

## Segurança

Ver [`THREAT-MODEL.md`](../THREAT-MODEL.md) (modelo de ameaça completo),
[`docs/TESTE-ADVERSARIO.md`](TESTE-ADVERSARIO.md) e
[`docs/INCIDENT-RESPONSE.md`](INCIDENT-RESPONSE.md).
