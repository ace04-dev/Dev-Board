const STORAGE_KEY = 'dev_board_local_v2';

export function createInitialState() {
  return {
    profile: {
      ign: '',
      startingNodeId: 'core_web',
    },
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
      profile: {
        ...createInitialState().profile,
        ...(parsed.profile ?? {}),
      },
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

export function exportStateFile(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dev-board-${state.profile.ign || 'save'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function openPrintableProblemBook(nodes) {
  const win = window.open('', '_blank');
  if (!win) return false;

  const nodesWithProblems = nodes.filter((n) => n.problems.length > 0);
  const sectionsHtml = nodesWithProblems
    .map(
      (node) => `
      <section class="node-section">
        <h2>${node.title}</h2>
        <p class="node-desc">${node.description}</p>
        ${node.problems
          .map(
            (p, idx) => `
          <div class="problem-card">
            <h3>${idx + 1}. ${p.title} <span>[Tier ${p.tier}]</span></h3>
            <p>${p.description}</p>
            <pre>${p.examples.join('\n')}</pre>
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
      <title>Dev Board — Problem Book</title>
      <style>
        body { font-family: Georgia, serif; max-width: 760px; margin: 36px auto; color: #1b1f1d; line-height: 1.5; }
        h1 { border-bottom: 2px solid #8fa895; padding-bottom: 8px; }
        .node-section { margin-top: 26px; page-break-inside: avoid; }
        .node-desc { color: #4d5952; font-style: italic; }
        .problem-card { border: 1px solid #d5ddd8; border-radius: 8px; padding: 12px 16px; margin: 12px 0; }
        pre { background: #f4f7f5; padding: 8px 10px; border-radius: 6px; font-size: 0.85rem; }
        @media print { .no-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="no-print" onclick="window.print()" style="padding:8px 14px;margin-bottom:16px;cursor:pointer;">Save as PDF / Print</button>
      <h1>Dev Board — Problem Compendium</h1>
      ${sectionsHtml}
    </body>
    </html>
  `);
  win.document.close();
  return true;
}
