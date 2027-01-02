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
import {
  PISTON_RUNTIMES,
  STARTER_SNIPPETS,
  runPistonLanguage,
  runSqlWasm,
} from './engine/polyglot.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DRAG_THRESHOLD_PX = 6;
const XP_PER_QUESTION = 12;
const DEFAULT_ZOOM = 2.1;

const nodeMap = new Map(BOARD_NODES.map((n) => [n.id, n]));
const totalAssessments = BOARD_NODES.filter((n) => Boolean(n.assessment)).length;

let state = loadState();
let selectedNodeId = state.profile.startingNodeId || 'web_dev';
let drawerMode = 'lecture'; // 'lecture' | 'assessment'
let activeLectureLevelIndex = null;
let currentLecturePage = 0;
let lecturePlaygroundOpen = false;
const lecturePlaygroundDrafts = new Map(); // `${nodeId}:${lecId}:${pageIdx}` -> code
let activeLevelIndex = null;
let currentSetIndex = 0; // 0 = MCQ, 1 = Identification, 2 = 3-Col Web IDE
let activeWebProblemIndex = 0;
let activeWebFile = 'index.html';
let addFileOpen = false;
let onResultsContinue = null;
const webTestResults = new Map(); // problemId -> [{ label, passed, detail }]
const shuffledAssessments = new Map(); // levelKey -> { mcq: [...], identification: [...] }

// Per-node assessment drafts
const mcqDrafts = new Map();
const identDrafts = new Map();

// Smooth pan & zoom camera state
let cam = { x: 0, y: 0, scale: DEFAULT_ZOOM };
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
const selectLevelBtn = document.getElementById('select-level-btn');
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
const closeResultsBtn = document.getElementById('close-results-btn');

const unlockModal = document.getElementById('unlock-modal');
const unlockTitleEl = document.getElementById('unlock-title');
const unlockDescEl = document.getElementById('unlock-desc');
const unlockListEl = document.getElementById('unlock-list');

const sandboxOverlay = document.getElementById('sandbox-overlay');
const sandboxDetectedModeEl = document.getElementById('sandbox-detected-mode');
const sandboxModeLabelEl = document.getElementById('sandbox-mode-label');
const sandboxFileTabsEl = document.getElementById('sandbox-file-tabs');
const sandboxAddRowEl = document.getElementById('sandbox-add-row');
const sandboxNewFileInput = document.getElementById('sandbox-new-file-input');
const sandboxEditorEl = document.getElementById('sandbox-editor');
const sandboxConsoleEl = document.getElementById('sandbox-console');

const settingsModal = document.getElementById('settings-modal');
const settingRunModeEl = document.getElementById('setting-run-mode');

let activeSandboxFile = 'index.html';

const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function getEditorFontSize() {
  return state.settings?.editorFontSize ?? 14;
}

function applyEditorFontSize(nextSize) {
  const clamped = Math.min(24, Math.max(11, nextSize));
  state.settings = { ...(state.settings ?? {}), editorFontSize: clamped };
  document.documentElement.style.setProperty('--editor-font-size', `${clamped}px`);
  saveState(state);
  for (const lbl of document.querySelectorAll('.font-size-val')) {
    lbl.textContent = `${clamped}px`;
  }
}

function renderFontControlsHtml() {
  const sz = getEditorFontSize();
  return `
    <div class="font-size-controls" title="Change code editor font size">
      <button type="button" class="btn btn-ghost font-dec-btn">A−</button>
      <span class="font-size-val">${sz}px</span>
      <button type="button" class="btn btn-ghost font-inc-btn">A+</button>
    </div>
  `;
}

function wireFontControls(rootEl) {
  rootEl.querySelector('.font-dec-btn')?.addEventListener('click', () => {
    applyEditorFontSize(getEditorFontSize() - 1);
  });
  rootEl.querySelector('.font-inc-btn')?.addEventListener('click', () => {
    applyEditorFontSize(getEditorFontSize() + 1);
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
  const nextScale = Math.min(3.6, Math.max(0.45, +(prevScale * factor).toFixed(3)));
  if (nextScale === prevScale) return;

  const ratio = nextScale / prevScale;
  cam.x = pt.x - (pt.x - cam.x) * ratio;
  cam.y = pt.y - (pt.y - cam.y) * ratio;
  cam.scale = nextScale;
  applyCamera();
}

function centerWholeBoard() {
  cam = { x: 0, y: 0, scale: DEFAULT_ZOOM };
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
  const totalAssessments = BOARD_NODES.filter((n) => getNodeLevels(n).length > 0).length;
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

function awardXpAndMarkSolved(node, xpGain, newlySolvedIds, markNodeSolved = false) {
  const beforeUnlocked = getUnlockedSet(state);
  const nextNodeXp = {
    ...state.nodeXp,
    [node.id]: (state.nodeXp[node.id] ?? 0) + xpGain,
  };
  if (xpGain > 0) {
    // Walk up the entire prerequisite chain (Ring 3 -> Ring 2 -> Ring 1)
    let ancestorId = node.requires;
    const visited = new Set([node.id]);
    while (ancestorId && ancestorId !== 'center' && !visited.has(ancestorId)) {
      visited.add(ancestorId);
      nextNodeXp[ancestorId] = (nextNodeXp[ancestorId] ?? 0) + xpGain;
      ancestorId = nodeMap.get(ancestorId)?.requires;
    }
  }

  const nextSolvedQuestions = { ...state.solvedQuestions };
  for (const qId of newlySolvedIds) {
    nextSolvedQuestions[qId] = true;
  }

  const today = new Date().toISOString().slice(0, 10);
  const earnedDailyLp = xpGain > 0 && state.lastLpDate !== today ? 1 : 0;

  state = {
    ...state,
    nodeXp: nextNodeXp,
    solvedQuestions: nextSolvedQuestions,
    solvedProblems: markNodeSolved
      ? { ...state.solvedProblems, [node.id]: true }
      : state.solvedProblems,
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
  activeLectureLevelIndex = null;
  currentLecturePage = 0;
  lecturePlaygroundOpen = false;
  activeLevelIndex = null;
  currentSetIndex = 0;
  activeWebProblemIndex = 0;
  activeWebFile = 'index.html';
  addFileOpen = false;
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
    const isSidebarOpen = !drawerEl.classList.contains('closed');

    if (isSidebarOpen && node.id === selectedNodeId) {
      const pulse1 = document.createElementNS(SVG_NS, 'circle');
      pulse1.setAttribute('cx', node.x);
      pulse1.setAttribute('cy', node.y);
      pulse1.setAttribute('r', radius);
      pulse1.setAttribute('class', 'emit-ring');

      const pulse2 = document.createElementNS(SVG_NS, 'circle');
      pulse2.setAttribute('cx', node.x);
      pulse2.setAttribute('cy', node.y);
      pulse2.setAttribute('r', radius);
      pulse2.setAttribute('class', 'emit-ring delay');

      g.append(pulse1, pulse2);
    }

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
      : node.comingSoon
      ? 'Locked'
      : unlocked
      ? `Lv ${level}`
      : `Req Lv ${node.unlockLevel}`;

    g.append(circle, title, sub);
    g.addEventListener('click', () => {
      if (hasDragged) return;
      if (!unlocked) {
        if (node.comingSoon || nodeMap.get(node.requires)?.comingSoon) {
          showToast('Locked for now — focusing on Web Dev & Linux first.');
          return;
        }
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

function getNodeLectureLevels(node) {
  if (node.lectureLevels?.length) return node.lectureLevels;
  if (node.lecturePages?.length) {
    return [{ id: 'level1', group: 'Easy', label: node.title, pages: node.lecturePages }];
  }
  return [
    {
      id: 'level1',
      group: 'Easy',
      label: node.title,
      pages: [
        {
          title: node.title,
          html:
            node.lecture ??
            `<h3>${escapeHtml(node.title)}</h3><p>${escapeHtml(node.description)}</p><div class="lecture-callout">Lecture content for <strong>${escapeHtml(node.title)}</strong> can be added in <code>src/data/curriculum.json</code>.</div>`,
        },
      ],
    },
  ];
}

function getNodeLevels(node) {
  if (node.levels?.length) return node.levels;
  if (node.assessment) return [{ id: 'level1', label: 'Level 1', ...node.assessment }];
  return [];
}

function getLevelCompletionPct(levelObj) {
  const ids = [
    ...(levelObj.mcq ?? []).map((q) => q.id),
    ...(levelObj.identification ?? []).map((q) => q.id),
    ...(levelObj.webChallenges ?? []).map((p) => p.id),
  ];
  if (ids.length === 0) return 0;
  const done = ids.filter((id) => state.solvedQuestions[id]).length;
  return Math.round((done / ids.length) * 100);
}

function isLevelUnlocked(levels, idx) {
  if (idx === 0) return true;
  return getLevelCompletionPct(levels[idx - 1]) >= 90;
}

function getTotalSets(node) {
  const levels = getNodeLevels(node);
  if (activeLevelIndex === null) return 0;
  const lvl = levels[activeLevelIndex];
  if (!lvl) return 0;
  return lvl.webChallenges?.length ? 3 : 2;
}

function renderDrawer() {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;

  const levels = getNodeLevels(node);
  if (levels.length === 1 && activeLevelIndex === null) {
    activeLevelIndex = 0;
  }

  const isFullscreenIde =
    drawerMode === 'assessment' && activeLevelIndex !== null && currentSetIndex === 2;
  drawerEl.classList.toggle('fullscreen-ide', isFullscreenIde);

  drawerNodeTitleEl.textContent = node.title;
  drawerNodeSubEl.textContent = node.parentMastery
    ? `Feeds XP to itself + ${nodeMap.get(node.parentMastery)?.shortLabel}`
    : node.description;

  for (const btn of modeTabsEl.querySelectorAll('.mode-tab')) {
    const m = btn.dataset.mode;
    btn.classList.toggle('active', m === drawerMode);
    if (m === 'assessment') btn.disabled = levels.length === 0;
  }

  if (drawerMode === 'lecture') {
    const lecLevels = getNodeLectureLevels(node);
    if (lecLevels.length === 1 && activeLectureLevelIndex === null) {
      activeLectureLevelIndex = 0;
    }
    if (activeLectureLevelIndex === null) {
      setNavEl.classList.add('hidden');
      renderLectureLevelPicker(node, lecLevels);
      return;
    }
    setNavEl.classList.remove('hidden');
    selectLevelBtn.classList.toggle('hidden', lecLevels.length <= 1);
    renderLectureView(node, lecLevels);
    return;
  }

  if (activeLevelIndex === null) {
    setNavEl.classList.add('hidden');
    renderLevelPicker(node, levels);
    return;
  }

  setNavEl.classList.remove('hidden');
  selectLevelBtn.classList.toggle('hidden', levels.length <= 1);
  renderAssessmentView(node);
}

function renderLectureLevelPicker(node, lecLevels) {
  const groups = [...new Set(lecLevels.map((l) => l.group || 'Easy'))];
  challengeBodyEl.innerHTML = `
    <div class="set-header">
      <h3>Select Lecture Level</h3>
      <span class="badge">${lecLevels.length} Levels</span>
    </div>
    <div class="set-direction">Choose a lesson level to read. Easy levels cover HTML, CSS, and JS basics; Intermediate covers layouts, DOM, and user input.</div>
    ${groups
      .map(
        (grp) => `
      <div class="muted-small" style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-top:6px;">${escapeHtml(grp)} Group</div>
      <div class="level-picker-list">
        ${lecLevels
          .map((lvl, idx) => ({ lvl, idx }))
          .filter((item) => (item.lvl.group || 'Easy') === grp)
          .map(
            ({ lvl, idx }) => `
            <button class="level-card" data-leclidx="${idx}">
              <div>
                <div class="level-card-title">${escapeHtml(lvl.label)}</div>
                <div class="level-card-sub">${lvl.pages.length} lecture page(s)</div>
              </div>
              <span class="badge">Read →</span>
            </button>
          `
          )
          .join('')}
      </div>
    `
      )
      .join('')}
  `;

  for (const card of challengeBodyEl.querySelectorAll('.level-card')) {
    card.addEventListener('click', () => {
      activeLectureLevelIndex = Number(card.dataset.leclidx);
      currentLecturePage = 0;
      renderDrawer();
    });
  }
}

function extractLectureSample(html) {
  const temp = document.createElement('div');
  temp.innerHTML = html;
  const blocks = [...temp.querySelectorAll('pre.lec-code')];
  if (blocks.length === 0) return null;
  const code = blocks[0].textContent.trim();
  const isHtml = /^</.test(code);
  const isCssOnly = !isHtml && /\{[\s\S]*:[\s\S]*\}/.test(code) && !/\b(const|let|var|function|console|alert|document)\b/.test(code);
  return {
    code,
    mode: isHtml ? 'html' : isCssOnly ? 'css' : 'js',
  };
}

function runLectureJs(code) {
  const logs = [];
  const fakeConsole = {
    log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
    warn: (...args) => logs.push('[warn] ' + args.map(String).join(' ')),
    error: (...args) => logs.push('[error] ' + args.map(String).join(' ')),
  };
  const fakeAlert = (msg) => logs.push(`[alert] ${String(msg)}`);
  try {
    const fn = new Function('console', 'alert', code);
    fn(fakeConsole, fakeAlert);
    return logs.length > 0 ? logs.join('\n') : '(Ran with no console output)';
  } catch (err) {
    return `Error: ${err instanceof Error ? err.message : String(err)}`;
  }
}

function renderLectureView(node, lecLevels) {
  const hasAssessment = getNodeLevels(node).length > 0;
  const activeLec = lecLevels[activeLectureLevelIndex] ?? lecLevels[0];
  const pages = activeLec.pages;
  const safePage = Math.min(currentLecturePage, pages.length - 1);
  currentLecturePage = safePage;
  const page = pages[safePage];
  const isLastPage = safePage >= pages.length - 1;

  const sample = extractLectureSample(page.html);
  const draftKey = `${node.id}:${activeLec.id}:${safePage}`;
  const editorCode = sample ? (lecturePlaygroundDrafts.get(draftKey) ?? sample.code) : '';

  setIndicatorEl.textContent = `Level ${activeLectureLevelIndex + 1} · Page ${safePage + 1} / ${pages.length}`;
  prevSetBtn.disabled = safePage === 0;
  nextSetBtn.disabled = isLastPage;

  challengeBodyEl.innerHTML = `
    <div class="set-header">
      <span class="badge">${escapeHtml(activeLec.group || 'Easy')} · ${escapeHtml(activeLec.label)}</span>
      <span class="muted-small">${escapeHtml(page.title ?? '')}</span>
    </div>
    <div class="lecture-card">${page.html}</div>
    ${
      sample
        ? `
      <div style="display:flex;justify-content:flex-end;">
        <button id="toggle-playground-btn" class="btn btn-blossom">${
          lecturePlaygroundOpen ? 'Hide Code Playground ▼' : 'Try Code Playground ▲'
        }</button>
      </div>
      <div id="lec-playground" class="lec-playground ${lecturePlaygroundOpen ? '' : 'hidden'}">
        <div class="editor-actions">
          <span class="muted-small">Playground (${sample.mode.toUpperCase()})</span>
          <div style="display:flex;gap:6px;align-items:center;">
            ${renderFontControlsHtml()}
            <button id="reset-playground-btn" class="btn btn-ghost">Reset</button>
            <button id="run-playground-btn" class="btn btn-primary">Run Code</button>
          </div>
        </div>
        <textarea id="lec-playground-editor" class="code-editor lec-playground-editor" spellcheck="false">${escapeHtml(
          editorCode
        )}</textarea>
        ${
          sample.mode === 'js'
            ? `<div id="lec-console-out" class="lec-console-out">Click "Run Code" to see console output...</div>`
            : `<iframe id="lec-preview-frame" class="preview-frame" title="Lecture Preview"></iframe>`
        }
      </div>
    `
        : ''
    }
    <div class="editor-actions" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);">
      <button id="prev-lec-btn" class="btn btn-ghost" ${safePage === 0 ? 'disabled' : ''}>← Prev Page</button>
      ${
        !isLastPage
          ? `<button id="next-lec-btn" class="btn btn-primary">Next Page →</button>`
          : hasAssessment
          ? `<button id="proceed-assessment-btn" class="btn btn-primary">Proceed to Assessment →</button>`
          : `<span class="muted-small">End of Lecture</span>`
      }
    </div>
  `;

  if (sample) {
    const pgEditor = document.getElementById('lec-playground-editor');
    const previewFrame = document.getElementById('lec-preview-frame');
    const consoleOut = document.getElementById('lec-console-out');

    const runPlayground = () => {
      const val = pgEditor.value;
      if (sample.mode === 'js') {
        consoleOut.textContent = runLectureJs(val);
      } else if (sample.mode === 'css') {
        previewFrame.srcdoc = `<!DOCTYPE html><html><head><style>${val}</style></head><body><h1>Sample Heading</h1><p class="box">Sample paragraph / .box</p><button class="my-button primary-button">Sample Button</button></body></html>`;
      } else {
        previewFrame.srcdoc = val;
      }
    };

    if (lecturePlaygroundOpen && sample.mode !== 'js') {
      runPlayground();
    }

    document.getElementById('toggle-playground-btn').addEventListener('click', () => {
      lecturePlaygroundOpen = !lecturePlaygroundOpen;
      renderLectureView(node, lecLevels);
    });

    wireFontControls(document.getElementById('lec-playground'));

    pgEditor.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = pgEditor.selectionStart;
        const end = pgEditor.selectionEnd;
        pgEditor.value = pgEditor.value.substring(0, s) + '  ' + pgEditor.value.substring(end);
        pgEditor.selectionStart = pgEditor.selectionEnd = s + 2;
        lecturePlaygroundDrafts.set(draftKey, pgEditor.value);
      }
    });

    pgEditor.addEventListener('input', (e) => {
      lecturePlaygroundDrafts.set(draftKey, e.target.value);
    });

    document.getElementById('run-playground-btn').addEventListener('click', runPlayground);

    document.getElementById('reset-playground-btn').addEventListener('click', () => {
      lecturePlaygroundDrafts.delete(draftKey);
      pgEditor.value = sample.code;
      if (sample.mode === 'js') {
        consoleOut.textContent = 'Reset to sample code.';
      } else {
        runPlayground();
      }
    });
  }

  document.getElementById('prev-lec-btn')?.addEventListener('click', () => {
    if (currentLecturePage > 0) {
      currentLecturePage -= 1;
      renderDrawer();
    }
  });

  document.getElementById('next-lec-btn')?.addEventListener('click', () => {
    if (currentLecturePage < pages.length - 1) {
      currentLecturePage += 1;
      renderDrawer();
    }
  });

  document.getElementById('proceed-assessment-btn')?.addEventListener('click', () => {
    drawerMode = 'assessment';
    const levels = getNodeLevels(node);
    activeLevelIndex = levels.length === 1 ? 0 : null;
    currentSetIndex = 0;
    renderDrawer();
  });
}

function renderLevelPicker(node, levels) {
  challengeBodyEl.innerHTML = `
    <div class="set-header">
      <h3>Select Assessment Level</h3>
      <span class="badge">${levels.length} Levels</span>
    </div>
    <div class="set-direction">Complete at least <strong>90%</strong> of a level to unlock the next level.</div>
    <div class="level-picker-list">
      ${levels
        .map((lvl, idx) => {
          const unlocked = isLevelUnlocked(levels, idx);
          const pct = getLevelCompletionPct(lvl);
          return `
            <button class="level-card" data-lidx="${idx}" ${unlocked ? '' : 'disabled'}>
              <div>
                <div class="level-card-title">${escapeHtml(lvl.label)}</div>
                <div class="level-card-sub">${
                  unlocked
                    ? `Completion: ${pct}%`
                    : `Locked · Reach 90% in Level ${idx} to unlock`
                }</div>
              </div>
              <span class="badge">${unlocked ? `${pct}%` : 'Locked'}</span>
            </button>
          `;
        })
        .join('')}
    </div>
  `;

  for (const card of challengeBodyEl.querySelectorAll('.level-card')) {
    card.addEventListener('click', () => {
      activeLevelIndex = Number(card.dataset.lidx);
      currentSetIndex = 0;
      activeWebProblemIndex = 0;
      renderDrawer();
    });
  }
}

function getProblemFiles(problem) {
  if (!state.codeWorkspaces[problem.id]) {
    state.codeWorkspaces[problem.id] = { ...problem.files };
    saveState(state);
  }
  return state.codeWorkspaces[problem.id];
}

function buildLiveHtml(files) {
  const rawHtml = files['index.html'] ?? '';
  const cssCombined = Object.entries(files)
    .filter(([name]) => name.endsWith('.css'))
    .map(([, content]) => content)
    .join('\n');
  const jsCombined = Object.entries(files)
    .filter(([name]) => name.endsWith('.js'))
    .map(([, content]) => content)
    .join('\n');

  const styleTag = cssCombined ? `<style>${cssCombined}</style>` : '';
  const scriptTag = jsCombined ? `<script>${jsCombined}<\/script>` : '';

  if (/<html[\s>]/i.test(rawHtml) || /<body[\s>]/i.test(rawHtml)) {
    let doc = rawHtml;
    if (styleTag) {
      doc = /<\/head>/i.test(doc)
        ? doc.replace(/<\/head>/i, `${styleTag}</head>`)
        : `${styleTag}\n${doc}`;
    }
    if (scriptTag) {
      doc = /<\/body>/i.test(doc)
        ? doc.replace(/<\/body>/i, `${scriptTag}</body>`)
        : `${doc}\n${scriptTag}`;
    }
    return doc;
  }

  return `<!DOCTYPE html>
<html>
<head>${styleTag}</head>
<body>
${rawHtml}
${scriptTag}
</body>
</html>`;
}

function evaluateWebProblemTests(problem, files) {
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
        const results = [];

        if (problem.id === 'cw1-prob-1') {
          const headTitle = doc.querySelector('head title');
          const h1 = doc.querySelector('body h1');
          const p = doc.querySelector('body p');
          const t1 = Boolean(headTitle && headTitle.textContent.trim().length > 0);
          const t2 = Boolean(h1 && h1.textContent.trim() === 'Welcome!');
          const t3 = Boolean(p && p.textContent.trim() === 'This is my first website.');
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? 'Found <head> and <title>.' : 'Include <head><title>...</title></head>.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? 'Found <h1>Welcome!</h1>.' : 'Add <h1>Welcome!</h1> inside <body>.' },
            { label: problem.testLabels[2], passed: t3, detail: t3 ? 'Found <p>This is my first website.</p>.' : 'Add <p>This is my first website.</p> inside <body>.' }
          );
        } else if (problem.id === 'cw1-prob-2') {
          const h1 = doc.querySelector('body h1#page-title');
          const card = doc.querySelector('body div.profile-card');
          const hasInner = Boolean(card && card.querySelector('h2') && card.querySelector('p') && card.querySelector('button'));
          results.push(
            { label: problem.testLabels[0], passed: Boolean(h1), detail: h1 ? 'Found <h1 id="page-title">.' : 'Add <h1 id="page-title">...</h1> inside <body>.' },
            { label: problem.testLabels[1], passed: Boolean(card), detail: card ? 'Found <div class="profile-card">.' : 'Add <div class="profile-card">...</div>.' },
            { label: problem.testLabels[2], passed: hasInner, detail: hasInner ? 'Found <h2>, <p>, and <button> inside .profile-card.' : 'Place <h2>, <p>, and <button> inside .profile-card.' }
          );
        } else if (problem.id === 'cw2-prob-1') {
          const titleEl = doc.getElementById('page-title');
          const card = doc.querySelector('.profile-card');
          const t1 = Boolean(titleEl && win.getComputedStyle(titleEl).color === 'rgb(143, 168, 149)');
          const t2 = Boolean(card && win.getComputedStyle(card).backgroundColor === 'rgb(35, 40, 38)');
          const pad = card ? parseFloat(win.getComputedStyle(card).paddingTop || '0') : 0;
          const t3 = pad >= 16;
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? '#page-title color is #8fa895.' : 'Set #page-title { color: #8fa895; } in style.css.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? '.profile-card background is #232826.' : 'Set background-color: #232826; on .profile-card.' },
            { label: problem.testLabels[2], passed: t3, detail: t3 ? '.profile-card padding >= 16px.' : 'Set padding: 16px; on .profile-card.' }
          );
        } else if (problem.id === 'cw4-prob-1') {
          const row = doc.querySelector('.row');
          const cs = row ? win.getComputedStyle(row) : null;
          const t1 = Boolean(cs && cs.display === 'flex');
          const t2 = Boolean(cs && parseFloat(cs.columnGap || cs.gap || '0') === 16);
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? '.row uses display: flex.' : 'Set display: flex; on .row.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? '.row has gap: 16px.' : 'Set gap: 16px; on .row.' }
          );
        } else if (problem.id === 'cw4-prob-2') {
          const nav = doc.querySelector('.navbar');
          const cs = nav ? win.getComputedStyle(nav) : null;
          const t1 = Boolean(cs && cs.display === 'flex');
          const t2 = Boolean(cs && cs.justifyContent === 'space-between');
          const t3 = Boolean(cs && cs.alignItems === 'center');
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? '.navbar uses display: flex.' : 'Set display: flex; on .navbar.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? 'justify-content is space-between.' : 'Set justify-content: space-between; on .navbar.' },
            { label: problem.testLabels[2], passed: t3, detail: t3 ? 'align-items is center.' : 'Set align-items: center; on .navbar.' }
          );
        } else if (problem.id === 'cw4-prob-3') {
          const tags = doc.querySelector('.tags');
          const cs = tags ? win.getComputedStyle(tags) : null;
          const t1 = Boolean(cs && cs.display === 'flex');
          const t2 = Boolean(cs && cs.flexWrap === 'wrap');
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? '.tags uses display: flex.' : 'Set display: flex; on .tags.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? '.tags has flex-wrap: wrap.' : 'Set flex-wrap: wrap; on .tags.' }
          );
        } else if (problem.id === 'cw4-prob-4') {
          const grid = doc.querySelector('.grid');
          const cs = grid ? win.getComputedStyle(grid) : null;
          const t1 = Boolean(cs && cs.display === 'grid');
          const t2 = Boolean(cs && parseFloat(cs.columnGap || cs.gap || '0') === 16);
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? '.grid uses display: grid.' : 'Set display: grid; on .grid.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? '.grid has gap: 16px.' : 'Set gap: 16px; on .grid.' }
          );
        } else if (problem.id === 'cw4-prob-5') {
          const stage = doc.querySelector('.stage');
          const cs = stage ? win.getComputedStyle(stage) : null;
          const t1 = Boolean(cs && cs.display === 'flex');
          const t2 = Boolean(cs && cs.justifyContent === 'center' && cs.alignItems === 'center');
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? '.stage uses display: flex.' : 'Set display: flex; on .stage.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? '.stage centers .box.' : 'Set justify-content: center; and align-items: center; on .stage.' }
          );
        } else {
          // cw3-prob-1 (Level 3 full trio)
          const btn = doc.getElementById('goBtn');
          const statusEl = doc.getElementById('status');
          const t1 = Boolean(btn && statusEl);
          const t2 = Boolean(btn && win.getComputedStyle(btn).backgroundColor === 'rgb(143, 168, 149)');
          let t3 = false;
          if (btn && statusEl) {
            btn.click();
            t3 = statusEl.textContent.trim() === 'Active!';
          }
          results.push(
            { label: problem.testLabels[0], passed: t1, detail: t1 ? 'Found #status and #goBtn.' : 'Missing #status or #goBtn in index.html.' },
            { label: problem.testLabels[1], passed: t2, detail: t2 ? '#goBtn background is #8fa895.' : 'Set background-color: #8fa895; on #goBtn in style.css.' },
            { label: problem.testLabels[2], passed: t3, detail: t3 ? '#status updated to "Active!" on click.' : 'Clicking #goBtn must set #status textContent to "Active!".' }
          );
        }

        iframe.remove();
        resolve(results);
      } catch (err) {
        iframe.remove();
        resolve([{ label: 'Runtime Error', passed: false, detail: String(err) }]);
      }
    };

    iframe.srcdoc = buildLiveHtml(files);
  });
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleMcqOptions(q) {
  const indexed = q.options.map((opt, idx) => ({
    opt,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((item) => item.opt),
    correctIndex: shuffled.findIndex((item) => item.isCorrect),
  };
}

function getShuffledQuestions(node, levelObj) {
  const key = `${node.id}:${levelObj.id}`;
  if (!shuffledAssessments.has(key)) {
    shuffledAssessments.set(key, {
      mcq: shuffleArray(levelObj.mcq ?? []).map(shuffleMcqOptions),
      identification: shuffleArray(levelObj.identification ?? []),
    });
  }
  return shuffledAssessments.get(key);
}

function matchesIdentification(raw, acceptedAnswers) {
  const clean = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!clean) return false;
  if (acceptedAnswers.includes(clean)) return true;

  // Allow <tag>, <tag></tag>, <tag> </tag> (spaces already stripped)
  const tagMatch = clean.match(/^<([a-z0-9-]+)>(?:<\/\1>)?$/);
  if (tagMatch && acceptedAnswers.includes(tagMatch[1])) return true;

  const alnum = clean.replace(/[^a-z0-9]/g, '');
  return Boolean(alnum && acceptedAnswers.includes(alnum));
}

function submitQuizSets(node, levelObj) {
  const { mcq, identification } = getShuffledQuestions(node, levelObj);
  const mcqMap = mcqDrafts.get(node.id) ?? {};
  const identMap = identDrafts.get(node.id) ?? {};

  let score = 0;
  const total = mcq.length + identification.length;
  const mistakes = [];
  const newlySolvedIds = [];

  mcq.forEach((q, idx) => {
    const picked = mcqMap[q.id];
    if (picked === q.correctIndex) {
      score += 1;
      if (!state.solvedQuestions[q.id]) newlySolvedIds.push(q.id);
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

  identification.forEach((q, idx) => {
    const raw = (identMap[q.id] ?? '').trim();
    if (matchesIdentification(raw, q.acceptedAnswers)) {
      score += 1;
      if (!state.solvedQuestions[q.id]) newlySolvedIds.push(q.id);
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

  const earnedXp = newlySolvedIds.length * XP_PER_QUESTION;
  const allMastered = score === total;

  resultsTitleEl.textContent = `You scored ${score} out of ${total}`;
  if (earnedXp > 0) {
    resultsXpLineEl.textContent = `Earned +${earnedXp} XP from ${newlySolvedIds.length} newly mastered question(s)!`;
  } else if (score > 0) {
    resultsXpLineEl.textContent =
      'Already mastered! +0 XP (repeat farming is disabled to keep mastery honest).';
  } else {
    resultsXpLineEl.textContent = 'Review your mistakes below and re-read the Lecture!';
  }

  if (mistakes.length === 0) {
    resultsMistakesEl.innerHTML = `<div class="test-case pass">All answers correct! ${earnedXp > 0 ? `+${earnedXp} XP awarded.` : 'No repeat XP.'}</div>`;
  } else {
    resultsMistakesEl.innerHTML = mistakes
      .map(
        (m) => `
      <div class="mistake-item">
        <strong>${escapeHtml(m.label)}</strong> — ${escapeHtml(m.question)}
        <div class="mistake-ans">Your answer: <code>${escapeHtml(m.yours)}</code> → Correct: <code>${escapeHtml(m.correct)}</code></div>
        <div class="mistake-exp">${escapeHtml(m.explanation)}</div>
      </div>
    `
      )
      .join('');
  }

  closeResultsBtn.textContent = 'Continue';
  onResultsContinue = null;
  resultsModal.classList.remove('hidden');
  awardXpAndMarkSolved(node, earnedXp, newlySolvedIds, allMastered);
}

function renderAssessmentView(node) {
  const levels = getNodeLevels(node);
  const a = levels[activeLevelIndex];
  if (!a) return;

  const totalSets = getTotalSets(node);
  setIndicatorEl.textContent = `Level ${activeLevelIndex + 1} · Set ${currentSetIndex + 1} / ${totalSets}`;
  prevSetBtn.disabled = currentSetIndex === 0;
  nextSetBtn.disabled = currentSetIndex >= totalSets - 1;

  const { mcq, identification } = getShuffledQuestions(node, a);

  if (currentSetIndex === 0) {
    const mcqMap = mcqDrafts.get(node.id) ?? {};
    challengeBodyEl.innerHTML = `
      <div class="set-header">
        <h3>Set 1: Multiple Choice</h3>
        <span class="badge">${mcq.length} Questions</span>
      </div>
      <div class="set-direction">Each newly answered question awards +${XP_PER_QUESTION} XP (once only). Question order is shuffled on each load.</div>
      ${mcq
        .map(
          (q, idx) => `
        <div class="question-block">
          <div class="question-prompt">${idx + 1}. ${escapeHtml(q.question)} ${state.solvedQuestions[q.id] ? '✓' : ''}</div>
          <div class="quiz-options">
            ${q.options
              .map(
                (opt, optIdx) =>
                  `<button class="quiz-option ${mcqMap[q.id] === optIdx ? 'selected' : ''}" data-qid="${q.id}" data-idx="${optIdx}"><strong>${String.fromCharCode(65 + optIdx)}.</strong> ${escapeHtml(opt)}</button>`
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
      renderDrawer();
    });
    return;
  }

  if (currentSetIndex === 1) {
    const identMap = identDrafts.get(node.id) ?? {};
    const hasSet3 = Boolean(a.webChallenges?.length);
    challengeBodyEl.innerHTML = `
      <div class="set-header">
        <h3>Set 2: Identification</h3>
        <span class="badge">${identification.length} Questions</span>
      </div>
      <div class="set-direction"><strong>Direction:</strong> ${escapeHtml(a.identificationDirection)}</div>
      ${identification
        .map(
          (q, idx) => `
        <div class="question-block">
          <div class="question-prompt">${idx + 1}. ${escapeHtml(q.question)} ${state.solvedQuestions[q.id] ? '✓' : ''}</div>
          <input class="ident-input" type="text" data-qid="${q.id}" placeholder="Type one word..." value="${escapeHtml(identMap[q.id] ?? '')}" />
        </div>
      `
        )
        .join('')}
      <div class="editor-actions">
        <button id="confirm-quiz-btn" class="btn btn-primary">Confirm &amp; Submit Quiz Sets</button>
        ${hasSet3 ? `<button id="go-set3-btn" class="btn btn-blossom">Open Set 3 (Full-Screen IDE) →</button>` : ''}
      </div>
    `;

    for (const inp of challengeBodyEl.querySelectorAll('.ident-input')) {
      inp.addEventListener('input', (e) => {
        const cur = identDrafts.get(node.id) ?? {};
        cur[inp.dataset.qid] = e.target.value;
        identDrafts.set(node.id, cur);
      });
    }

    document.getElementById('confirm-quiz-btn').addEventListener('click', () => submitQuizSets(node, a));
    document.getElementById('go-set3-btn')?.addEventListener('click', () => {
      currentSetIndex = 2;
      renderDrawer();
    });
    return;
  }

  // Set 3: Full-Screen 3-Column Coding IDE
  const problems = a.webChallenges;
  const problem = problems[activeWebProblemIndex] ?? problems[0];
  const files = getProblemFiles(problem);
  const fileNames = Object.keys(files);
  if (!fileNames.includes(activeWebFile)) activeWebFile = fileNames[0];

  const results =
    webTestResults.get(problem.id) ??
    problem.testLabels.map((label) => ({ label, passed: null, detail: 'Not run yet' }));

  challengeBodyEl.innerHTML = `
    <div class="ide-shell">
      <div class="ide-problem-bar">
        ${problems
          .map(
            (p, idx) =>
              `<button class="tab-btn ${idx === activeWebProblemIndex ? 'active' : ''} ${
                state.solvedQuestions[p.id] ? 'solved' : ''
              }" data-pidx="${idx}">${p.title}</button>`
          )
          .join('')}
        <span class="badge" style="margin-left:auto;">${
          state.solvedQuestions[problem.id] ? 'Solved (0 repeat XP)' : `+${problem.xpReward} XP`
        }</span>
      </div>

      <div class="ide-grid">
        <!-- Left Column: Problem & Expected Output -->
        <div class="ide-col">
          <div class="lang-lock-bar">
            <span>Locked: <strong>${problem.lockedLanguage}</strong></span>
          </div>
          <h3>${escapeHtml(problem.title)}</h3>
          <p class="problem-desc">${problem.prompt}</p>
          <div class="problem-examples"><strong>Expected Output:</strong><br/>${escapeHtml(problem.expectedOutput)}</div>
          <div class="muted-small">Folder: <code>/${escapeHtml(problem.id)}/</code> (saved automatically)</div>
        </div>

        <!-- Center Column: Multi-File Code Editor + Dynamic '+' File -->
        <div class="ide-col ide-editor-col">
          <div class="file-tabs-row">
            ${fileNames
              .map(
                (fn) =>
                  `<div class="file-tab ${fn === activeWebFile ? 'active' : ''}" data-file="${escapeHtml(fn)}">
                    <span>${escapeHtml(fn)}</span>
                    ${
                      fileNames.length > 1
                        ? `<button type="button" class="file-tab-close" data-del-file="${escapeHtml(fn)}" title="Delete ${escapeHtml(fn)}">×</button>`
                        : ''
                    }
                  </div>`
              )
              .join('')}
            <button id="add-file-btn" class="add-file-btn" title="Add a new file to this problem folder">+ Add File</button>
            ${renderFontControlsHtml()}
          </div>
          ${
            addFileOpen
              ? `<div class="editor-actions">
                  <input id="new-file-input" class="ident-input" type="text" placeholder="e.g. page2.html, api.php, extra.css" style="flex:1;" />
                  <button id="create-file-btn" class="btn btn-primary">Create</button>
                </div>`
              : ''
          }
          <textarea id="web-code-editor" class="code-editor" spellcheck="false">${escapeHtml(files[activeWebFile])}</textarea>
        </div>

        <!-- Right Column: Test Cases, Preview & Run Button -->
        <div class="ide-col">
          <h3>Test Cases</h3>
          ${results
            .map(
              (r) =>
                `<div class="test-case-card ${
                  r.passed === true ? 'pass' : r.passed === false ? 'fail' : ''
                }">
                  <strong>${r.passed === true ? 'PASS' : r.passed === false ? 'FAIL' : 'PENDING'}</strong> · ${escapeHtml(r.label)}
                  <div class="muted-small">${escapeHtml(r.detail)}</div>
                </div>`
            )
            .join('')}
          <iframe id="preview-frame" class="preview-frame" title="Live Web Preview"></iframe>
          <button id="run-preview-only-btn" class="btn btn-ghost btn-full">▶ Run</button>
          <button id="run-tests-btn" class="btn btn-primary btn-full">Run Test Cases</button>
        </div>
      </div>
    </div>
  `;

  for (const pBtn of challengeBodyEl.querySelectorAll('.ide-problem-bar .tab-btn')) {
    pBtn.addEventListener('click', () => {
      activeWebProblemIndex = Number(pBtn.dataset.pidx);
      activeWebFile = 'index.html';
      addFileOpen = false;
      renderAssessmentView(node);
    });
  }

  for (const tab of challengeBodyEl.querySelectorAll('.file-tab')) {
    tab.addEventListener('click', () => {
      activeWebFile = tab.dataset.file;
      addFileOpen = false;
      renderAssessmentView(node);
    });
  }

  for (const delBtn of challengeBodyEl.querySelectorAll('.file-tab-close')) {
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = delBtn.dataset.delFile;
      if (Object.keys(files).length <= 1) return;
      delete files[target];
      state.codeWorkspaces[problem.id] = files;
      saveState(state);
      if (activeWebFile === target) {
        activeWebFile = Object.keys(files)[0];
      }
      addFileOpen = false;
      renderAssessmentView(node);
    });
  }

  document.getElementById('add-file-btn').addEventListener('click', () => {
    addFileOpen = !addFileOpen;
    renderAssessmentView(node);
  });

  document.getElementById('create-file-btn')?.addEventListener('click', () => {
    const rawName = document.getElementById('new-file-input').value.trim();
    if (!rawName || rawName.includes('/')) {
      showToast('Enter a valid filename like page2.html or api.php.');
      return;
    }
    if (!files[rawName]) {
      files[rawName] = `/* ${rawName} */\n`;
      state.codeWorkspaces[problem.id] = files;
      saveState(state);
    }
    activeWebFile = rawName;
    addFileOpen = false;
    renderAssessmentView(node);
  });

  const editor = document.getElementById('web-code-editor');
  wireFontControls(challengeBodyEl);
  const previewFrame = document.getElementById('preview-frame');
  previewFrame.srcdoc = buildLiveHtml(files);

  document.getElementById('run-preview-only-btn').addEventListener('click', () => {
    previewFrame.srcdoc = buildLiveHtml(files);
    showToast('Preview updated (tests not run).');
  });

  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 2;
      files[activeWebFile] = editor.value;
      state.codeWorkspaces[problem.id] = files;
      saveState(state);
    }
  });

  editor.addEventListener('input', (e) => {
    files[activeWebFile] = e.target.value;
    state.codeWorkspaces[problem.id] = files;
    saveState(state);
  });

  document.getElementById('run-tests-btn').addEventListener('click', async () => {
    previewFrame.srcdoc = buildLiveHtml(files);
    const res = await evaluateWebProblemTests(problem, files);
    webTestResults.set(problem.id, res);

    const passedCount = res.filter((r) => r.passed).length;
    const allPassed = passedCount === res.length;

    if (allPassed) {
      const alreadySolved = Boolean(state.solvedQuestions[problem.id]);
      const xpGain = alreadySolved ? 0 : problem.xpReward;
      resultsTitleEl.textContent = `Congratulations! ${problem.title} Passed (${passedCount}/${res.length})`;
      resultsXpLineEl.textContent = alreadySolved
        ? 'Already solved previously — +0 repeat XP.'
        : `You earned +${xpGain} XP!`;
      resultsMistakesEl.innerHTML = `<div class="test-case pass">All ${res.length} test cases passed cleanly.</div>`;
      const hasNextProblem = activeWebProblemIndex < problems.length - 1;
      if (hasNextProblem) {
        closeResultsBtn.textContent = 'Continue';
        onResultsContinue = () => {
          activeWebProblemIndex += 1;
          activeWebFile = 'index.html';
          addFileOpen = false;
          renderDrawer();
        };
      } else {
        const levels = getNodeLevels(node);
        closeResultsBtn.textContent = levels.length > 1 ? 'Go Back to Level Select' : 'Go Back';
        onResultsContinue = () => {
          activeLevelIndex = levels.length > 1 ? null : 0;
          currentSetIndex = 0;
          activeWebProblemIndex = 0;
          if (levels.length <= 1) {
            drawerEl.classList.add('closed');
            drawerEl.classList.remove('fullscreen-ide');
            renderBoard();
          } else {
            renderDrawer();
          }
        };
      }
      resultsModal.classList.remove('hidden');

      const allNodeProbsSolved = problems.every(
        (p) => p.id === problem.id || state.solvedQuestions[p.id]
      );
      awardXpAndMarkSolved(node, xpGain, alreadySolved ? [] : [problem.id], allNodeProbsSolved);
    } else {
      const failed = res.filter((r) => !r.passed);
      resultsTitleEl.textContent = `${passedCount} of ${res.length} Test Cases Passed`;
      resultsXpLineEl.textContent = 'Check the failing test details below (no spoilers) and try again!';
      resultsMistakesEl.innerHTML = failed
        .map(
          (f) => `<div class="mistake-item"><strong>${escapeHtml(f.label)}</strong><div class="mistake-exp">${escapeHtml(f.detail)}</div></div>`
        )
        .join('');
      closeResultsBtn.textContent = 'Continue';
      onResultsContinue = null;
      resultsModal.classList.remove('hidden');
      renderAssessmentView(node);
    }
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

selectLevelBtn.addEventListener('click', () => {
  if (drawerMode === 'lecture') {
    activeLectureLevelIndex = null;
    currentLecturePage = 0;
  } else {
    activeLevelIndex = null;
    currentSetIndex = 0;
  }
  renderDrawer();
});

prevSetBtn.addEventListener('click', () => {
  if (drawerMode === 'lecture') {
    if (currentLecturePage > 0) {
      currentLecturePage -= 1;
      renderDrawer();
    }
    return;
  }
  if (currentSetIndex > 0) {
    currentSetIndex -= 1;
    renderDrawer();
  }
});
nextSetBtn.addEventListener('click', () => {
  const node = nodeMap.get(selectedNodeId);
  if (!node) return;
  if (drawerMode === 'lecture') {
    const pages = getNodeLectureLevels(node)[activeLectureLevelIndex]?.pages ?? [];
    if (currentLecturePage < pages.length - 1) {
      currentLecturePage += 1;
      renderDrawer();
    }
    return;
  }
  if (currentSetIndex < getTotalSets(node) - 1) {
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
    drawerEl.classList.remove('fullscreen-ide');
    renderBoard();
  }
});
document.getElementById('close-drawer-btn').addEventListener('click', () => {
  drawerEl.classList.add('closed');
  drawerEl.classList.remove('fullscreen-ide');
  renderBoard();
});

closeResultsBtn.addEventListener('click', () => {
  resultsModal.classList.add('hidden');
  closeResultsBtn.textContent = 'Continue';
  if (onResultsContinue) {
    const cb = onResultsContinue;
    onResultsContinue = null;
    cb();
  }
});
document.getElementById('close-unlock-btn').addEventListener('click', () => {
  unlockModal.classList.add('hidden');
});

// =========================================================================
// STANDALONE FULL-SCREEN PLAYGROUND & SETTINGS
// =========================================================================
function detectSandboxProjectType() {
  const files = state.sandboxFiles ?? {};
  const names = Object.keys(files);
  const ext = activeSandboxFile.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'html' || ext === 'css') return 'web';
  if (ext === 'js') return names.some((n) => n.endsWith('.html')) ? 'web' : 'js';
  if (ext === 'sql') return 'sql';
  if (PISTON_RUNTIMES[ext]) return ext;
  return ext || 'text';
}

function ensureSandboxFiles() {
  if (!state.sandboxFiles || Object.keys(state.sandboxFiles).length === 0) {
    state.sandboxFiles = {
      'index.html':
        '<!DOCTYPE html>\n<html>\n\n<head>\n  <title>My Sandbox</title>\n</head>\n\n<body>\n  <h1 id="title">Hello Playground!</h1>\n\n  <button id="btn">Click Me</button>\n</body>\n\n</html>',
      'style.css':
        'body {\n  background-color: #141716;\n  color: #e7ede9;\n  font-family: sans-serif;\n  padding: 32px;\n}\n\nbutton {\n  background-color: #8fa895;\n  color: #111513;\n  border: none;\n  padding: 10px 16px;\n  border-radius: 8px;\n  cursor: pointer;\n}\n',
      'script.js':
        'const btn = document.getElementById("btn");\nconst title = document.getElementById("title");\n\nbtn.addEventListener("click", () => {\n  title.textContent = "It works!";\n});\n',
    };
    saveState(state);
  }
  return state.sandboxFiles;
}

function renderSandbox() {
  const files = ensureSandboxFiles();
  const names = Object.keys(files);
  if (!names.includes(activeSandboxFile)) activeSandboxFile = names[0] ?? 'index.html';

  const type = detectSandboxProjectType();
  sandboxDetectedModeEl.textContent =
    type === 'web'
      ? '· Detected: Web Project (HTML + CSS + JS)'
      : type === 'js'
      ? '· Detected: JavaScript Console'
      : type === 'sql'
      ? '· Detected: SQL (In-Browser SQLite WASM)'
      : PISTON_RUNTIMES[type]
      ? `· Detected: ${PISTON_RUNTIMES[type].label} (Remote Sandbox)`
      : `· Detected: .${type} file`;

  const runMode = state.settings?.webRunMode ?? 'floating';
  sandboxModeLabelEl.textContent = runMode === 'floating' ? 'Floating Window' : 'New Tab';

  sandboxFileTabsEl.innerHTML = `
    ${names
      .map(
        (fn) =>
          `<div class="file-tab ${fn === activeSandboxFile ? 'active' : ''}" data-sfile="${escapeHtml(fn)}">
            <span>${escapeHtml(fn)}</span>
            ${
              names.length > 1
                ? `<button type="button" class="file-tab-close" data-del-sfile="${escapeHtml(fn)}" title="Delete ${escapeHtml(fn)}">×</button>`
                : ''
            }
          </div>`
      )
      .join('')}
    <button id="sandbox-add-btn" class="add-file-btn">+ Add File</button>
    ${renderFontControlsHtml()}
  `;

  wireFontControls(sandboxFileTabsEl);

  for (const tab of sandboxFileTabsEl.querySelectorAll('.file-tab')) {
    tab.addEventListener('click', () => {
      activeSandboxFile = tab.dataset.sfile;
      sandboxAddRowEl.classList.add('hidden');
      renderSandbox();
    });
  }

  for (const delBtn of sandboxFileTabsEl.querySelectorAll('.file-tab-close')) {
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = delBtn.dataset.delSfile;
      if (Object.keys(files).length <= 1) return;
      delete files[target];
      saveState(state);
      if (activeSandboxFile === target) {
        activeSandboxFile = Object.keys(files)[0];
      }
      sandboxAddRowEl.classList.add('hidden');
      renderSandbox();
    });
  }

  document.getElementById('sandbox-add-btn').addEventListener('click', () => {
    sandboxAddRowEl.classList.toggle('hidden');
    if (!sandboxAddRowEl.classList.contains('hidden')) sandboxNewFileInput.focus();
  });

  sandboxEditorEl.value = files[activeSandboxFile] ?? '';
}

function launchWebsiteWindow(htmlContent) {
  const mode = state.settings?.webRunMode ?? 'floating';
  let win = null;
  if (mode === 'floating') {
    const w = Math.min(1200, Math.max(640, (window.screen?.availWidth ?? 1366) - 48));
    const h = Math.min(760, Math.max(520, (window.screen?.availHeight ?? 768) - 64));
    const left = Math.round(((window.screen?.availWidth ?? 1366) - w) / 2);
    const top = Math.round(((window.screen?.availHeight ?? 768) - h) / 2);
    win = window.open(
      '',
      '_blank',
      `popup=yes,width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
  } else {
    win = window.open('', '_blank');
  }

  if (!win) {
    sandboxConsoleEl.textContent =
      'Popup blocked by browser! Allow popups for this site so the Floating Window / New Tab can open.';
    return;
  }

  win.document.open();
  win.document.write(htmlContent);
  win.document.close();
  sandboxConsoleEl.textContent =
    mode === 'floating'
      ? 'Launched website in a ~1200px Floating Window (Alt+Tab ready).'
      : 'Launched website in a New Browser Tab.';
}

sandboxEditorEl.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const s = sandboxEditorEl.selectionStart;
    const end = sandboxEditorEl.selectionEnd;
    sandboxEditorEl.value =
      sandboxEditorEl.value.substring(0, s) + '  ' + sandboxEditorEl.value.substring(end);
    sandboxEditorEl.selectionStart = sandboxEditorEl.selectionEnd = s + 2;
    state.sandboxFiles[activeSandboxFile] = sandboxEditorEl.value;
    saveState(state);
  }
});

sandboxEditorEl.addEventListener('input', (e) => {
  state.sandboxFiles[activeSandboxFile] = e.target.value;
  saveState(state);
});

document.getElementById('sandbox-create-file-btn').addEventListener('click', () => {
  const files = ensureSandboxFiles();
  const name = sandboxNewFileInput.value.trim();
  if (!name || name.includes('/')) {
    showToast('Enter a valid filename like app.js or page2.html.');
    return;
  }
  if (!files[name]) {
    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    files[name] = STARTER_SNIPPETS[ext] ?? '';
    saveState(state);
  }
  activeSandboxFile = name;
  sandboxNewFileInput.value = '';
  sandboxAddRowEl.classList.add('hidden');
  renderSandbox();
});

document.getElementById('sandbox-run-btn').addEventListener('click', async () => {
  const files = state.sandboxFiles ?? {};
  const ext = activeSandboxFile.split('.').pop()?.toLowerCase() ?? '';
  const type = detectSandboxProjectType();
  const runBtn = document.getElementById('sandbox-run-btn');

  if (type === 'web') {
    launchWebsiteWindow(buildLiveHtml(files));
    return;
  }
  if (type === 'js') {
    sandboxConsoleEl.textContent = runLectureJs(files[activeSandboxFile] ?? '');
    return;
  }
  if (type === 'sql') {
    runBtn.disabled = true;
    sandboxConsoleEl.textContent = 'Running SQL in browser WASM...';
    sandboxConsoleEl.textContent = await runSqlWasm(files[activeSandboxFile] ?? '');
    runBtn.disabled = false;
    return;
  }
  if (PISTON_RUNTIMES[ext]) {
    runBtn.disabled = true;
    sandboxConsoleEl.textContent = `Running ${PISTON_RUNTIMES[ext].label}...`;
    sandboxConsoleEl.textContent = await runPistonLanguage(
      ext,
      activeSandboxFile,
      files[activeSandboxFile] ?? ''
    );
    runBtn.disabled = false;
    return;
  }
  sandboxConsoleEl.textContent = `".${ext}" detected. Supported: HTML/CSS/JS, SQL (WASM), Python, Rust, C, C++, and PHP.`;
});

document.getElementById('playground-btn').addEventListener('click', () => {
  sandboxOverlay.classList.remove('hidden');
  renderSandbox();
});
document.getElementById('close-sandbox-btn').addEventListener('click', () => {
  sandboxOverlay.classList.add('hidden');
});

function openSettingsModal() {
  settingRunModeEl.value = state.settings?.webRunMode ?? 'floating';
  settingsModal.classList.remove('hidden');
}

document.getElementById('settings-btn').addEventListener('click', openSettingsModal);
document.getElementById('sandbox-settings-shortcut').addEventListener('click', openSettingsModal);
document.getElementById('save-settings-btn').addEventListener('click', () => {
  state.settings = { ...state.settings, webRunMode: settingRunModeEl.value };
  saveState(state);
  settingsModal.classList.add('hidden');
  if (!sandboxOverlay.classList.contains('hidden')) renderSandbox();
  showToast('Settings saved.');
});

lpBoostBtn.addEventListener('click', () => {
  const node = nodeMap.get(selectedNodeId);
  if (!node || !canUseLearningPoint(node.id, state)) return;
  const before = getUnlockedSet(state);
  const prevXp = state.nodeXp[node.id] ?? 0;
  state = applyLearningPoint(node.id, state);
  const gainedXp = Math.max(0, (state.nodeXp[node.id] ?? 0) - prevXp);

  if (gainedXp > 0) {
    let ancestorId = node.requires;
    const visited = new Set([node.id]);
    while (ancestorId && ancestorId !== 'center' && !visited.has(ancestorId)) {
      visited.add(ancestorId);
      state.nodeXp[ancestorId] = (state.nodeXp[ancestorId] ?? 0) + gainedXp;
      ancestorId = nodeMap.get(ancestorId)?.requires;
    }
  }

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
  if (!window.confirm('Reset all local progress, XP, and saved files?')) return;
  state = resetState();
  mcqDrafts.clear();
  identDrafts.clear();
  webTestResults.clear();
  onboardingModal.classList.remove('hidden');
  drawerEl.classList.add('closed');
  drawerEl.classList.remove('fullscreen-ide');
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

async function initApp() {
  try {
    const res = await fetch('./src/data/curriculum.json');
    if (res.ok) {
      const curriculum = await res.json();
      for (const [nodeId, content] of Object.entries(curriculum)) {
        const target = nodeMap.get(nodeId);
        if (!target) continue;
        if (content.lecturePages) target.lecturePages = content.lecturePages;
        if (content.lectureLevels) target.lectureLevels = content.lectureLevels;
        if (content.levels) target.levels = content.levels;
        if (content.assessment) target.assessment = content.assessment;
      }
    }
  } catch (err) {
    console.warn('Could not load curriculum.json:', err);
  }

  applyEditorFontSize(getEditorFontSize());
  renderBackgroundDecor();
  if (!state.profile.ign) {
    onboardingModal.classList.remove('hidden');
  }
  centerWholeBoard();
  renderAll();
}

initApp();
