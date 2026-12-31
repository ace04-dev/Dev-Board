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
const DRAG_THRESHOLD_PX = 6;

const nodeMap = new Map(BOARD_NODES.map((n) => [n.id, n]));
const totalTaskCount = BOARD_NODES.reduce(
  (sum, n) => sum + n.problems.length + n.quizzes.length,
  0
);

let state = loadState();
let selectedNodeId = state.profile.startingNodeId || 'web_dev';
let drawerMode = 'lecture'; // 'lecture' | 'quiz' | 'code'
let selectedQuizId = null;
let selectedProblemId = null;
let selectedQuizOption = null;
let lastQuizFeedback = null; // { quizId, ok, message }
let refresherOpen = false;
let lastResults = null;
const draftCodeByProblem = new Map();

// Smooth pan & zoom camera state
let cam = { x: 0, y: 0, scale: 1 };
let pointerDown = false;
let hasDragged = false;
let pointerStart = { x: 0, y: 0 };
let camStart = { x: 0, y: 0 };

// DOM elements
const viewportEl = document.getElementById('board-viewport');
const svgEl = document.getElementById('board-svg');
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
const modeTabsEl = document.getElementById('mode-tabs');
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

function clientToSvg(clientX, clientY) {
  const pt = svgEl.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svgEl.getScreenCTM();
  return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
}

function applyCamera() {
  cameraEl.setAttribute('transform', `translate(${cam.x} ${cam.y}) scale(${cam.scale})`);
}

function zoomAt(clientX, clientY, factor) {
  const pt = clientToSvg(clientX, clientY);
  const prevScale = cam.scale;
  const nextScale = Math.min(2.8, Math.max(0.45, +(prevScale * factor).toFixed(3)));
  if (nextScale === prevScale) return;

  const ratio = nextScale / prevScale;
  cam.x = pt.x - (pt.x - cam.x) * ratio;
  cam.y = pt.y - (pt.y - cam.y) * ratio;
  cam.scale = nextScale;
  applyCamera();
}

function centerWholeBoard() {
  cam = { x: 0, y: 0, scale: 1 };
  applyCamera();
}

function renderBackgroundDecor() {
  ringsEl.innerHTML = '';
  for (const r of [300, 580, 860]) {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('cx', 0);
    c.setAttribute('cy', 0);
    c.setAttribute('r', r);
    c.setAttribute('class', 'guide-ring');
    ringsEl.appendChild(c);
  }

  // Techy radial ticks around the outer ring
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const r1 = deg % 45 === 0 ? 848 : 854;
    const r2 = 872;
    const tick = document.createElementNS(SVG_NS, 'line');
    tick.setAttribute('x1', Math.round(Math.cos(rad) * r1));
    tick.setAttribute('y1', Math.round(Math.sin(rad) * r1));
    tick.setAttribute('x2', Math.round(Math.cos(rad) * r2));
    tick.setAttribute('y2', Math.round(Math.sin(rad) * r2));
    tick.setAttribute('class', 'tech-tick');
    ringsEl.appendChild(tick);
  }

  // Subtle cherry blossom petals in the background
  petalsEl.innerHTML = '';
  const petalCoords = [
    [-820, -580, 18], [-420, -760, 12], [540, -710, 15], [910, -310, 10],
    [860, 480, 16], [310, 790, 12], [-690, 590, 14], [-920, 140, 11],
    [-210, -360, 22], [350, 290, -18],
  ];
  for (const [px, py, rot] of petalCoords) {
    const p = document.createElementNS(SVG_NS, 'ellipse');
    p.setAttribute('cx', px);
    p.setAttribute('cy', py);
    p.setAttribute('rx', 8);
    p.setAttribute('ry', 3.8);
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
  solvedCountEl.textContent = `${Object.keys(state.solvedProblems).length} / ${totalTaskCount}`;
}

function awardNodeXp(node, taskId, xpGain, label) {
  const nextNodeXp = {
    ...state.nodeXp,
    [node.id]: (state.nodeXp[node.id] ?? 0) + xpGain,
  };
  if (node.parentMastery) {
    nextNodeXp[node.parentMastery] = (nextNodeXp[node.parentMastery] ?? 0) + xpGain;
  }

  const today = new Date().toISOString().slice(0, 10);
  const earnedDailyLp = state.lastLpDate !== today ? 1 : 0;

  state = {
    ...state,
    nodeXp: nextNodeXp,
    solvedProblems: { ...state.solvedProblems, [taskId]: true },
    learningPoints: state.learningPoints + earnedDailyLp,
    lastLpDate: earnedDailyLp ? today : state.lastLpDate,
  };
  saveState(state);
  renderAll();
  showToast(`${label} +${xpGain} XP${node.parentMastery ? ' (Fed Parent Mastery!)' : ''}`);
}

function openNode(node) {
  selectedNodeId = node.id;
  selectedQuizId = node.quizzes[0]?.id ?? null;
  selectedProblemId = node.problems[0]?.id ?? null;
  selectedQuizOption = null;
  lastQuizFeedback = null;
  refresherOpen = false;
  lastResults = null;

  // Lecture-first flow!
  if (node.lecture) {
    drawerMode = 'lecture';
  } else if (node.quizzes.length > 0) {
    drawerMode = 'quiz';
  } else if (node.problems.length > 0) {
    drawerMode = 'code';
  } else {
    drawerMode = 'lecture';
  }

  drawerEl.classList.remove('closed');
  renderAll();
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

    const radius = isCenter ? 58 : node.kind === 'class' ? 40 : node.kind === 'group' ? 35 : 31;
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
    g.addEventListener('click', () => {
      if (hasDragged) return; // Never open a node if the user was dragging the canvas!
      if (!unlocked) {
        const parent = nodeMap.get(node.requires);
        showToast(`Reach Level ${node.unlockLevel} in ${parent?.title} to unlock.`);
        return;
      }
      openNode(node);
    });

    nodesEl.appendChild(g);
  }
}

function renderSummaryBar() {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;

  if (node.kind === 'center') {
    summaryTitleEl.textContent = `${state.profile.ign || 'Dev'} — Center Identity & Discipline Map`;
    summaryMetaEl.textContent = `Total Level of Mastery: ${calculateTotalMastery(BOARD_NODES, state)}`;
    summaryXpFillEl.style.width = '100%';
    lpBoostBtn.disabled = true;
    toggleDrawerBtn.disabled = false;
    return;
  }

  const info = getLevelInfo(state.nodeXp[node.id] ?? 0);
  summaryTitleEl.textContent = `${node.title} — Level ${info.level}`;
  summaryMetaEl.textContent = `${info.intoLevel} / ${info.span} XP (${info.progressPct}%) · ${node.quizzes.length} quiz · ${node.problems.length} code`;
  summaryXpFillEl.style.width = `${info.progressPct}%`;
  lpBoostBtn.disabled = !canUseLearningPoint(node.id, state);
  toggleDrawerBtn.disabled = false;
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
  if (!node) return;

  drawerNodeTitleEl.textContent = node.title;
  drawerNodeSubEl.textContent = node.parentMastery
    ? `Feeds XP to itself + ${nodeMap.get(node.parentMastery)?.shortLabel}`
    : node.description;

  // Update mode tabs
  for (const btn of modeTabsEl.querySelectorAll('.mode-tab')) {
    const m = btn.dataset.mode;
    btn.classList.toggle('active', m === drawerMode);
    if (m === 'quiz') btn.disabled = node.quizzes.length === 0;
    if (m === 'code') btn.disabled = node.problems.length === 0;
  }

  // Sub-tabs (only for quiz or code)
  if (drawerMode === 'lecture') {
    challengeTabsEl.classList.add('hidden');
    renderLectureView(node);
    return;
  }

  if (drawerMode === 'quiz') {
    challengeTabsEl.classList.remove('hidden');
    renderQuizView(node);
    return;
  }

  challengeTabsEl.classList.remove('hidden');
  renderCodeView(node);
}

function renderLectureView(node) {
  const hasQuiz = node.quizzes.length > 0;
  const hasCode = node.problems.length > 0;
  const nextLabel = hasQuiz ? 'Proceed to Quiz →' : hasCode ? 'Proceed to Code Challenge →' : null;

  const defaultLecture = `
    <h3>${node.title}</h3>
    <p>${node.description}</p>
    <div class="lecture-callout">Full interactive lecture content for <strong>${node.title}</strong> is ready to be expanded as you explore this branch.</div>
  `;

  challengeBodyEl.innerHTML = `
    <div class="lecture-card">
      ${node.lecture ?? defaultLecture}
    </div>
    ${nextLabel ? `<button id="proceed-btn" class="btn btn-primary">${nextLabel}</button>` : ''}
  `;

  document.getElementById('proceed-btn')?.addEventListener('click', () => {
    drawerMode = hasQuiz ? 'quiz' : 'code';
    renderDrawer();
  });
}

function renderQuizView(node) {
  challengeTabsEl.innerHTML = '';
  for (const q of node.quizzes) {
    const btn = document.createElement('button');
    const solved = Boolean(state.solvedProblems[q.id]);
    btn.className = `tab-btn ${q.id === selectedQuizId ? 'active' : ''} ${solved ? 'solved' : ''}`;
    btn.textContent = q.title;
    btn.addEventListener('click', () => {
      selectedQuizId = q.id;
      selectedQuizOption = null;
      lastQuizFeedback = null;
      renderQuizView(node);
    });
    challengeTabsEl.appendChild(btn);
  }

  const quizIndex = Math.max(0, node.quizzes.findIndex((q) => q.id === selectedQuizId));
  const quiz = node.quizzes[quizIndex] ?? node.quizzes[0];
  if (!quiz) return;

  const isSolved = Boolean(state.solvedProblems[quiz.id]);
  const xpReward = calculateProblemXp({ tier: quiz.tier, isFirstClear: !isSolved });
  const feedbackForThis = lastQuizFeedback?.quizId === quiz.id ? lastQuizFeedback : null;
  const nextQuiz = node.quizzes[quizIndex + 1] ?? null;

  challengeBodyEl.innerHTML = `
    <div class="problem-header">
      <h3>${quiz.title}</h3>
      <span class="badge">Quiz ${quizIndex + 1}/${node.quizzes.length} · +${xpReward} XP</span>
    </div>
    <p class="problem-desc">${quiz.question}</p>
    <div class="quiz-options">
      ${quiz.options
        .map(
          (opt, idx) =>
            `<button class="quiz-option ${selectedQuizOption === idx ? 'selected' : ''}" data-idx="${idx}">${opt}</button>`
        )
        .join('')}
    </div>
    <div class="editor-actions">
      <button id="submit-quiz-btn" class="btn btn-primary" ${selectedQuizOption === null ? 'disabled' : ''}>Submit Answer</button>
      ${feedbackForThis?.ok && nextQuiz ? `<button id="next-quiz-btn" class="btn btn-blossom">Next Question →</button>` : ''}
    </div>
    <div id="quiz-feedback">
      ${
        feedbackForThis
          ? `<div class="test-case ${feedbackForThis.ok ? 'pass' : 'fail'}">${feedbackForThis.message}</div>`
          : ''
      }
    </div>
  `;

  for (const optBtn of challengeBodyEl.querySelectorAll('.quiz-option')) {
    optBtn.addEventListener('click', () => {
      selectedQuizOption = Number(optBtn.dataset.idx);
      lastQuizFeedback = null;
      renderQuizView(node);
    });
  }

  document.getElementById('submit-quiz-btn').addEventListener('click', () => {
    if (selectedQuizOption === quiz.correctIndex) {
      lastQuizFeedback = {
        quizId: quiz.id,
        ok: true,
        message: `Correct! ${quiz.explanation}`,
      };
      awardNodeXp(node, quiz.id, xpReward, 'Quiz passed!');
    } else {
      lastQuizFeedback = {
        quizId: quiz.id,
        ok: false,
        message: 'Not quite — check the 1. Lecture tab and try again!',
      };
      renderQuizView(node);
    }
  });

  document.getElementById('next-quiz-btn')?.addEventListener('click', () => {
    if (!nextQuiz) return;
    selectedQuizId = nextQuiz.id;
    selectedQuizOption = null;
    lastQuizFeedback = null;
    renderQuizView(node);
  });
}

function renderCodeView(node) {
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
      renderCodeView(node);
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
    renderCodeView(node);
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
      awardNodeXp(node, problem.id, xpReward, 'Passed!');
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
  if (!drawerEl.classList.contains('closed')) {
    renderDrawer();
  }
}

// Smooth Pan & Zoom Events (works anywhere, even starting on a node!)
viewportEl.addEventListener('pointerdown', (e) => {
  pointerDown = true;
  hasDragged = false;
  pointerStart = { x: e.clientX, y: e.clientY };
  camStart = { x: cam.x, y: cam.y };
});

window.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  const dx = e.clientX - pointerStart.x;
  const dy = e.clientY - pointerStart.y;
  if (!hasDragged && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
    hasDragged = true;
    viewportEl.classList.add('dragging');
  }
  if (hasDragged) {
    const startSvg = clientToSvg(pointerStart.x, pointerStart.y);
    const curSvg = clientToSvg(e.clientX, e.clientY);
    cam.x = camStart.x + (curSvg.x - startSvg.x);
    cam.y = camStart.y + (curSvg.y - startSvg.y);
    applyCamera();
  }
});

window.addEventListener('pointerup', () => {
  pointerDown = false;
  viewportEl.classList.remove('dragging');
  setTimeout(() => {
    hasDragged = false;
  }, 0);
});

viewportEl.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    zoomAt(e.clientX, e.clientY, factor);
  },
  { passive: false }
);

document.getElementById('zoom-in-btn').addEventListener('click', () => {
  const rect = viewportEl.getBoundingClientRect();
  zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.15);
});
document.getElementById('zoom-out-btn').addEventListener('click', () => {
  const rect = viewportEl.getBoundingClientRect();
  zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 0.85);
});
document.getElementById('center-btn').addEventListener('click', centerWholeBoard);

// Mode & Drawer Controls
for (const btn of modeTabsEl.querySelectorAll('.mode-tab')) {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    drawerMode = btn.dataset.mode;
    renderDrawer();
  });
}

toggleDrawerBtn.addEventListener('click', () => {
  if (drawerEl.classList.contains('closed')) {
    const node = nodeMap.get(selectedNodeId);
    if (node) openNode(node);
  } else {
    drawerEl.classList.add('closed');
  }
});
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
  drawerEl.classList.add('closed');
  centerWholeBoard();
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
  onboardingModal.classList.add('hidden');
  centerWholeBoard();
  renderAll();
});

// Init
renderBackgroundDecor();
if (!state.profile.ign) {
  onboardingModal.classList.remove('hidden');
}
centerWholeBoard();
renderAll();
