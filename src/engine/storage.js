const STORAGE_KEY = 'destiny_board_dev_v1';

export function createInitialState() {
  return {
    nodeXp: {},
    solvedProblems: {},
    learningPoints: 3,
    lastLpDate: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return {
      ...createInitialState(),
      ...parsed,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

export function openPrintableProblemBook(nodes) {
  const win = window.open('', '_blank');
  if (!win) return false;

  const sectionsHtml = nodes
    .map(
      (node) => `
      <section class="node-section">
        <h2>${node.title} <small>(Unlocks at ${node.requires ? `${node.requires} Lv ${node.unlockLevel}` : 'Start'})</small></h2>
        <p class="node-desc">${node.description}</p>
        ${node.problems
          .map(
            (p, idx) => `
          <div class="problem-card">
            <h3>${idx + 1}. ${p.title} <span>[Tier ${p.tier}]</span></h3>
            <p>${p.description}</p>
            <pre>${p.examples.join('\n')}</pre>
            <p class="sig">Signature: <code>${p.fnName}(...)</code></p>
          </div>
        `
          )
          .join('')}
      </section>
    `
    )
    .join('');

  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Destiny Board for Devs — Problem Compendium</title>
      <style>
        body { font-family: Georgia, serif; max-width: 760px; margin: 36px auto; color: #1b1f1d; line-height: 1.5; }
        h1 { border-bottom: 2px solid #8fa895; padding-bottom: 8px; }
        .node-section { margin-top: 28px; page-break-inside: avoid; }
        .node-desc { color: #4d5952; font-style: italic; }
        .problem-card { border: 1px solid #d5ddd8; border-radius: 8px; padding: 12px 16px; margin: 12px 0; }
        .problem-card h3 { margin: 0 0 6px; font-size: 1rem; }
        .problem-card h3 span { color: #6e8574; font-weight: normal; font-size: 0.85rem; }
        pre { background: #f4f7f5; padding: 8px 10px; border-radius: 6px; font-size: 0.85rem; }
        .sig { font-size: 0.85rem; color: #4d5952; margin-bottom: 0; }
        @media print { .no-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="no-print" onclick="window.print()" style="padding:8px 14px;margin-bottom:16px;cursor:pointer;">Save as PDF / Print</button>
      <h1>Destiny Board for Devs — Problem Book</h1>
      <p>Solve these in the interactive Destiny Board runner to earn XP and unlock deeper skill nodes.</p>
      ${sectionsHtml}
    </body>
    </html>
  `);
  win.document.close();
  return true;
}
