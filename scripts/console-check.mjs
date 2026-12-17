/**
 * console-check.mjs — verificação A39 (console totalmente silencioso).
 *
 * Abre o site construído no Chromium headless com o Playwright
 * (playwright-core, devDependency — sem baixar navegador: o binário vem de
 * CHROMIUM_EXECUTABLE ou do chromium_headless_shell já instalado em
 * ~/.cache/ms-playwright; no CI usa o Chrome pré-instalado no runner).
 *
 * Captura TODAS as mensagens do console (log, info, warning, error),
 * exceções não tratadas (pageerror) e requisições falhadas durante o
 * carregamento + a interação básica (navegar pelas 4 abas do app e concluir
 * o nível 1), e sai com código diferente de zero se houver qualquer
 * mensagem — imprimindo a lista completa.
 *
 * Uso:
 *   CHROMIUM_EXECUTABLE=/caminho/do/chrome node scripts/console-check.mjs <url> [timeoutMs]
 */
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2];
const timeoutMs = Number(process.argv[3] || 30000);

if (!url) {
  console.error('Uso: node scripts/console-check.mjs <url> [timeoutMs]');
  process.exit(2);
}

const TABS = ['Jogar', 'Níveis', 'Aprender', 'Como jogar'];

function findChromium() {
  const candidates = [];
  if (process.env.CHROMIUM_EXECUTABLE) candidates.push(process.env.CHROMIUM_EXECUTABLE);
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  // chromium_headless_shell instalado no ambiente (Playwright).
  const cache = join(homedir(), '.cache', 'ms-playwright');
  try {
    for (const entry of readdirSync(cache)) {
      if (entry.startsWith('chromium_headless_shell-')) {
        candidates.push(join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
      }
    }
  } catch {
    // sem cache — tenta os binários do sistema
  }
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    candidates.push(p);
  }
  return candidates.find((p) => p && existsSync(p)) ?? null;
}

const executablePath = findChromium();
if (!executablePath) {
  console.error(
    'FALHOU: nenhum binário Chromium/Chrome encontrado.\n' +
      'Defina CHROMIUM_EXECUTABLE com o caminho do binário (ex.: o chromium_headless_shell em ~/.cache/ms-playwright).',
  );
  process.exit(2);
}

const findings = [];
const seen = new Set();
function addFinding(source, type, text) {
  const key = `${source}|${type}|${text}`;
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({ source, type, text });
}

let browser;
try {
  browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    addFinding('console', msg.type(), msg.text());
  });
  page.on('pageerror', (error) => {
    addFinding('exception', 'error', String(error));
  });
  page.on('requestfailed', (request) => {
    addFinding('request', 'error', `Failed to load resource: ${request.url()} (${request.failure()?.errorText ?? 'sem detalhe'})`);
  });

  await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
  await page.waitForTimeout(3000);

  // O app montou? Sem isso o check poderia passar com a página em branco.
  const rootLength = await page.evaluate(() => document.getElementById('root')?.innerHTML.length ?? 0);
  if (!rootLength) {
    console.error('FALHOU: o app não montou (div#root vazia) — o check não vale.');
    process.exitCode = 2;
  } else {
    // Interação básica: navegar pelas 4 abas do app.
    for (const label of TABS) {
      const tab = page.getByRole('tab', { name: label, exact: true });
      await tab.click({ timeout: timeoutMs });
      await page.waitForTimeout(800);
    }
    // Voltar a Jogar e completar o nível 1 (caminho principal): origem ->
    // Roteador A -> Servidor -> Enviar rota.
    await page.getByRole('tab', { name: 'Jogar', exact: true }).click();
    await page.getByRole('button', { name: /Roteador A — nó/ }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: /Servidor — nó/ }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: /Enviar rota/ }).click();
    await page.waitForTimeout(1200);
    const entregue = await page.getByText('Pacote entregue').count();
    if (entregue === 0) {
      console.error('FALHOU: completar o nível 1 não mostrou o cartão de conclusão — o check não vale.');
      process.exitCode = 2;
    }
  }
} catch (error) {
  console.error(`FALHOU: ${error.message}`);
  process.exitCode = process.exitCode ?? 1;
} finally {
  await browser?.close();
}

if (process.exitCode) process.exit(process.exitCode);

if (findings.length > 0) {
  console.error(`FALHOU: ${findings.length} mensagem(ns) no console (A39 exige zero):`);
  for (const f of findings) {
    console.error(`- [${f.source}/${f.type}] ${f.text}`);
  }
  process.exit(1);
}

console.log('OK: console totalmente silencioso — 0 mensagens (app montado, 4 abas navegadas, nível 1 concluído).');
