import { BOARD_NODES } from './data/board.js';
import {
  applyLearningPoint,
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
const DRAG_THRESHOLD_PX = 6;

const nodeMap = new Map(BOARD_NODES.map((n) => [n.id, n]));
const totalAssessments = BOARD_NODES.filter((n) => Boolean(n.assessment)).length;

let state = loadState();
let selectedNodeId = state.profile.startingNodeId || 'web_dev';
let drawerMode = 'lecture'; // 'lecture' | 'assessment'
let currentSetIndex = 0; // 0 = MCQ, 1 = Identification, 2 = Web Code Challenge

// Per-node assessment drafts (in-memory)
const mcqDrafts = new Map(); // nodeId -> { [qId]: selectedIndex }
const identDrafts = new Map(); // nodeId -> { [qId]: string }
const webFileDrafts = new Map(); // nodeId -> { 'index.html': ..., 'style.css': ..., 'script.js': ... }
let activeWebFile = 'index.html';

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
const setNavEl = document.getElementById('set-nav');
const prevSetBtn = document.getElementById('prev-set-btn');
const nextSetBtn = document.getElementById('next-set-btn');
const setIndicatorEl = document.getElementById('set-indicator');
const challengeBodyEl = document.getElementById('challenge-body');

const onboardingModal = document.getElementById('onboarding-modal');
const onboardingForm = document.getElementById('onboarding-form');
const ignInput = document.getElementById('ign-input');
const startPathSelect = document.getElementById('start-path-select');

const resultsModal = document.getElementById('results-modal');
const resultsTitleEl = document.getElementById('results-title');
const resultsXpLineEl = document.getElementById('results-xp-line');
const resultsMistakesEl = document.getElementById('results-mistakes');

const unlockModal = document.getElementById('unlock-modal');
const unlockTitleEl = document.getElementById('unlock-title');
const unlockDescEl = document.getElementById('unlock-desc');
const unlockListEl = document.getElementById('unlock-list');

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
  solvedCountEl.textContent = `${Object.keys(state.solvedProblems).length} / ${totalAssessments}`;
}

function getUnlockedSet(targetState) {
  return new Set(
    BOARD_NODES.filter((n) => isNodeUnlocked(n, targetState, nodeMap)).map((n) => n.id)
  );
}

function showUnlockCelebration(sourceNode, newlyUnlockedNodes) {
  if (newlyUnlockedNodes.length === 0) return;
  const newLvl = getLevelInfo(state.nodeXp[sourceNode.id] ?? 0).level;
  unlockTitleEl.textContent = `${sourceNode.shortLabel} Reached Level ${newLvl}!`;
  unlockDescEl.textContent =
    'You have mastered the prerequisites and can now proceed to these newly unlocked branches:';
  unlockListEl.innerHTML = newlyUnlockedNodes
    .map((n) => `<li>${n.title} (${n.shortLabel})</li>`)
    .join('');
  unlockModal.classList.remove('hidden');
}

function awardAssessmentXp(node, xpGain) {
  const beforeUnlocked = getUnlockedSet(state);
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
    solvedProblems: { ...state.solvedProblems, [node.id]: true },
    learningPoints: state.learningPoints + earnedDailyLp,
    lastLpDate: earnedDailyLp ? today : state.lastLpDate,
  };
  saveState(state);

  const afterUnlocked = getUnlockedSet(state);
  const newlyUnlocked = BOARD_NODES.filter(
    (n) => afterUnlocked.has(n.id) && !beforeUnlocked.has(n.id)
  );

  renderAll();
  showUnlockCelebration(node, newlyUnlocked);
}

function openNode(node) {
  selectedNodeId = node.id;
  drawerMode = 'lecture';
  currentSetIndex = 0;
  activeWebFile = 'index.html';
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
      if (hasDragged) return;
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
  summaryMetaEl.textContent = `${info.intoLevel} / ${info.span} XP (${info.progressPct}%)`;
  summaryXpFillEl.style.width = `${info.progressPct}%`;
  lpBoostBtn.disabled = !canUseLearningPoint(node.id, state);
  toggleDrawerBtn.disabled = false;
}

function renderDrawer() {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;

  drawerNodeTitleEl.textContent = node.title;
  drawerNodeSubEl.textContent = node.parentMastery
    ? `Feeds XP to itself + ${nodeMap.get(node.parentMastery)?.shortLabel}`
    : node.description;

  for (const btn of modeTabsEl.querySelectorAll('.mode-tab')) {
    const m = btn.dataset.mode;
    btn.classList.toggle('active', m === drawerMode);
    if (m === 'assessment') btn.disabled = !node.assessment;
  }

  if (drawerMode === 'lecture') {
    setNavEl.classList.add('hidden');
    renderLectureView(node);
    return;
  }

  setNavEl.classList.remove('hidden');
  renderAssessmentView(node);
}

function renderLectureView(node) {
  const hasAssessment = Boolean(node.assessment);
  const defaultLecture = `
    <h3>${node.title}</h3>
    <p>${node.description}</p>
    <div class="lecture-callout">Lecture content for <strong>${node.title}</strong> is ready to be expanded in the next milestone.</div>
  `;

  challengeBodyEl.innerHTML = `
    <div class="lecture-card">${node.lecture ?? defaultLecture}</div>
    ${hasAssessment ? `<button id="proceed-assessment-btn" class="btn btn-primary">Proceed to Assessment →</button>` : ''}
  `;

  document.getElementById('proceed-assessment-btn')?.addEventListener('click', () => {
    drawerMode = 'assessment';
    currentSetIndex = 0;
    renderDrawer();
  });
}

function getTotalSets(node) {
  if (!node.assessment) return 0;
  return node.assessment.webChallenge ? 3 : 2;
}

function buildLiveHtml(files) {
  return `<!DOCTYPE html>
<html>
<head><style>${files['style.css'] ?? ''}</style></head>
<body>
${files['index.html'] ?? ''}
<script>${files['script.js'] ?? ''}<\/script>
</body>
</html>`;
}

function gradeWebChallenge(files) {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.width = '400px';
    iframe.style.height = '300px';
    document.body.appendChild(iframe);

    iframe.onload = () => {
      try {
        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;
        const btn = doc.getElementById('goBtn');
        const statusEl = doc.getElementById('status');
        if (!btn || !statusEl) {
          iframe.remove();
          resolve({ ok: false, reason: 'Missing #goBtn or #status element in index.html.' });
          return;
        }
        const bg = win.getComputedStyle(btn).backgroundColor;
        const hasStyledBg = Boolean(bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'rgb(239, 239, 239)');
        btn.click();
        const textOk = statusEl.textContent.trim() === 'Active!';
        iframe.remove();
        if (!hasStyledBg) {
          resolve({ ok: false, reason: 'Set a custom background-color on #goBtn in style.css.' });
          return;
        }
        if (!textOk) {
          resolve({ ok: false, reason: 'Clicking #goBtn must update #status textContent to "Active!".' });
          return;
        }
        resolve({ ok: true, reason: '' });
      } catch (err) {
        iframe.remove();
        resolve({ ok: false, reason: String(err) });
      }
    };

    iframe.srcdoc = buildLiveHtml(files);
  });
}

async function submitFullAssessment(node) {
  const a = node.assessment;
  const mcqMap = mcqDrafts.get(node.id) ?? {};
  const identMap = identDrafts.get(node.id) ?? {};

  let score = 0;
  let total = a.mcq.length + a.identification.length + (a.webChallenge ? 1 : 0);
  const mistakes = [];

  a.mcq.forEach((q, idx) => {
    const picked = mcqMap[q.id];
    if (picked === q.correctIndex) {
      score += 1;
    } else {
      mistakes.push({
        label: `Set 1 · Q${idx + 1}`,
        question: q.question,
        yours: picked !== undefined ? q.options[picked] : '(No answer)',
        correct: q.options[q.correctIndex],
        explanation: q.explanation,
      });
    }
  });

  a.identification.forEach((q, idx) => {
    const raw = (identMap[q.id] ?? '').trim();
    const norm = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (norm && q.acceptedAnswers.includes(norm)) {
      score += 1;
    } else {
      mistakes.push({
        label: `Set 2 · Q${idx + 1}`,
        question: q.question,
        yours: raw || '(Blank)',
        correct: q.acceptedAnswers[0],
        explanation: q.explanation,
      });
    }
  });

  if (a.webChallenge) {
    const files = webFileDrafts.get(node.id) ?? { ...a.webChallenge.files };
    const webRes = await gradeWebChallenge(files);
    if (webRes.ok) {
      score += 1;
    } else {
      mistakes.push({
        label: 'Set 3 · Coding Challenge',
        question: a.webChallenge.title,
        yours: 'Submitted 3-file project',
        correct: a.webChallenge.expectedOutput,
        explanation: webRes.reason,
      });
    }
  }

  const ratio = total > 0 ? score / total : 0;
  const isFirst = !state.solvedProblems[node.id];
  const baseXp = a.xpReward ?? 100;
  const earnedXp = ratio >= 0.6 ? Math.round((isFirst ? baseXp : baseXp * 0.2) * ratio) : 0;

  resultsTitleEl.textContent = `You scored ${score} out of ${total}`;
  resultsXpLineEl.textContent =
    earnedXp > 0
      ? `Great job! You earned +${earnedXp} XP toward ${node.title}.`
      : 'Score at least 60% to earn XP. Review your mistakes below and re-read the Lecture!';

  if (mistakes.length === 0) {
    resultsMistakesEl.innerHTML = `<div class="test-case pass">Zero mistakes! Clean sweep across all sets.</div>`;
  } else {
    resultsMistakesEl.innerHTML = mistakes
      .map(
        (m) => `
      <div class="mistake-item">
        <strong>${m.label}</strong> — ${m.question}
        <div class="mistake-ans">Your answer: <code>${m.yours}</code> → Correct: <code>${m.correct}</code></div>
        <div class="mistake-exp">${m.explanation}</div>
      </div>
    `
      )
      .join('');
  }

  resultsModal.classList.remove('hidden');

  if (earnedXp > 0) {
    awardAssessmentXp(node, earnedXp);
  }
}

function renderAssessmentView(node) {
  const a = node.assessment;
  if (!a) return;

  const totalSets = getTotalSets(node);
  setIndicatorEl.textContent = `Set ${currentSetIndex + 1} / ${totalSets}`;
  prevSetBtn.disabled = currentSetIndex === 0;
  nextSetBtn.disabled = currentSetIndex >= totalSets - 1;

  if (currentSetIndex === 0) {
    const mcqMap = mcqDrafts.get(node.id) ?? {};
    challengeBodyEl.innerHTML = `
      <div class="set-header">
        <h3>Set 1: Multiple Choice</h3>
        <span class="badge">${a.mcq.length} Questions</span>
      </div>
      <div class="set-direction">Select one answer per question. Your score will be checked after you finish all sets.</div>
      ${a.mcq
        .map(
          (q, idx) => `
        <div class="question-block">
          <div class="question-prompt">${idx + 1}. ${q.question}</div>
          <div class="quiz-options">
            ${q.options
              .map(
                (opt, optIdx) =>
                  `<button class="quiz-option ${mcqMap[q.id] === optIdx ? 'selected' : ''}" data-qid="${q.id}" data-idx="${optIdx}">${opt}</button>`
              )
              .join('')}
          </div>
        </div>
      `
        )
        .join('')}
      <button id="go-next-set-btn" class="btn btn-primary">Next: Set 2 (Identification) →</button>
    `;

    for (const btn of challengeBodyEl.querySelectorAll('.quiz-option')) {
      btn.addEventListener('click', () => {
        const cur = mcqDrafts.get(node.id) ?? {};
        cur[btn.dataset.qid] = Number(btn.dataset.idx);
        mcqDrafts.set(node.id, cur);
        renderAssessmentView(node);
      });
    }

    document.getElementById('go-next-set-btn').addEventListener('click', () => {
      currentSetIndex = 1;
      renderAssessmentView(node);
    });
    return;
  }

  if (currentSetIndex === 1) {
    const identMap = identDrafts.get(node.id) ?? {};
    const hasSet3 = Boolean(a.webChallenge);
    challengeBodyEl.innerHTML = `
      <div class="set-header">
        <h3>Set 2: Identification</h3>
        <span class="badge">${a.identification.length} Questions</span>
      </div>
      <div class="set-direction"><strong>Direction:</strong> ${a.identificationDirection}</div>
      ${a.identification
        .map(
          (q, idx) => `
        <div class="question-block">
          <div class="question-prompt">${idx + 1}. ${q.question}</div>
          <input class="ident-input" type="text" data-qid="${q.id}" placeholder="Type one word..." value="${identMap[q.id] ?? ''}" />
        </div>
      `
        )
        .join('')}
      ${
        hasSet3
          ? `<button id="go-set3-btn" class="btn btn-primary">Next: Set 3 (Code Challenge) →</button>`
          : `<button id="confirm-all-btn" class="btn btn-primary">Confirm &amp; Submit All</button>`
      }
    `;

    for (const inp of challengeBodyEl.querySelectorAll('.ident-input')) {
      inp.addEventListener('input', (e) => {
        const cur = identDrafts.get(node.id) ?? {};
        cur[inp.dataset.qid] = e.target.value;
        identDrafts.set(node.id, cur);
      });
    }

    document.getElementById('go-set3-btn')?.addEventListener('click', () => {
      currentSetIndex = 2;
      renderAssessmentView(node);
    });

    document.getElementById('confirm-all-btn')?.addEventListener('click', () => {
      submitFullAssessment(node);
    });
    return;
  }

  // Set 3: CodeChum-style 3-File Web Challenge
  const wc = a.webChallenge;
  if (!webFileDrafts.has(node.id)) {
    webFileDrafts.set(node.id, { ...wc.files });
  }
  const files = webFileDrafts.get(node.id);
  const fileNames = Object.keys(files);

  challengeBodyEl.innerHTML = `
    <div class="set-header">
      <h3>Set 3: ${wc.title}</h3>
      <span class="badge">Coding</span>
    </div>
    <div class="lang-lock-bar">
      <span>Locked Language: <strong>${wc.lockedLanguage}</strong></span>
      <span>Read-only stack</span>
    </div>
    <p class="problem-desc">${wc.prompt}</p>
    <div class="problem-examples"><strong>Expected Output:</strong> ${wc.expectedOutput}</div>
    <div>
      <div class="file-tabs">
        ${fileNames
          .map(
            (fn) =>
              `<button class="file-tab ${fn === activeWebFile ? 'active' : ''}" data-file="${fn}">${fn}</button>`
          )
          .join('')}
      </div>
      <textarea id="web-code-editor" class="code-editor" spellcheck="false">${files[activeWebFile]}</textarea>
    </div>
    <div class="editor-actions">
      <button id="preview-btn" class="btn btn-ghost">Run Live Preview</button>
      <button id="confirm-all-btn" class="btn btn-primary">Confirm &amp; Submit All</button>
    </div>
    <iframe id="preview-frame" class="preview-frame" title="Live Web Preview"></iframe>
  `;

  for (const tab of challengeBodyEl.querySelectorAll('.file-tab')) {
    tab.addEventListener('click', () => {
      activeWebFile = tab.dataset.file;
      renderAssessmentView(node);
    });
  }

  document.getElementById('web-code-editor').addEventListener('input', (e) => {
    files[activeWebFile] = e.target.value;
    webFileDrafts.set(node.id, files);
  });

  const previewFrame = document.getElementById('preview-frame');
  previewFrame.srcdoc = buildLiveHtml(files);
  document.getElementById('preview-btn').addEventListener('click', () => {
    previewFrame.srcdoc = buildLiveHtml(files);
  });

  document.getElementById('confirm-all-btn').addEventListener('click', () => {
    submitFullAssessment(node);
  });
}

function renderAll() {
  renderTopStats();
  renderBoard();
  renderSummaryBar();
  if (!drawerEl.classList.contains('closed')) {
    renderDrawer();
  }
}

// Smooth Pan & Zoom Events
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

// Mode & Set Navigation
for (const btn of modeTabsEl.querySelectorAll('.mode-tab')) {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    drawerMode = btn.dataset.mode;
    renderDrawer();
  });
}

prevSetBtn.addEventListener('click', () => {
  if (currentSetIndex > 0) {
    currentSetIndex -= 1;
    renderDrawer();
  }
});
nextSetBtn.addEventListener('click', () => {
  const node = nodeMap.get(selectedNodeId);
  if (node && currentSetIndex < getTotalSets(node) - 1) {
    currentSetIndex += 1;
    renderDrawer();
  }
});

toggleDrawerBtn.addEventListener('click', () => {
  if (drawerEl.classList.contains('closed')) {
    const node = nodeMap.get(selectedNodeId);
    if (node) openNode(node);
  } else {
    drawerEl.classList.add('closed');
  }
});
document.getElementById('close-drawer-btn').addEventListener('click', () => drawerEl.classList.add('closed'));

document.getElementById('close-results-btn').addEventListener('click', () => {
  resultsModal.classList.add('hidden');
});
document.getElementById('close-unlock-btn').addEventListener('click', () => {
  unlockModal.classList.add('hidden');
});

lpBoostBtn.addEventListener('click', () => {
  const node = nodeMap.get(selectedNodeId);
  if (!node || !canUseLearningPoint(node.id, state)) return;
  const before = getUnlockedSet(state);
  state = applyLearningPoint(node.id, state);
  saveState(state);
  const after = getUnlockedSet(state);
  const newlyUnlocked = BOARD_NODES.filter((n) => after.has(n.id) && !before.has(n.id));
  renderAll();
  showUnlockCelebration(node, newlyUnlocked);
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
  mcqDrafts.clear();
  identDrafts.clear();
  webFileDrafts.clear();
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
