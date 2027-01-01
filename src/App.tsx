import { useEffect, useMemo, useState } from 'react';
import Board from './components/Board';
import { CONCEPTS, conceptById } from './lib/concepts';
import {
  DNS_BONUS_MS,
  FIREWALL_COST_MS,
  LEVELS,
  evaluateRoute,
  hintRoute,
  nodeById,
  scoreRoute,
  shortestSafeRoute,
  type LevelDef,
  type RouteEvaluation,
  type Score,
} from './lib/engine';
import {
  completedCount,
  loadProgress,
  recordCompletion,
  saveProgress,
  type Progress,
} from './lib/storage';

type Tab = 'jogar' | 'niveis' | 'aprender' | 'como';

const TABS: { id: Tab; label: string }[] = [
  { id: 'jogar', label: 'Jogar' },
  { id: 'niveis', label: 'Níveis' },
  { id: 'aprender', label: 'Aprender' },
  { id: 'como', label: 'Como jogar' },
];

/** Custo parcial da rota em construção (sem exigir destino nem orçamento). */
function partialCost(level: LevelDef, route: string[]): { ms: number; firewall: number; dns: number } {
  let link = 0;
  let firewall = 0;
  let dns = 0;
  for (let i = 1; i < route.length; i++) {
    const prev = nodeById(level, route[i - 1]);
    const cur = nodeById(level, route[i]);
    if (!prev || !cur) break;
    // A latência do enlace entre dois nós consecutivos.
    const edge = level.edges.find(
      (e) =>
        (e.a === prev.id && e.b === cur.id) || (e.a === cur.id && e.b === prev.id),
    );
    if (!edge) break;
    link += edge.latency;
    if (cur.kind === 'firewall') firewall += FIREWALL_COST_MS;
    if (cur.kind === 'dns' && dns === 0) dns = DNS_BONUS_MS;
  }
  return { ms: Math.max(0, link + firewall - dns), firewall, dns };
}

function starsText(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}

export default function App() {
  const [tab, setTab] = useState<Tab>('jogar');
  useEffect(() => {
    const label = TABS.find((item) => item.id === tab)?.label ?? 'Jogar';
    document.title = `${label} | Rede Labirinto: aprenda redes jogando`;
  }, [tab]);
  const [levelId, setLevelId] = useState(1);
  const [route, setRoute] = useState<string[]>(['origem']);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<string[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ evaluation: RouteEvaluation; score: Score } | null>(null);
  const [progress, setProgress] = useState<Progress>(() => loadProgress());

  const level = useMemo(() => LEVELS.find((l) => l.id === levelId) ?? LEVELS[0], [levelId]);
  const cost = useMemo(() => partialCost(level, route), [level, route]);
  const optimal = useMemo(() => shortestSafeRoute(level), [level]);
  const concept = conceptById(level.conceptId);

  function startLevel(id: number): void {
    setLevelId(id);
    setRoute(['origem']);
    setHintsUsed(0);
    setHint(null);
    setMessage(null);
    setResult(null);
    setTab('jogar');
  }

  function handleNodeClick(id: string): void {
    if (result) return;
    setMessage(null);
    const node = nodeById(level, id);
    if (!node) return;
    if (node.kind === 'comprometido') {
      setMessage(
        `O nó "${node.label}" está comprometido, um atacante controla ele. Passar por aqui entrega o pacote. Desvie.`,
      );
      return;
    }
    const last = route[route.length - 1];
    if (id === last) return;
    // Clicar no penúltimo nó desfaz um salto.
    if (route.length > 1 && id === route[route.length - 2]) {
      setRoute(route.slice(0, -1));
      setHint(null);
      return;
    }
    if (id === 'origem') {
      setRoute(['origem']);
      setHint(null);
      return;
    }
    if (route.includes(id)) {
      setMessage('Esse nó já está na rota, rota com loop não vale. Clique no nó anterior para desfazer.');
      return;
    }
    const edge = level.edges.find(
      (e) => (e.a === last && e.b === id) || (e.a === id && e.b === last),
    );
    if (!edge) {
      setMessage('Não há enlace direto entre o último nó da rota e esse nó. Siga pelas linhas do mapa.');
      return;
    }
    setRoute([...route, id]);
    setHint(null);
  }

  function handleSubmit(): void {
    const evaluation = evaluateRoute(level, route);
    if (!evaluation.valid) {
      setMessage(evaluation.reason);
      return;
    }
    const score = scoreRoute(level, evaluation, hintsUsed);
    setResult({ evaluation, score });
    const next = recordCompletion(progress, level.id, score.stars, score.points);
    setProgress(next);
    saveProgress(next);
  }

  function handleHint(): void {
    const best = hintRoute(level);
    if (!best) {
      setMessage('Não há rota segura neste nível, isso é um defeito do nível, não seu. Avise no GitHub.');
      return;
    }
    setHint(best);
    setHintsUsed((n) => n + 1);
    setMessage('Dica: a rota ótima apareceu tracejada em âmbar. Cada dica custa 150 pontos e uma estrela.');
  }

  const nextLevel = LEVELS.find((l) => l.id === level.id + 1) ?? null;

  return (
    <div className="min-h-screen bg-ink font-display text-text">
      <header className="circuit-dots border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6">
          <div>
            <p className="font-mono text-xs tracking-[0.3em] text-mint uppercase">Puzzle de redes · pt-BR</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">
              Rede <span className="text-mint">Labirinto</span>
            </h1>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Conecte a origem ao destino desviando de nós comprometidos, e aprenda como a
              internet realmente roteia seus pacotes.
            </p>
          </div>
          <div className="flex gap-3 text-center">
            <div className="rounded-xl border border-line bg-panel px-4 py-2">
              <p className="font-mono text-xl font-bold text-mint">{progress.totalPoints}</p>
              <p className="text-xs text-muted">pontos</p>
            </div>
            <div className="rounded-xl border border-line bg-panel px-4 py-2">
              <p className="font-mono text-xl font-bold text-cyan">
                {completedCount(progress)}/{LEVELS.length}
              </p>
              <p className="text-xs text-muted">níveis concluídos</p>
            </div>
          </div>
        </div>
        <nav role="tablist" className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pb-4" aria-label="Seções do jogo">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                tab === t.id
                  ? 'border-mint bg-mint text-ink'
                  : 'border-line bg-panel text-text hover:border-mint'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'jogar' && (
          <section aria-label={`Nível ${level.id}: ${level.name}`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-xs tracking-widest text-cyan uppercase">
                  Nível {level.id} de {LEVELS.length}
                </p>
                <h2 className="text-2xl font-bold">{level.name}</h2>
                <p className="mt-1 max-w-2xl text-sm text-muted">{level.intro}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startLevel(level.id)}
                  className="rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold hover:border-mint"
                >
                  Reiniciar nível
                </button>
                <button
                  type="button"
                  onClick={() => setTab('niveis')}
                  className="rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold hover:border-mint"
                >
                  Todos os níveis
                </button>
              </div>
            </div>

            {/* HUD */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Situação da rota">
              <div className="rounded-xl border border-line bg-panel px-4 py-3">
                <p className="text-xs text-muted">Latência da rota</p>
                <p className="font-mono text-xl font-bold">
                  {cost.ms} <span className="text-sm text-muted">/ {level.budgetMs} ms</span>
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel px-4 py-3">
                <p className="text-xs text-muted">Saltos</p>
                <p className="font-mono text-xl font-bold">
                  {route.length - 1}
                  {level.maxHops !== undefined && (
                    <span className="text-sm text-muted"> / TTL {level.maxHops}</span>
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel px-4 py-3">
                <p className="text-xs text-muted">Rota ótima (referência)</p>
                <p className="font-mono text-xl font-bold text-mint">
                  {optimal ? `${optimal.totalMs} ms` : '-'}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel px-4 py-3">
                <p className="text-xs text-muted">Dicas usadas</p>
                <p className="font-mono text-xl font-bold text-amber">{hintsUsed}</p>
              </div>
            </div>

            <div className="mt-4">
              <Board
                level={level}
                route={route}
                hint={hint}
                completed={result !== null}
                onNodeClick={handleNodeClick}
              />
            </div>

            {message && (
              <p role="alert" className="rise-in mt-4 rounded-xl border border-amber bg-panel-2 px-4 py-3 text-sm text-amber">
                {message}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={route.length < 2 || result !== null}
                className="rounded-full bg-mint px-6 py-3 font-bold text-ink disabled:opacity-40"
              >
                Enviar rota
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoute(route.slice(0, -1));
                  setHint(null);
                  setMessage(null);
                }}
                disabled={route.length <= 1 || result !== null}
                className="rounded-full border border-line bg-panel px-5 py-3 font-semibold hover:border-mint disabled:opacity-40"
              >
                Desfazer salto
              </button>
              <button
                type="button"
                onClick={handleHint}
                disabled={result !== null}
                className="rounded-full border border-amber bg-panel px-5 py-3 font-semibold text-amber hover:border-amber disabled:opacity-40"
              >
                Dica (−150 pts)
              </button>
            </div>

            <p className="mt-3 text-xs text-muted" aria-label="Rota atual">
              Rota atual:{' '}
              <span className="font-mono">
                {route.map((id) => nodeById(level, id)?.label ?? id).join(' → ')}
              </span>
            </p>

            {result && concept && (
              <div className="rise-in mt-6 rounded-2xl border border-mint bg-panel p-6" role="status">
                <p className="font-mono text-xs tracking-widest text-mint uppercase">Pacote entregue</p>
                <p className="mt-2 text-4xl text-amber" aria-label={`${result.score.stars} de 3 estrelas`}>
                  {starsText(result.score.stars)}
                </p>
                <p className="mt-2 text-lg font-bold">
                  {result.score.points} pontos · {result.evaluation.totalMs} ms em{' '}
                  {result.evaluation.hops} saltos
                </p>
                <p className="mt-1 text-sm text-muted">{result.score.verdict}</p>
                <p className="mt-1 text-xs text-muted">
                  Enlaces: {result.evaluation.linkMs} ms
                  {result.evaluation.firewallMs > 0 && ` · firewall: +${result.evaluation.firewallMs} ms`}
                  {result.evaluation.dnsBonusMs > 0 && ` · cache DNS: −${result.evaluation.dnsBonusMs} ms`}
                </p>
                <div className="mt-4 rounded-xl border border-line bg-panel-2 p-4">
                  <p className="font-mono text-xs tracking-widest text-cyan uppercase">
                    Você aprendeu: {concept.title}
                  </p>
                  <p className="mt-2 text-sm">{concept.explanation}</p>
                  <button
                    type="button"
                    onClick={() => setTab('aprender')}
                    className="mt-3 text-sm font-semibold text-mint underline"
                  >
                    Ler mais sobre {concept.title} no modo Aprender
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {nextLevel && (
                    <button
                      type="button"
                      onClick={() => startLevel(nextLevel.id)}
                      className="rounded-full bg-mint px-6 py-3 font-bold text-ink"
                    >
                      Próximo nível: {nextLevel.name}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startLevel(level.id)}
                    className="rounded-full border border-line bg-panel px-5 py-3 font-semibold hover:border-mint"
                  >
                    Jogar de novo para 3 estrelas
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {tab === 'niveis' && (
          <section aria-label="Todos os níveis">
            <h2 className="text-2xl font-bold">Todos os níveis</h2>
            <p className="mt-1 text-sm text-muted">
              12 redes para rotear, do primeiro pacote à rede inteira. Todos abertos desde o
              começo, volte a qualquer um para buscar as 3 estrelas.
            </p>
            {completedCount(progress) === 0 && (
              <p role="status" className="mt-3 rounded-xl border border-dashed border-mint px-4 py-3 text-sm text-text">
                Nenhum nível concluído ainda, comece pelo Primeiro pacote e o progresso aparece aqui.
              </p>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {LEVELS.map((l) => {
                const done = progress.completed[String(l.id)];
                const best = shortestSafeRoute(l);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => startLevel(l.id)}
                    className="rounded-2xl border border-line bg-panel p-5 text-left hover:border-mint"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-xs tracking-widest text-cyan uppercase">
                        Nível {l.id}
                      </p>
                      <span className="text-amber" aria-label={done ? `${done.stars} de 3 estrelas` : 'ainda não concluído'}>
                        {done ? starsText(done.stars) : '☆☆☆'}
                      </span>
                    </div>
                    <p className="mt-2 text-lg font-bold">{l.name}</p>
                    <p className="mt-1 text-sm text-muted">{l.intro}</p>
                    <p className="mt-3 font-mono text-xs text-muted">
                      orçamento {l.budgetMs} ms · par {l.parHops} saltos
                      {l.maxHops !== undefined && ` · TTL ${l.maxHops}`}
                      {best && ` · ótima ${best.totalMs} ms`}
                    </p>
                    {done && <p className="mt-1 font-mono text-xs text-mint">melhor: {done.points} pontos</p>}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'aprender' && (
          <section aria-label="Modo Aprender">
            <h2 className="text-2xl font-bold">Aprender redes jogando</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Cada conceito abaixo aparece como mecânica dentro do jogo. Leia antes ou depois de
              jogar, o jogo ensina o mesmo conteúdo na prática, nível a nível.
            </p>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {CONCEPTS.map((c) => (
                <details key={c.id} className="rounded-2xl border border-line bg-panel p-5">
                  <summary className="cursor-pointer text-lg font-bold">
                    {c.title} <span className="block text-sm font-normal text-muted">{c.short}</span>
                  </summary>
                  <p className="mt-3 text-sm">{c.explanation}</p>
                  <p className="mt-3 text-sm">
                    <strong className="text-mint">No jogo: </strong>
                    {c.inGame}
                  </p>
                  <p className="mt-2 text-sm">
                    <strong className="text-cyan">Na vida real: </strong>
                    {c.realLife}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {tab === 'como' && (
          <section aria-label="Como jogar">
            <h2 className="text-2xl font-bold">Como jogar</h2>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <div className="rounded-2xl border border-line bg-panel p-5">
                <h3 className="text-lg font-bold text-mint">O objetivo</h3>
                <p className="mt-2 text-sm text-muted">
                  Monte uma rota clicando nos nós, da origem (verde) até o destino (azul),
                  gastando no máximo o orçamento de latência do nível. Depois clique em{' '}
                  <strong className="text-text">Enviar rota</strong>.
                </p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
                  <li>Só dá para clicar num nó ligado por uma linha ao último nó da rota.</li>
                  <li>Clicar no nó anterior desfaz um salto; clicar na origem recomeça a rota.</li>
                  <li>A rota não pode passar duas vezes pelo mesmo nó nem por nó comprometido.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-line bg-panel p-5">
                <h3 className="text-lg font-bold text-mint">Legenda dos nós</h3>
                <ul className="mt-2 space-y-2 text-sm">
                  <li><span className="font-mono font-bold text-mint">O</span>, origem: onde o pacote nasce.</li>
                  <li><span className="font-mono font-bold text-cyan">D</span>, destino: onde o pacote precisa chegar.</li>
                  <li><span className="font-mono font-bold">R</span>, roteador: decide o próximo salto.</li>
                  <li><span className="font-mono font-bold">S</span>, switch: liga os nós da rede local.</li>
                  <li><span className="font-mono font-bold text-amber">DNS</span>, resolve o nome e dá 10 ms de economia (cache).</li>
                  <li><span className="font-mono font-bold text-amber">FW</span>, firewall: inspeciona e soma 15 ms.</li>
                  <li><span className="font-mono font-bold text-danger">X</span>, nó comprometido: proibido, sempre.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-line bg-panel p-5">
                <h3 className="text-lg font-bold text-mint">Pontuação</h3>
                <p className="mt-2 text-sm text-muted">
                  3 estrelas para a rota ótima (a mais rápida e segura) sem dica; 2 estrelas até
                  50% acima da ótima; 1 estrela para qualquer rota válida. Cada dica custa 150
                  pontos e uma estrela. O progresso fica só no seu aparelho, nada é enviado a
                  servidor nenhum.
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-panel p-5">
                <h3 className="text-lg font-bold text-mint">TTL</h3>
                <p className="mt-2 text-sm text-muted">
                  Alguns níveis mostram um TTL: é o número máximo de saltos do pacote. Passe
                  dele e o pacote é descartado antes de chegar, igual ao TTL real, que impede
                  pacotes perdidos de circularem para sempre.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted">
          <p>
            Rede Labirinto, jogo educativo gratuito, em pt-BR, 100% local: sem conta, sem
            coleta de dados, sem envio a servidor. O progresso fica no seu navegador.
          </p>
          <p className="mt-1">
            Código aberto (MIT) em github.com/ManoelVictorD/rede-labirinto · As latências do
            jogo são valores de jogo para ensinar os conceitos, não são medições de rede real.
          </p>
        </div>
      </footer>
    </div>
  );
}
