import { BOARD_NODES } from './data/board.js';
import {
  applyLearningPoint,
  calculateProblemXp,
  calculateTotalMastery,
  canUseLearningPoint,
  getLevelInfo,
  isNodeMastered,
  isNodeUnlocked,
} from './engine/xp.js';
import {
  exportStateFile,
  loadState,
  openPrintableProblemBook,
  resetState,
  saveState,
} from './engine/storage.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const WORKER_TIMEOUT_MS = 2000;

const nodeMap = new Map(BOARD_NODES.map((n) => [n.id, n]));
const totalProblemCount = BOARD_NODES.reduce((sum, n) => sum + n.problems.length, 0);

let state = loadState();
let selectedNodeId = state.profile.startingNodeId || 'core_web';
let selectedProblemId = null;
let refresherOpen = false;
let lastResults = null;
const draftCodeByProblem = new Map();

// Smooth pan & zoom camera state
let cam = { x: 0, y: 0, scale: 1 };
let dragging = false;
let dragStart = { x: 0, y: 0 };

// DOM elements
const viewportEl = document.getElementById('board-viewport');
const cameraEl = document.getElementById('board-camera');
const petalsEl = document.getElementById('board-petals');
const ringsEl = document.getElementById('board-rings');
const edgesEl = document.getElementById('board-edges');
const nodesEl = document.getElementById('board-nodes');

const headerIgnEl = document.getElementById('header-ign');
const totalMasteryEl = document.getElementById('total-mastery');
const lpCountEl = document.getElementById('lp-count');
const solvedCountEl = document.getElementById('solved-count');

const summaryTitleEl = document.getElementById('summary-title');
const summaryMetaEl = document.getElementById('summary-meta');
const summaryXpFillEl = document.getElementById('summary-xp-fill');
const lpBoostBtn = document.getElementById('lp-boost-btn');
const toggleDrawerBtn = document.getElementById('toggle-drawer-btn');

const drawerEl = document.getElementById('runner-drawer');
const drawerNodeTitleEl = document.getElementById('drawer-node-title');
const drawerNodeSubEl = document.getElementById('drawer-node-sub');
const challengeTabsEl = document.getElementById('challenge-tabs');
const challengeBodyEl = document.getElementById('challenge-body');

const onboardingModal = document.getElementById('onboarding-modal');
const onboardingForm = document.getElementById('onboarding-form');
const ignInput = document.getElementById('ign-input');
const startPathSelect = document.getElementById('start-path-select');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function applyCamera() {
  cameraEl.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`;
}

function focusOnNode(nodeId) {
  const n = nodeMap.get(nodeId);
  if (!n) return;
  cam = { x: -n.x * 0.6, y: -n.y * 0.6, scale: 1.05 };
  applyCamera();
}

function renderBackgroundDecor() {
  ringsEl.innerHTML = '';
  for (const r of [175, 340, 510]) {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', 0);
    c.setAttribute('cy', 0);
    c.setAttribute('r', r);
    c.setAttribute('class', 'guide-ring');
    ringsEl.appendChild(c);
  }

  // Subtle cherry blossom petals in the background
  petalsEl.innerHTML = '';
  const petalCoords = [
    [-460, -340, 18], [-260, -440, 12], [380, -390, 15], [520, -180, 10],
    [470, 310, 16], [180, 460, 12], [-390, 360, 14], [-540, 90, 11],
  ];
  for (const [px, py, rot] of petalCoords) {
    const p = document.createElementNS(SVG_NS, 'ellipse');
    p.setAttribute('cx', px);
    p.setAttribute('cy', py);
    p.setAttribute('rx', 7);
    p.setAttribute('ry', 3.5);
    p.setAttribute('transform', `rotate(${rot} ${px} ${py})`);
    p.setAttribute('class', 'petal');
    petalsEl.appendChild(p);
  }
}

function renderTopStats() {
  const ign = state.profile.ign || 'Unbound';
  headerIgnEl.textContent = `· ${ign}`;
  totalMasteryEl.textContent = String(calculateTotalMastery(BOARD_NODES, state));
  lpCountEl.textContent = String(state.learningPoints);
  solvedCountEl.textContent = `${Object.keys(state.solvedProblems).length} / ${totalProblemCount}`;
}

function renderBoard() {
  edgesEl.innerHTML = '';
  nodesEl.innerHTML = '';

  for (const node of BOARD_NODES) {
    if (!node.requires) continue;
    const parent = nodeMap.get(node.requires);
    if (!parent) continue;

    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', parent.x);
    line.setAttribute('y1', parent.y);
    line.setAttribute('x2', node.x);
    line.setAttribute('y2', node.y);
    line.setAttribute('class', `board-edge ${isNodeUnlocked(node, state, nodeMap) ? 'unlocked' : ''}`);
    edgesEl.appendChild(line);
  }

  for (const node of BOARD_NODES) {
    const isCenter = node.kind === 'center';
    const unlocked = isNodeUnlocked(node, state, nodeMap);
    const mastered = !isCenter && isNodeMastered(node.id, state);
    const { level } = getLevelInfo(state.nodeXp[node.id] ?? 0);

    const g = document.createElementNS(SVG_NS, 'g');
    const classes = [
      'board-node',
      isCenter ? 'center-node' : unlocked ? 'unlocked' : 'locked',
      mastered ? 'mastered' : '',
      node.id === selectedNodeId ? 'selected' : '',
    ]
      .filter(Boolean)
      .join(' ');
    g.setAttribute('class', classes);

    const radius = isCenter ? 54 : node.kind === 'class' ? 38 : node.kind === 'group' ? 33 : 29;
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', node.x);
    circle.setAttribute('cy', node.y);
    circle.setAttribute('r', radius);
    circle.setAttribute('class', 'node-ring');

    const title = document.createElementNS(SVG_NS, 'text');
    title.setAttribute('x', node.x);
    title.setAttribute('y', node.y - 3);
    title.setAttribute('class', 'node-title');
    title.textContent = isCenter ? state.profile.ign || 'Dev IGN' : node.shortLabel;

    const sub = document.createElementNS(SVG_NS, 'text');
    sub.setAttribute('x', node.x);
    sub.setAttribute('y', node.y + 14);
    sub.setAttribute('class', 'node-sub');
    sub.textContent = isCenter
      ? `Mastery ${calculateTotalMastery(BOARD_NODES, state)}`
      : unlocked
      ? `Lv ${level}`
      : `Req Lv ${node.unlockLevel}`;

    g.append(circle, title, sub);
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!unlocked) {
        const parent = nodeMap.get(node.requires);
        showToast(`Reach Level ${node.unlockLevel} in ${parent?.title} to unlock.`);
        return;
      }
      selectedNodeId = node.id;
      selectedProblemId = node.problems[0]?.id ?? null;
      refresherOpen = false;
      lastResults = null;
      renderAll();
      if (node.problems.length > 0) {
        drawerEl.classList.remove('closed');
      }
    });

    nodesEl.appendChild(g);
  }
}

function renderSummaryBar() {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;

  if (node.kind === 'center') {
    summaryTitleEl.textContent = `${state.profile.ign || 'Dev'} — Center Identity`;
    summaryMetaEl.textContent = `Total Level of Mastery: ${calculateTotalMastery(BOARD_NODES, state)}`;
    summaryXpFillEl.style.width = '100%';
    lpBoostBtn.disabled = true;
    toggleDrawerBtn.disabled = true;
    return;
  }

  const info = getLevelInfo(state.nodeXp[node.id] ?? 0);
  summaryTitleEl.textContent = `${node.title} — Level ${info.level}`;
  summaryMetaEl.textContent = `${info.intoLevel} / ${info.span} XP (${info.progressPct}%) · ${node.problems.length} challenge(s)`;
  summaryXpFillEl.style.width = `${info.progressPct}%`;
  lpBoostBtn.disabled = !canUseLearningPoint(node.id, state);
  toggleDrawerBtn.disabled = node.problems.length === 0;
}

function runInWorker(code, fnName, tests) {
  return new Promise((resolve) => {
    const worker = new Worker('src/engine/runner.worker.js');
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ ok: false, error: `Timed out after ${WORKER_TIMEOUT_MS}ms.`, results: [] });
    }, WORKER_TIMEOUT_MS);

    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(e.data);
    };
    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      resolve({ ok: false, error: err.message || 'Execution error.', results: [] });
    };
    worker.postMessage({ code, fnName, tests });
  });
}

function renderDrawer() {
  const node = nodeMap.get(selectedNodeId);
  if (!node || node.problems.length === 0) {
    drawerEl.classList.add('closed');
    return;
  }

  drawerNodeTitleEl.textContent = node.title;
  drawerNodeSubEl.textContent = node.parentMastery
    ? `Feeds XP to itself + ${nodeMap.get(node.parentMastery)?.shortLabel}`
    : node.description;

  challengeTabsEl.innerHTML = '';
  for (const prob of node.problems) {
    const btn = document.createElement('button');
    const solved = Boolean(state.solvedProblems[prob.id]);
    btn.className = `tab-btn ${prob.id === selectedProblemId ? 'active' : ''} ${solved ? 'solved' : ''}`;
    btn.textContent = prob.title;
    btn.addEventListener('click', () => {
      selectedProblemId = prob.id;
      refresherOpen = false;
      lastResults = null;
      renderDrawer();
    });
    challengeTabsEl.appendChild(btn);
  }

  const problem = node.problems.find((p) => p.id === selectedProblemId) ?? node.problems[0];
  if (!problem) return;

  const isSolved = Boolean(state.solvedProblems[problem.id]);
  const xpReward = calculateProblemXp({ tier: problem.tier, isFirstClear: !isSolved });
  const editorValue = draftCodeByProblem.get(problem.id) ?? problem.starterCode;

  challengeBodyEl.innerHTML = `
    <div class="problem-header">
      <h3>${problem.title}</h3>
      <span class="badge">Tier ${problem.tier} · +${xpReward} XP</span>
    </div>
    <p class="problem-desc">${problem.description}</p>
    <div class="problem-examples">${problem.examples.join('<br/>')}</div>
    <button id="refresher-btn" class="btn btn-ghost">${refresherOpen ? 'Hide Syntax Refresher' : 'Syntax Refresher (Free)'}</button>
    ${refresherOpen && problem.refresher ? `<div class="refresher-box"><strong>Refresher:</strong> ${problem.refresher}</div>` : ''}
    <textarea id="code-editor" class="code-editor" spellcheck="false">${editorValue}</textarea>
    <div class="editor-actions">
      <span class="muted-small">Runs safely in browser</span>
      <button id="run-btn" class="btn btn-primary">Run &amp; Submit</button>
    </div>
    <div id="test-results" class="test-results"></div>
  `;

  document.getElementById('code-editor').addEventListener('input', (e) => {
    draftCodeByProblem.set(problem.id, e.target.value);
  });

  document.getElementById('refresher-btn').addEventListener('click', () => {
    refresherOpen = !refresherOpen;
    renderDrawer();
  });

  document.getElementById('run-btn').addEventListener('click', async () => {
    const editor = document.getElementById('code-editor');
    const runBtn = document.getElementById('run-btn');
    runBtn.disabled = true;
    runBtn.textContent = 'Running...';

    const outcome = await runInWorker(editor.value, problem.fnName, problem.tests);
    lastResults = outcome;
    renderTestResults(outcome);

    if (outcome.ok) {
      const gainedXp = calculateProblemXp({ tier: problem.tier, isFirstClear: !isSolved });
      const nextNodeXp = {
        ...state.nodeXp,
        [node.id]: (state.nodeXp[node.id] ?? 0) + gainedXp,
      };
      // Albion dual-XP feed: also feed parent Mastery node!
      if (node.parentMastery) {
        nextNodeXp[node.parentMastery] = (nextNodeXp[node.parentMastery] ?? 0) + gainedXp;
      }

      const today = new Date().toISOString().slice(0, 10);
      const earnedDailyLp = state.lastLpDate !== today ? 1 : 0;

      state = {
        ...state,
        nodeXp: nextNodeXp,
        solvedProblems: { ...state.solvedProblems, [problem.id]: true },
        learningPoints: state.learningPoints + earnedDailyLp,
        lastLpDate: earnedDailyLp ? today : state.lastLpDate,
      };
      saveState(state);
      renderAll();
      showToast(`Passed! +${gainedXp} XP${node.parentMastery ? ' (Dual-fed Mastery!)' : ''}`);
    }

    runBtn.disabled = false;
    runBtn.textContent = 'Run & Submit';
  });

  if (lastResults) renderTestResults(lastResults);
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
      (r, idx) =>
        `<div class="test-case ${r.passed ? 'pass' : 'fail'}">${r.passed ? 'PASS' : 'FAIL'} #${idx + 1} (${r.elapsedMs}ms) — expected: ${JSON.stringify(r.expected)} | got: ${JSON.stringify(r.actual)}</div>`
    )
    .join('');
}

function renderAll() {
  renderTopStats();
  renderBoard();
  renderSummaryBar();
  renderDrawer();
}

// Smooth Pan & Zoom Events
viewportEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.board-node')) return;
  dragging = true;
  viewportEl.classList.add('dragging');
  dragStart = { x: e.clientX - cam.x, y: e.clientY - cam.y };
});

window.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  cam.x = e.clientX - dragStart.x;
  cam.y = e.clientY - dragStart.y;
  applyCamera();
});

window.addEventListener('pointerup', () => {
  dragging = false;
  viewportEl.classList.remove('dragging');
});

viewportEl.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    cam.scale = Math.min(2.2, Math.max(0.55, +(cam.scale * factor).toFixed(2)));
    applyCamera();
  },
  { passive: false }
);

document.getElementById('zoom-in-btn').addEventListener('click', () => {
  cam.scale = Math.min(2.2, +(cam.scale * 1.15).toFixed(2));
  applyCamera();
});
document.getElementById('zoom-out-btn').addEventListener('click', () => {
  cam.scale = Math.max(0.55, +(cam.scale * 0.85).toFixed(2));
  applyCamera();
});
document.getElementById('center-btn').addEventListener('click', () => {
  cam = { x: 0, y: 0, scale: 1 };
  applyCamera();
});

// Topbar & Drawer Controls
toggleDrawerBtn.addEventListener('click', () => drawerEl.classList.toggle('closed'));
document.getElementById('close-drawer-btn').addEventListener('click', () => drawerEl.classList.add('closed'));

lpBoostBtn.addEventListener('click', () => {
  const node = nodeMap.get(selectedNodeId);
  if (!node || !canUseLearningPoint(node.id, state)) return;
  state = applyLearningPoint(node.id, state);
  saveState(state);
  showToast(`Used 1 LP! ${node.shortLabel} leveled up.`);
  renderAll();
});

document.getElementById('export-btn').addEventListener('click', () => exportStateFile(state));
document.getElementById('import-input').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    state = { ...state, ...imported };
    saveState(state);
    renderAll();
    showToast('Save imported!');
  } catch {
    showToast('Invalid save file.');
  }
});

document.getElementById('pdf-book-btn').addEventListener('click', () => openPrintableProblemBook(BOARD_NODES));
document.getElementById('reset-btn').addEventListener('click', () => {
  state = resetState();
  onboardingModal.classList.remove('hidden');
  renderAll();
});

onboardingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const ign = ignInput.value.trim();
  if (!ign) return;
  const startId = startPathSelect.value;
  state = {
    ...state,
    profile: { ign, startingNodeId: startId },
  };
  saveState(state);
  selectedNodeId = startId;
  selectedProblemId = nodeMap.get(startId)?.problems[0]?.id ?? null;
  onboardingModal.classList.add('hidden');
  focusOnNode(startId);
  renderAll();
});

// Init
renderBackgroundDecor();
if (!state.profile.ign) {
  onboardingModal.classList.remove('hidden');
} else {
  focusOnNode(selectedNodeId);
}
renderAll();
