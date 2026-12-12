/**
 * Motor do Rede Labirinto — lógica pura de roteamento, sem React e sem DOM.
 *
 * Modelo (conceitos reais, simplificados com honestidade — ver
 * docs/architecture.md §3):
 * - A rede é um grafo: nós ligados por enlaces, cada enlace com uma latência
 *   em milissegundos (ms). O custo de uma rota é a soma das latências dos
 *   enlaces percorridos.
 * - Nó `firewall` inspeciona o pacote: soma FIREWALL_COST_MS à rota.
 * - Nó `dns` com cache: a primeira visita a um DNS resolve o nome de uma
 *   vez e devolve DNS_BONUS_MS de economia (o cache evita uma nova consulta).
 * - Nó `comprometido` NUNCA pode entrar numa rota válida: é o nó que um
 *   atacante controla — passar por ele é entregar o pacote.
 * - `maxHops` modela o TTL: pacote com TTL baixo morre antes de chegar.
 *
 * Tudo aqui é determinístico e testável: nenhuma data, nenhum aleatório,
 * nenhum acesso a rede ou a armazenamento.
 */

export type NodeKind =
  | 'origem'
  | 'destino'
  | 'roteador'
  | 'switch'
  | 'dns'
  | 'firewall'
  | 'comprometido'
  | 'servidor';

export interface NetNode {
  id: string;
  /** Posição no tabuleiro (viewBox 1000x620). */
  x: number;
  y: number;
  kind: NodeKind;
  label: string;
}

export interface NetEdge {
  a: string;
  b: string;
  /** Latência do enlace em ms. Inteiro positivo. */
  latency: number;
}

export interface LevelDef {
  id: number;
  name: string;
  /** Texto curto que apresenta o desafio. */
  intro: string;
  /** Conceito ensinado ao concluir o nível (id em concepts.ts). */
  conceptId: string;
  nodes: NetNode[];
  edges: NetEdge[];
  /** Orçamento de latência em ms: a rota tem que custar no máximo isto. */
  budgetMs: number;
  /** Saltos da rota de referência (a mais barata que é segura). */
  parHops: number;
  /** TTL do nível: número máximo de saltos permitido (quando definido). */
  maxHops?: number;
}

export const FIREWALL_COST_MS = 15;
export const DNS_BONUS_MS = 10;
/** Rota não pode ter mais saltos que isto, mesmo sem maxHops no nível. */
export const MAX_ROUTE_HOPS = 20;

export const KIND_LABELS: Record<NodeKind, string> = {
  origem: 'Origem',
  destino: 'Destino',
  roteador: 'Roteador',
  switch: 'Switch',
  dns: 'Servidor DNS',
  firewall: 'Firewall',
  comprometido: 'Nó comprometido',
  servidor: 'Servidor',
};

/** Custo de um enlace (a,b) ou null quando os nós não são vizinhos. */
export function edgeLatency(level: LevelDef, a: string, b: string): number | null {
  for (const e of level.edges) {
    if ((e.a === a && e.b === b) || (e.a === b && e.b === a)) return e.latency;
  }
  return null;
}

export function nodeById(level: LevelDef, id: string): NetNode | undefined {
  return level.nodes.find((n) => n.id === id);
}

export function originNode(level: LevelDef): NetNode | undefined {
  return level.nodes.find((n) => n.kind === 'origem');
}

export function destinationNode(level: LevelDef): NetNode | undefined {
  return level.nodes.find((n) => n.kind === 'destino');
}

export interface RouteEvaluation {
  valid: boolean;
  /** Por que a rota é inválida (null quando válida). */
  reason: string | null;
  /** Latência total em ms (só faz sentido quando válida). */
  totalMs: number;
  /** Número de saltos (enlaces percorridos). */
  hops: number;
  /** Latência somada só dos enlaces. */
  linkMs: number;
  /** Custo somado dos firewalls atravessados. */
  firewallMs: number;
  /** Economia do cache DNS (0 quando a rota não passa por DNS). */
  dnsBonusMs: number;
}

/**
 * Avalia uma rota (lista ordenada de ids de nós). Nunca lança exceção para
 * entrada malformada: devolve `valid: false` com o motivo (A9/A10).
 */
export function evaluateRoute(level: LevelDef, route: string[]): RouteEvaluation {
  const fail = (reason: string, partial?: Partial<RouteEvaluation>): RouteEvaluation => ({
    valid: false,
    reason,
    totalMs: 0,
    hops: 0,
    linkMs: 0,
    firewallMs: 0,
    dnsBonusMs: 0,
    ...partial,
  });
  if (!Array.isArray(route) || route.length < 2) {
    return fail('A rota precisa ter pelo menos a origem e o destino.');
  }
  if (route.length - 1 > MAX_ROUTE_HOPS) {
    return fail(`A rota passa de ${MAX_ROUTE_HOPS} saltos — o pacote morre por TTL.`);
  }
  const origin = originNode(level);
  const destination = destinationNode(level);
  if (!origin || !destination) return fail('O nível não tem origem ou destino definidos.');
  if (route[0] !== origin.id) return fail('A rota tem que começar na origem.');
  if (route[route.length - 1] !== destination.id) {
    return fail('A rota tem que terminar no destino.');
  }
  const seen = new Set<string>();
  let linkMs = 0;
  let firewallMs = 0;
  let dnsBonusMs = 0;
  for (let i = 0; i < route.length; i++) {
    const id = route[i];
    if (typeof id !== 'string' || id.length === 0) return fail('A rota tem um nó inválido.');
    if (seen.has(id)) return fail(`O nó "${id}" aparece duas vezes — rota com loop não vale.`);
    seen.add(id);
    const node = nodeById(level, id);
    if (!node) return fail(`O nó "${id}" não existe neste nível.`);
    if (node.kind === 'comprometido') {
      return fail(`O nó "${node.label}" está comprometido — passar por ele entrega o pacote.`);
    }
    if (node.kind === 'firewall') firewallMs += FIREWALL_COST_MS;
    if (node.kind === 'dns' && dnsBonusMs === 0) dnsBonusMs = DNS_BONUS_MS;
    if (i > 0) {
      const lat = edgeLatency(level, route[i - 1], id);
      if (lat === null) {
        return fail(`Não há enlace entre "${route[i - 1]}" e "${id}".`);
      }
      linkMs += lat;
    }
  }
  const hops = route.length - 1;
  if (level.maxHops !== undefined && hops > level.maxHops) {
    return fail(`A rota tem ${hops} saltos e o TTL deste nível só permite ${level.maxHops}.`, {
      hops,
      linkMs,
      firewallMs,
      dnsBonusMs,
    });
  }
  const totalMs = Math.max(1, linkMs + firewallMs - dnsBonusMs);
  if (totalMs > level.budgetMs) {
    return fail(
      `A rota custa ${totalMs} ms e o orçamento deste nível é ${level.budgetMs} ms.`,
      { hops, linkMs, firewallMs, dnsBonusMs, totalMs },
    );
  }
  return { valid: true, reason: null, totalMs, hops, linkMs, firewallMs, dnsBonusMs };
}

/**
 * Rota segura mais barata (em ms, com firewall e DNS contabilizados) entre
 * origem e destino, ou null quando não existe rota segura.
 *
 * Implementação: enumeração de todos os caminhos simples por busca em
 * profundidade. Os níveis têm no máximo 11 nós, então a enumeração é
 * instantânea — e é EXATA, ao contrário de Dijkstra: o bônus do DNS é um
 * peso negativo (economia de 10 ms), e Dijkstra não aceita peso negativo.
 */
export function shortestSafeRoute(level: LevelDef): { route: string[]; totalMs: number } | null {
  const origin = originNode(level);
  const destination = destinationNode(level);
  if (!origin || !destination) return null;
  const adjacency = new Map<string, string[]>();
  for (const n of level.nodes) adjacency.set(n.id, []);
  for (const e of level.edges) {
    adjacency.get(e.a)?.push(e.b);
    adjacency.get(e.b)?.push(e.a);
  }
  let best: { route: string[]; totalMs: number } | null = null;
  const visited = new Set<string>([origin.id]);
  const path: string[] = [origin.id];
  // Custo de um caminho JÁ percorrido (só enlaces + firewall − DNS): sem o
  // portão do orçamento e sem o TTL — a busca precisa enxergar a rota mais
  // barata mesmo quando ela estoura o orçamento, para que validateLevelDef
  // possa dizer "acima do orçamento" em vez de "não existe rota segura", e
  // para que scoreRoute compare com a ótima de verdade.
  const pathCost = (ids: string[]): number => {
    let link = 0;
    let firewall = 0;
    let dns = 0;
    for (let i = 1; i < ids.length; i++) {
      const lat = edgeLatency(level, ids[i - 1], ids[i]);
      if (lat === null) return Number.POSITIVE_INFINITY;
      link += lat;
      const node = nodeById(level, ids[i]);
      if (node?.kind === 'firewall') firewall += FIREWALL_COST_MS;
      if (node?.kind === 'dns' && dns === 0) dns = DNS_BONUS_MS;
    }
    return Math.max(1, link + firewall - dns);
  };
  const visit = (current: string): void => {
    if (current === destination.id) {
      const totalMs = pathCost(path);
      if (Number.isFinite(totalMs) && (best === null || totalMs < best.totalMs)) {
        best = { route: [...path], totalMs };
      }
      return;
    }
    if (path.length - 1 >= MAX_ROUTE_HOPS) return;
    for (const next of adjacency.get(current) ?? []) {
      if (visited.has(next)) continue;
      const node = nodeById(level, next);
      if (!node || node.kind === 'comprometido') continue;
      visited.add(next);
      path.push(next);
      visit(next);
      path.pop();
      visited.delete(next);
    }
  };
  visit(origin.id);
  return best;
}

export interface Score {
  points: number;
  stars: 1 | 2 | 3;
  /** Texto curto explicando a avaliação. */
  verdict: string;
}

/**
 * Pontuação de uma rota válida. 3 estrelas = rota ótima (mesma latência da
 * mais barata segura) sem dica; 2 = até 50% acima da ótima; 1 = o resto.
 * Dica usada tira uma estrela (nunca abaixo de 1).
 */
export function scoreRoute(
  level: LevelDef,
  evaluation: RouteEvaluation,
  hintsUsed: number,
): Score {
  const hints = Number.isFinite(hintsUsed) ? Math.max(0, Math.floor(hintsUsed)) : 0;
  if (!evaluation.valid || !Number.isFinite(evaluation.totalMs) || evaluation.totalMs <= 0) {
    return { points: 0, stars: 1, verdict: 'Rota inválida — sem pontuação.' };
  }
  const optimal = shortestSafeRoute(level);
  const optimalMs = optimal ? optimal.totalMs : evaluation.totalMs;
  let stars: 1 | 2 | 3 = 1;
  if (evaluation.totalMs <= optimalMs) stars = 3;
  else if (evaluation.totalMs <= Math.ceil(optimalMs * 1.5)) stars = 2;
  if (hints > 0 && stars > 1) stars = (stars - 1) as 1 | 2;
  const extraHops = Math.max(0, evaluation.hops - level.parHops);
  const points = Math.max(
    100,
    Math.round(1000 - evaluation.totalMs * 6 - extraHops * 40 - hints * 150),
  );
  const verdict =
    stars === 3
      ? 'Rota ótima — o pacote chegou pelo caminho mais rápido e seguro.'
      : stars === 2
        ? 'Rota boa — chegou dentro do orçamento, mas existe um caminho mais rápido.'
        : 'Rota válida — chegou, mas dá para rotear bem melhor. Tente de novo.';
  return { points, stars, verdict };
}

/**
 * Valida a DEFINIÇÃO de um nível (não a rota do jogador): ids únicos,
 * exatamente uma origem e um destino, enlaces entre nós existentes, latência
 * positiva, orçamento e par coerentes, e existência de rota segura dentro do
 * orçamento. Lança Error com o motivo quando a definição é inválida — é o
 * que os testes de nível usam para garantir que nenhum nível é impossível.
 */
export function validateLevelDef(level: LevelDef): void {
  const fail = (msg: string): never => {
    throw new Error(`Nível ${level.id} (${level.name}): ${msg}`);
  };
  if (!Number.isInteger(level.id) || level.id < 1) fail('id inválido.');
  if (!level.name || level.name.length > 60) fail('nome ausente ou longo demais.');
  if (!level.conceptId) fail('sem conceito associado.');
  if (level.nodes.length < 3) fail('precisa de ao menos 3 nós.');
  if (level.nodes.length > 14) fail('no máximo 14 nós (enumeração de rotas).');
  const ids = new Set<string>();
  let origins = 0;
  let destinations = 0;
  for (const n of level.nodes) {
    if (!n.id || ids.has(n.id)) fail(`id de nó duplicado ou ausente: "${n.id}".`);
    ids.add(n.id);
    if (n.x < 0 || n.x > 1000 || n.y < 0 || n.y > 620) fail(`nó "${n.id}" fora do tabuleiro.`);
    if (n.kind === 'origem') origins += 1;
    if (n.kind === 'destino') destinations += 1;
  }
  if (origins !== 1) fail(`tem ${origins} origens (precisa de exatamente 1).`);
  if (destinations !== 1) fail(`tem ${destinations} destinos (precisa de exatamente 1).`);
  if (level.edges.length < 2) fail('precisa de ao menos 2 enlaces.');
  const seenEdge = new Set<string>();
  for (const e of level.edges) {
    if (!ids.has(e.a) || !ids.has(e.b)) fail(`enlace para nó inexistente: ${e.a}–${e.b}.`);
    if (e.a === e.b) fail(`enlace de um nó para ele mesmo: ${e.a}.`);
    const key = [e.a, e.b].sort().join('|');
    if (seenEdge.has(key)) fail(`enlace duplicado: ${e.a}–${e.b}.`);
    seenEdge.add(key);
    if (!Number.isInteger(e.latency) || e.latency < 1 || e.latency > 200) {
      fail(`latência inválida no enlace ${e.a}–${e.b}: ${e.latency}.`);
    }
  }
  if (!Number.isInteger(level.budgetMs) || level.budgetMs < 1) fail('orçamento inválido.');
  if (!Number.isInteger(level.parHops) || level.parHops < 1) fail('par inválido.');
  if (level.maxHops !== undefined && (!Number.isInteger(level.maxHops) || level.maxHops < 1)) {
    fail('maxHops inválido.');
  }
  const optimal = shortestSafeRoute(level);
  if (optimal === null) {
    // throw direto (não via fail) para o TypeScript estreitar o tipo.
    throw new Error(
      `Nível ${level.id} (${level.name}): não existe rota segura da origem ao destino.`,
    );
  }
  if (optimal.totalMs > level.budgetMs) {
    fail(`a rota segura mais barata custa ${optimal.totalMs} ms, acima do orçamento ${level.budgetMs} ms.`);
  }
  if (optimal.route.length - 1 > level.parHops) {
    fail(`a rota ótima tem ${optimal.route.length - 1} saltos, acima do par ${level.parHops}.`);
  }
  if (level.maxHops !== undefined && optimal.route.length - 1 > level.maxHops) {
    fail(`a rota ótima tem ${optimal.route.length - 1} saltos, acima do TTL ${level.maxHops}.`);
  }
}

/** Dica: a rota segura mais barata (o jogador paga 150 pontos por usá-la). */
export function hintRoute(level: LevelDef): string[] | null {
  const best = shortestSafeRoute(level);
  return best ? best.route : null;
}

// ---------------------------------------------------------------------------
// Níveis (12). Coordenadas no tabuleiro 1000x620. Cada nível foi validado
// por validateLevelDef nos testes — nenhum nível impossível entra no jogo.
// ---------------------------------------------------------------------------

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: 'Primeiro pacote',
    intro: 'Envie o pacote da sua casa até o servidor. Clique nos nós para montar a rota.',
    conceptId: 'roteamento',
    budgetMs: 40,
    parHops: 2,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 360, y: 170, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 360, y: 450, kind: 'roteador', label: 'Roteador B' },
      { id: 'destino', x: 760, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 12 },
      { a: 'origem', b: 'b', latency: 25 },
      { a: 'a', b: 'destino', latency: 14 },
      { a: 'b', b: 'destino', latency: 9 },
    ],
  },
  {
    id: 2,
    name: 'Nó comprometido',
    intro: 'Um nó da rede foi invadido. O atalho por ele é tentador — e é uma armadilha.',
    conceptId: 'no-comprometido',
    budgetMs: 45,
    parHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 300, y: 150, kind: 'roteador', label: 'Roteador A' },
      { id: 'x', x: 300, y: 310, kind: 'comprometido', label: 'Nó invadido' },
      { id: 'b', x: 300, y: 470, kind: 'roteador', label: 'Roteador B' },
      { id: 'c', x: 560, y: 150, kind: 'roteador', label: 'Roteador C' },
      { id: 'destino', x: 790, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 10 },
      { a: 'origem', b: 'x', latency: 5 },
      { a: 'origem', b: 'b', latency: 18 },
      { a: 'a', b: 'c', latency: 12 },
      { a: 'x', b: 'c', latency: 4 },
      { a: 'b', b: 'destino', latency: 20 },
      { a: 'c', b: 'destino', latency: 12 },
      { a: 'a', b: 'destino', latency: 40 },
      { a: 'b', b: 'c', latency: 30 },
    ],
  },
  {
    id: 3,
    name: 'Passando pelo firewall',
    intro: 'O firewall inspeciona cada pacote: atravessar custa tempo, mas é o corredor seguro.',
    conceptId: 'firewall',
    budgetMs: 50,
    parHops: 2,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'fw', x: 330, y: 310, kind: 'firewall', label: 'Firewall' },
      { id: 'a', x: 330, y: 150, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 330, y: 470, kind: 'roteador', label: 'Roteador B' },
      { id: 'destino', x: 760, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'fw', latency: 8 },
      { a: 'origem', b: 'a', latency: 15 },
      { a: 'origem', b: 'b', latency: 15 },
      { a: 'fw', b: 'destino', latency: 20 },
      { a: 'a', b: 'destino', latency: 30 },
      { a: 'b', b: 'destino', latency: 30 },
    ],
  },
  {
    id: 4,
    name: 'O atalho do DNS',
    intro: 'O servidor DNS resolve o nome uma vez e guarda em cache. Quem passa por ele economiza.',
    conceptId: 'dns',
    budgetMs: 30,
    parHops: 2,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'dns', x: 320, y: 150, kind: 'dns', label: 'DNS' },
      { id: 'a', x: 320, y: 470, kind: 'roteador', label: 'Roteador A' },
      { id: 'destino', x: 760, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'dns', latency: 10 },
      { a: 'origem', b: 'a', latency: 12 },
      { a: 'dns', b: 'destino', latency: 15 },
      { a: 'a', b: 'destino', latency: 35 },
    ],
  },
  {
    id: 5,
    name: 'Latência manda',
    intro: 'O caminho com menos saltos nem sempre é o mais rápido. Some as latências antes de decidir.',
    conceptId: 'latencia',
    budgetMs: 25,
    parHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 280, y: 160, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 280, y: 460, kind: 'roteador', label: 'Roteador B' },
      { id: 'c', x: 520, y: 310, kind: 'switch', label: 'Switch C' },
      { id: 'destino', x: 760, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 6 },
      { a: 'origem', b: 'b', latency: 25 },
      { a: 'a', b: 'c', latency: 6 },
      { a: 'b', b: 'c', latency: 25 },
      { a: 'c', b: 'destino', latency: 6 },
      { a: 'a', b: 'destino', latency: 40 },
      { a: 'b', b: 'destino', latency: 40 },
    ],
  },
  {
    id: 6,
    name: 'O relógio do TTL',
    intro: 'Cada salto gasta 1 de TTL. Com TTL 3, o pacote morre no quarto salto — planeje curto.',
    conceptId: 'ttl',
    budgetMs: 30,
    parHops: 3,
    maxHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 260, y: 180, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 260, y: 440, kind: 'roteador', label: 'Roteador B' },
      { id: 'c', x: 480, y: 180, kind: 'roteador', label: 'Roteador C' },
      { id: 'e', x: 480, y: 440, kind: 'roteador', label: 'Roteador E' },
      { id: 'destino', x: 740, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 8 },
      { a: 'origem', b: 'b', latency: 10 },
      { a: 'a', b: 'c', latency: 8 },
      { a: 'b', b: 'e', latency: 10 },
      { a: 'c', b: 'destino', latency: 8 },
      { a: 'e', b: 'destino', latency: 25 },
      { a: 'a', b: 'e', latency: 20 },
      { a: 'b', b: 'c', latency: 20 },
    ],
  },
  {
    id: 7,
    name: 'Dois provedores',
    intro: 'O provedor Beta parece barato no primeiro salto — mas o resto do caminho é caro. O BGP escolhe por política, não por palpite.',
    conceptId: 'bgp',
    budgetMs: 40,
    parHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'alfa', x: 300, y: 160, kind: 'roteador', label: 'Provedor Alfa' },
      { id: 'beta', x: 300, y: 460, kind: 'roteador', label: 'Provedor Beta' },
      { id: 'ix', x: 560, y: 310, kind: 'switch', label: 'Ponto de troca' },
      { id: 'destino', x: 800, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'alfa', latency: 10 },
      { a: 'alfa', b: 'ix', latency: 12 },
      { a: 'origem', b: 'beta', latency: 6 },
      { a: 'beta', b: 'ix', latency: 30 },
      { a: 'ix', b: 'destino', latency: 10 },
    ],
  },
  {
    id: 8,
    name: 'Malha com redundância',
    intro: 'Na malha há vários caminhos — e o centro está comprometido. Redundância só vale se o desvio for seguro.',
    conceptId: 'redundancia',
    budgetMs: 35,
    parHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 300, y: 150, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 300, y: 310, kind: 'comprometido', label: 'Nó invadido' },
      { id: 'c', x: 300, y: 470, kind: 'roteador', label: 'Roteador C' },
      { id: 'd', x: 520, y: 150, kind: 'roteador', label: 'Roteador D' },
      { id: 'e', x: 520, y: 310, kind: 'switch', label: 'Switch E' },
      { id: 'f', x: 520, y: 470, kind: 'roteador', label: 'Roteador F' },
      { id: 'destino', x: 750, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 8 },
      { a: 'origem', b: 'b', latency: 4 },
      { a: 'origem', b: 'c', latency: 12 },
      { a: 'a', b: 'd', latency: 8 },
      { a: 'b', b: 'e', latency: 4 },
      { a: 'c', b: 'f', latency: 8 },
      { a: 'd', b: 'destino', latency: 10 },
      { a: 'e', b: 'destino', latency: 6 },
      { a: 'f', b: 'destino', latency: 10 },
      { a: 'a', b: 'e', latency: 12 },
      { a: 'c', b: 'e', latency: 12 },
      { a: 'd', b: 'e', latency: 8 },
      { a: 'f', b: 'e', latency: 8 },
    ],
  },
  {
    id: 9,
    name: 'Congestionamento',
    intro: 'O enlace do norte está congestionado: 40 ms parados no trânsito. O desvio pelo sul é mais longo em saltos — e mais rápido.',
    conceptId: 'congestionamento',
    budgetMs: 30,
    parHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 300, y: 180, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 300, y: 440, kind: 'roteador', label: 'Roteador B' },
      { id: 'c', x: 540, y: 180, kind: 'roteador', label: 'Roteador C' },
      { id: 'd', x: 540, y: 440, kind: 'roteador', label: 'Roteador D' },
      { id: 'destino', x: 800, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 5 },
      { a: 'a', b: 'c', latency: 40 },
      { a: 'c', b: 'destino', latency: 5 },
      { a: 'origem', b: 'b', latency: 8 },
      { a: 'b', b: 'd', latency: 8 },
      { a: 'd', b: 'destino', latency: 8 },
      { a: 'a', b: 'd', latency: 30 },
      { a: 'b', b: 'c', latency: 30 },
    ],
  },
  {
    id: 10,
    name: 'Corredor blindado',
    intro: 'O único caminho livre passa por dois firewalls. A inspeção custa tempo — mas o desvio está comprometido.',
    conceptId: 'firewall',
    budgetMs: 60,
    parHops: 3,
    nodes: [
      { id: 'origem', x: 90, y: 310, kind: 'origem', label: 'Você' },
      { id: 'f1', x: 280, y: 310, kind: 'firewall', label: 'Firewall 1' },
      { id: 'a', x: 280, y: 150, kind: 'comprometido', label: 'Nó invadido' },
      { id: 'f2', x: 520, y: 310, kind: 'firewall', label: 'Firewall 2' },
      { id: 'b', x: 520, y: 150, kind: 'roteador', label: 'Roteador B' },
      { id: 'destino', x: 780, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'f1', latency: 6 },
      { a: 'f1', b: 'f2', latency: 10 },
      { a: 'f2', b: 'destino', latency: 6 },
      { a: 'origem', b: 'a', latency: 5 },
      { a: 'a', b: 'b', latency: 5 },
      { a: 'b', b: 'destino', latency: 12 },
      { a: 'f1', b: 'b', latency: 20 },
    ],
  },
  {
    id: 11,
    name: 'O labirinto',
    intro: 'Dez nós, um invadido no meio, dois caminhos quase empatados. Some tudo antes de clicar.',
    conceptId: 'roteamento',
    budgetMs: 45,
    parHops: 5,
    nodes: [
      { id: 'origem', x: 80, y: 310, kind: 'origem', label: 'Você' },
      { id: 'a', x: 240, y: 140, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 240, y: 480, kind: 'roteador', label: 'Roteador B' },
      { id: 'c', x: 420, y: 140, kind: 'roteador', label: 'Roteador C' },
      { id: 'x', x: 420, y: 310, kind: 'comprometido', label: 'Nó invadido' },
      { id: 'e', x: 420, y: 480, kind: 'roteador', label: 'Roteador E' },
      { id: 'f', x: 600, y: 140, kind: 'roteador', label: 'Roteador F' },
      { id: 'g', x: 600, y: 480, kind: 'roteador', label: 'Roteador G' },
      { id: 'h', x: 600, y: 310, kind: 'switch', label: 'Switch H' },
      { id: 'destino', x: 830, y: 310, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 7 },
      { a: 'origem', b: 'b', latency: 9 },
      { a: 'a', b: 'c', latency: 7 },
      { a: 'b', b: 'e', latency: 7 },
      { a: 'c', b: 'f', latency: 7 },
      { a: 'e', b: 'g', latency: 7 },
      { a: 'f', b: 'h', latency: 9 },
      { a: 'g', b: 'h', latency: 9 },
      { a: 'c', b: 'x', latency: 3 },
      { a: 'x', b: 'h', latency: 3 },
      { a: 'f', b: 'destino', latency: 25 },
      { a: 'h', b: 'destino', latency: 8 },
      { a: 'a', b: 'x', latency: 20 },
      { a: 'e', b: 'x', latency: 20 },
    ],
  },
  {
    id: 12,
    name: 'A rede inteira',
    intro: 'DNS, firewall e um nó invadido na mesma rede. Use tudo o que aprendeu: o ótimo passa pelo DNS.',
    conceptId: 'dns',
    budgetMs: 50,
    parHops: 5,
    nodes: [
      { id: 'origem', x: 70, y: 300, kind: 'origem', label: 'Você' },
      { id: 'a', x: 230, y: 140, kind: 'roteador', label: 'Roteador A' },
      { id: 'b', x: 230, y: 460, kind: 'roteador', label: 'Roteador B' },
      { id: 'dns', x: 390, y: 140, kind: 'dns', label: 'DNS' },
      { id: 'fw', x: 390, y: 300, kind: 'firewall', label: 'Firewall' },
      { id: 'c', x: 390, y: 470, kind: 'roteador', label: 'Roteador C' },
      { id: 'd2', x: 560, y: 140, kind: 'roteador', label: 'Roteador D' },
      { id: 'e', x: 560, y: 300, kind: 'comprometido', label: 'Nó invadido' },
      { id: 'g', x: 560, y: 470, kind: 'roteador', label: 'Roteador G' },
      { id: 'h', x: 730, y: 300, kind: 'switch', label: 'Switch H' },
      { id: 'destino', x: 890, y: 300, kind: 'destino', label: 'Servidor' },
    ],
    edges: [
      { a: 'origem', b: 'a', latency: 8 },
      { a: 'origem', b: 'b', latency: 8 },
      { a: 'a', b: 'dns', latency: 8 },
      { a: 'b', b: 'c', latency: 8 },
      { a: 'dns', b: 'd2', latency: 8 },
      { a: 'fw', b: 'e', latency: 8 },
      { a: 'c', b: 'g', latency: 8 },
      { a: 'd2', b: 'h', latency: 12 },
      { a: 'e', b: 'h', latency: 8 },
      { a: 'g', b: 'h', latency: 12 },
      { a: 'h', b: 'destino', latency: 8 },
      { a: 'a', b: 'fw', latency: 10 },
      { a: 'b', b: 'fw', latency: 10 },
      { a: 'dns', b: 'fw', latency: 6 },
      { a: 'c', b: 'fw', latency: 6 },
      { a: 'd2', b: 'e', latency: 10 },
      { a: 'g', b: 'e', latency: 10 },
      { a: 'fw', b: 'h', latency: 10 },
    ],
  },
];
