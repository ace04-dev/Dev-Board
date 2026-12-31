import { BOARD_NODES } from './data/board.js';
import {
  applyLearningPoint,
  calculateProblemXp,
  canUseLearningPoint,
  getLevelInfo,
  isNodeMastered,
  isNodeUnlocked,
} from './engine/xp.js';
import { loadState, openPrintableProblemBook, resetState, saveState } from './engine/storage.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const WORKER_TIMEOUT_MS = 2000;

const nodeMap = new Map(BOARD_NODES.map((n) => [n.id, n]));
const totalProblemCount = BOARD_NODES.reduce((sum, n) => sum + n.problems.length, 0);

let state = loadState();
let selectedNodeId = 'variables';
let selectedProblemId = BOARD_NODES[0].problems[0].id;
let hintVisible = false;
let lastResults = null;

// DOM references
const edgesEl = document.getElementById('board-edges');
const nodesEl = document.getElementById('board-nodes');
const totalLevelEl = document.getElementById('total-level');
const lpCountEl = document.getElementById('lp-count');
const solvedCountEl = document.getElementById('solved-count');
const summaryTitleEl = document.getElementById('summary-title');
const summaryMetaEl = document.getElementById('summary-meta');
const summaryXpFillEl = document.getElementById('summary-xp-fill');
const lpBoostBtn = document.getElementById('lp-boost-btn');
const challengeTabsEl = document.getElementById('challenge-tabs');
const challengeBodyEl = document.getElementById('challenge-body');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function runInWorker(code, fnName, tests) {
  return new Promise((resolve) => {
    const worker = new Worker('src/engine/runner.worker.js');
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({
        ok: false,
        error: `Execution timed out after ${WORKER_TIMEOUT_MS}ms (check for infinite loops).`,
        results: [],
      });
    }, WORKER_TIMEOUT_MS);

    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(e.data);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      resolve({
        ok: false,
        error: err.message || 'Worker execution error.',
        results: [],
      });
    };

    worker.postMessage({ code, fnName, tests });
  });
}

function renderTopStats() {
  const totalLevel = BOARD_NODES.reduce(
    (sum, node) => sum + getLevelInfo(state.nodeXp[node.id] ?? 0).level,
    0
  );
  const solvedCount = Object.keys(state.solvedProblems).length;

  totalLevelEl.textContent = String(totalLevel);
  lpCountEl.textContent = String(state.learningPoints);
  solvedCountEl.textContent = `${solvedCount} / ${totalProblemCount}`;
}

function renderBoard() {
  edgesEl.innerHTML = '';
  nodesEl.innerHTML = '';

  // Render connecting lines first
  for (const node of BOARD_NODES) {
    if (!node.requires) continue;
    const parent = nodeMap.get(node.requires);
    if (!parent) continue;

    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', parent.x);
    line.setAttribute('y1', parent.y);
    line.setAttribute('x2', node.x);
    line.setAttribute('y2', node.y);
    const unlocked = isNodeUnlocked(node, state, nodeMap);
    line.setAttribute('class', `board-edge ${unlocked ? 'unlocked' : ''}`);
    edgesEl.appendChild(line);
  }

  // Render nodes
  for (const node of BOARD_NODES) {
    const unlocked = isNodeUnlocked(node, state, nodeMap);
    const mastered = isNodeMastered(node.id, state);
    const { level } = getLevelInfo(state.nodeXp[node.id] ?? 0);

    const g = document.createElementNS(SVG_NS, 'g');
    const classes = [
      'board-node',
      unlocked ? 'unlocked' : 'locked',
      mastered ? 'mastered' : '',
      node.id === selectedNodeId ? 'selected' : '',
    ]
      .filter(Boolean)
      .join(' ');
    g.setAttribute('class', classes);

    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', node.x);
    circle.setAttribute('cy', node.y);
    circle.setAttribute('r', 36);
    circle.setAttribute('class', 'node-ring');

    const title = document.createElementNS(SVG_NS, 'text');
    title.setAttribute('x', node.x);
    title.setAttribute('y', node.y - 3);
    title.setAttribute('class', 'node-title');
    title.textContent = node.shortLabel;

    const lvl = document.createElementNS(SVG_NS, 'text');
    lvl.setAttribute('x', node.x);
    lvl.setAttribute('y', node.y + 14);
    lvl.setAttribute('class', 'node-level');
    lvl.textContent = unlocked ? `Lv ${level}` : `Req Lv ${node.unlockLevel}`;

    g.append(circle, title, lvl);
    g.addEventListener('click', () => {
      if (!unlocked) {
        const parent = nodeMap.get(node.requires);
        showToast(`Reach Level ${node.unlockLevel} in ${parent?.title} to unlock.`);
        return;
      }
      selectedNodeId = node.id;
      selectedProblemId = node.problems[0]?.id ?? null;
      hintVisible = false;
      lastResults = null;
      renderAll();
    });

    nodesEl.appendChild(g);
  }
}

function renderSummaryBar() {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;

  const xp = state.nodeXp[node.id] ?? 0;
  const info = getLevelInfo(xp);
  summaryTitleEl.textContent = `${node.title} — Level ${info.level}`;
  summaryMetaEl.textContent = `${info.intoLevel} / ${info.span} XP to Lv ${info.level + 1} (${info.progressPct}%)`;
  summaryXpFillEl.style.width = `${info.progressPct}%`;
  lpBoostBtn.disabled = !canUseLearningPoint(node.id, state);
}

function renderChallengePanel() {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;

  challengeTabsEl.innerHTML = '';
  for (const prob of node.problems) {
    const btn = document.createElement('button');
    const isSolved = Boolean(state.solvedProblems[prob.id]);
    btn.className = `tab-btn ${prob.id === selectedProblemId ? 'active' : ''} ${
      isSolved ? 'solved' : ''
    }`;
    btn.textContent = prob.title;
    btn.addEventListener('click', () => {
      selectedProblemId = prob.id;
      hintVisible = false;
      lastResults = null;
      renderChallengePanel();
    });
    challengeTabsEl.appendChild(btn);
  }

  const problem = node.problems.find((p) => p.id === selectedProblemId) ?? node.problems[0];
  if (!problem) return;

  const isSolved = Boolean(state.solvedProblems[problem.id]);
  const potentialXp = calculateProblemXp({
    tier: problem.tier,
    isFirstClear: !isSolved,
    usedHint: hintVisible,
  });

  challengeBodyEl.innerHTML = `
    <div class="problem-header">
      <h2>${problem.title}</h2>
      <span class="badge">Tier ${problem.tier} · +${potentialXp} XP${isSolved ? ' (Review)' : ''}</span>
    </div>
    <p class="problem-desc">${problem.description}</p>
    <div class="problem-examples">${problem.examples.join('<br/>')}</div>
    <div class="editor-wrap">
      <textarea id="code-editor" class="code-editor" spellcheck="false">${problem.starterCode}</textarea>
      <div class="editor-actions">
        <button id="hint-btn" class="btn btn-ghost">${hintVisible ? 'Hide Hint' : 'Show Hint (-15% XP)'}</button>
        <button id="run-btn" class="btn btn-primary">Run &amp; Submit</button>
      </div>
    </div>
    ${hintVisible ? `<div class="hint-box"><strong>Hint:</strong> ${problem.hint}</div>` : ''}
    <div id="test-results" class="test-results"></div>
  `;

  const editor = document.getElementById('code-editor');
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 2;
    }
  });

  document.getElementById('hint-btn').addEventListener('click', () => {
    hintVisible = !hintVisible;
    renderChallengePanel();
  });

  document.getElementById('run-btn').addEventListener('click', async () => {
    const runBtn = document.getElementById('run-btn');
    runBtn.disabled = true;
    runBtn.textContent = 'Running...';

    const outcome = await runInWorker(editor.value, problem.fnName, problem.tests);
    lastResults = outcome;
    renderTestResults(outcome);

    if (outcome.ok) {
      const firstClear = !state.solvedProblems[problem.id];
      const gainedXp = calculateProblemXp({
        tier: problem.tier,
        isFirstClear: firstClear,
        usedHint: hintVisible,
      });

      const prevLevel = getLevelInfo(state.nodeXp[node.id] ?? 0).level;
      const nextXp = (state.nodeXp[node.id] ?? 0) + gainedXp;
      const newLevel = getLevelInfo(nextXp).level;

      const today = new Date().toISOString().slice(0, 10);
      const earnedDailyLp = state.lastLpDate !== today ? 1 : 0;

      state = {
        ...state,
        nodeXp: { ...state.nodeXp, [node.id]: nextXp },
        solvedProblems: { ...state.solvedProblems, [problem.id]: true },
        learningPoints: state.learningPoints + earnedDailyLp,
        lastLpDate: earnedDailyLp ? today : state.lastLpDate,
      };
      saveState(state);

      renderTopStats();
      renderBoard();
      renderSummaryBar();

      const lpMsg = earnedDailyLp ? ' +1 Daily LP!' : '';
      const lvlMsg = newLevel > prevLevel ? ` Level Up -> Lv ${newLevel}!` : '';
      showToast(`Passed! +${gainedXp} XP to ${node.shortLabel}.${lvlMsg}${lpMsg}`);
    }

    runBtn.disabled = false;
    runBtn.textContent = 'Run & Submit';
  });

  if (lastResults) {
    renderTestResults(lastResults);
  }
}

function renderTestResults(outcome) {
  const container = document.getElementById('test-results');
  if (!container) return;

  if (outcome.error) {
    container.innerHTML = `<div class="test-case fail">Error: ${outcome.error}</div>`;
    return;
  }

  container.innerHTML = outcome.results
    .map(
      (r, idx) => `
      <div class="test-case ${r.passed ? 'pass' : 'fail'}">
        ${r.passed ? 'PASS' : 'FAIL'} · Test #${idx + 1} (${r.elapsedMs}ms) —
        args: ${JSON.stringify(r.args)} | expected: ${JSON.stringify(r.expected)} | got: ${JSON.stringify(r.actual)}
      </div>
    `
    )
    .join('');
}

function renderAll() {
  renderTopStats();
  renderBoard();
  renderSummaryBar();
  renderChallengePanel();
}

// Global actions
lpBoostBtn.addEventListener('click', () => {
  const node = nodeMap.get(selectedNodeId);
  if (!node || !canUseLearningPoint(node.id, state)) return;
  state = applyLearningPoint(node.id, state);
  saveState(state);
  const newLevel = getLevelInfo(state.nodeXp[node.id] ?? 0).level;
  showToast(`Used 1 Learning Point! ${node.shortLabel} reached Level ${newLevel}.`);
  renderAll();
});

document.getElementById('pdf-book-btn').addEventListener('click', () => {
  const ok = openPrintableProblemBook(BOARD_NODES);
  if (!ok) showToast('Allow popups to open the printable PDF Problem Book.');
});

document.getElementById('reset-btn').addEventListener('click', () => {
  state = resetState();
  selectedNodeId = 'variables';
  selectedProblemId = BOARD_NODES[0].problems[0].id;
  hintVisible = false;
  lastResults = null;
  showToast('Progress reset.');
  renderAll();
});

renderAll();
