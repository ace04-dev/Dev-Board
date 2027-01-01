const STORAGE_KEY = 'dev_board_local_v3';

export function createInitialState() {
  return {
    profile: {
      ign: '',
      startingNodeId: 'web_dev',
    },
    nodeXp: {},
    solvedProblems: {},
    solvedQuestions: {}, // Per-question anti-abuse map: { [questionId]: true }
    codeWorkspaces: {}, // Per-problem virtual folders: { [problemId]: { filename: content } }
    sandboxFiles: {
      'index.html':
        '<!DOCTYPE html>\n<html>\n\n<head>\n  <title>My Sandbox</title>\n</head>\n\n<body>\n  <h1 id="title">Hello Playground!</h1>\n\n  <button id="btn">Click Me</button>\n</body>\n\n</html>',
      'style.css':
        'body {\n  background-color: #141716;\n  color: #e7ede9;\n  font-family: sans-serif;\n  padding: 32px;\n}\n\nbutton {\n  background-color: #8fa895;\n  color: #111513;\n  border: none;\n  padding: 10px 16px;\n  border-radius: 8px;\n  cursor: pointer;\n}\n',
      'script.js':
        'const btn = document.getElementById("btn");\nconst title = document.getElementById("title");\n\nbtn.addEventListener("click", () => {\n  title.textContent = "It works!";\n});\n',
    },
    settings: {
      webRunMode: 'floating', // 'floating' | 'tab'
      editorFontSize: 14,
    },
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
      settings: {
        ...createInitialState().settings,
        ...(parsed.settings ?? {}),
      },
      sandboxFiles: parsed.sandboxFiles ?? createInitialState().sandboxFiles,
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

  const nodesWithContent = nodes.filter((n) => n.assessment);
  const sectionsHtml = nodesWithContent
    .map(
      (node) => `
      <section class="node-section">
        <h2>${node.title}</h2>
        <p class="node-desc">${node.description}</p>
        ${node.assessment.mcq
          .map(
            (q, idx) => `
          <div class="problem-card">
            <h3>MCQ ${idx + 1}: ${q.question}</h3>
            <pre>${q.options.map((o, i) => `${i + 1}. ${o}`).join('\n')}</pre>
          </div>
        `
          )
          .join('')}
        ${node.assessment.identification
          .map(
            (q, idx) => `
          <div class="problem-card">
            <h3>Identification ${idx + 1}: ${q.question}</h3>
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
