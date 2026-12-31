// Polar helper: angle in degrees (0 = top, clockwise), radius in SVG units.
function polar(angleDeg, radius) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * radius),
    y: Math.round(Math.sin(rad) * radius),
  };
}

function node(id, title, shortLabel, angleDeg, radius, opts = {}) {
  const pos = radius === 0 ? { x: 0, y: 0 } : polar(angleDeg, radius);
  return {
    id,
    title,
    shortLabel,
    x: pos.x,
    y: pos.y,
    requires: opts.requires ?? 'center',
    unlockLevel: opts.unlockLevel ?? 0,
    kind: opts.kind ?? 'spec', // 'center' | 'class' | 'group' | 'spec'
    parentMastery: opts.parentMastery ?? null,
    description: opts.description ?? '',
    problems: opts.problems ?? [],
  };
}

export const BOARD_NODES = [
  // RING 0: Center (Dev IGN + Level of Mastery)
  node('center', 'Dev Profile', 'Dev IGN', 0, 0, {
    requires: null,
    kind: 'center',
    description: 'Your Developer Identity & total Level of Mastery across all branches.',
  }),

  // =========================================================================
  // 1. WEB DEVELOPMENT (Top-Right, ~30 deg)
  // =========================================================================
  node('web_dev', 'Web Development', 'Web Dev', 30, 175, {
    kind: 'class',
    description: 'Building interactive websites and web applications.',
  }),
  node('core_web', 'Core Web (HTML + CSS + JS)', 'HTML+CSS+JS', 10, 340, {
    requires: 'web_dev',
    kind: 'group',
    description: 'HTML, CSS, and JavaScript unified together to build real web pages.',
    problems: [
      {
        id: 'web-tag-builder',
        title: 'Build Semantic Card HTML',
        tier: 1,
        fnName: 'buildCardHtml',
        refresher: 'Template literals use backticks: `<div class="card"><h2>${title}</h2></div>`.',
        description:
          'Return an HTML string `<article class="card"><h2>TITLE</h2><p>BODY</p></article>` with title and body trimmed.',
        examples: ['buildCardHtml(" Hello ", "World") -> "<article class=\\"card\\"><h2>Hello</h2><p>World</p></article>"'],
        starterCode: `function buildCardHtml(title, body) {\n  // Combine HTML structure with trimmed values\n  \n}`,
        tests: [
          { args: [' Hello ', 'World'], expected: '<article class="card"><h2>Hello</h2><p>World</p></article>' },
          { args: ['News', ' Update '], expected: '<article class="card"><h2>News</h2><p>Update</p></article>' },
        ],
      },
      {
        id: 'web-css-clamp',
        title: 'Responsive CSS Clamp',
        tier: 1,
        fnName: 'cssClamp',
        refresher: 'Return a CSS string like `clamp(16px, 2vw, 24px)`.',
        description: 'Given minPx, vw, maxPx numbers, return the valid CSS clamp() string.',
        examples: ['cssClamp(16, 2, 24) -> "clamp(16px, 2vw, 24px)"'],
        starterCode: `function cssClamp(minPx, vw, maxPx) {\n  \n}`,
        tests: [
          { args: [16, 2, 24], expected: 'clamp(16px, 2vw, 24px)' },
          { args: [12, 1.5, 20], expected: 'clamp(12px, 1.5vw, 20px)' },
        ],
      },
      {
        id: 'web-dom-toggle',
        title: 'Toggle Active Class List',
        tier: 2,
        fnName: 'toggleClass',
        refresher: 'Check `arr.includes(cls)`. Use `.filter()` to remove, or `[...arr, cls]` to add.',
        description:
          'Given an array of CSS class names and a className, remove it if present or add it if missing, returning a new array.',
        examples: ['toggleClass(["btn", "active"], "active") -> ["btn"]', 'toggleClass(["btn"], "active") -> ["btn", "active"]'],
        starterCode: `function toggleClass(classes, target) {\n  \n}`,
        tests: [
          { args: [['btn', 'active'], 'active'], expected: ['btn'] },
          { args: [['btn'], 'active'], expected: ['btn', 'active'] },
        ],
      },
    ],
  }),
  node('web_php', 'PHP Web Branch', 'PHP', -14, 495, {
    requires: 'core_web',
    unlockLevel: 1,
    parentMastery: 'core_web',
    kind: 'spec',
    description: 'Server-rendered pages, forms, and classic PHP web apps.',
  }),
  node('web_frameworks', 'Web Frameworks', 'Frameworks', 52, 340, {
    requires: 'web_dev',
    kind: 'group',
    description: 'Component-driven UI libraries and typed web tooling.',
  }),
  node('fw_ts', 'TypeScript Spec', 'TypeScript', 38, 505, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Type-safe JavaScript for scalable frontends.',
    problems: [
      {
        id: 'ts-safe-user',
        title: 'Safe Profile Formatter',
        tier: 2,
        fnName: 'formatProfile',
        refresher: 'Use nullish coalescing (`value ?? fallback`) to handle null/undefined safely.',
        description: 'Given `{ name, rank }` where `rank` may be null/undefined, return `"name (Unranked)"` or `"name (rank)"`.',
        examples: ['formatProfile({ name: "Ace", rank: null }) -> "Ace (Unranked)"'],
        starterCode: `function formatProfile(user) {\n  \n}`,
        tests: [
          { args: [{ name: 'Ace', rank: null }], expected: 'Ace (Unranked)' },
          { args: [{ name: 'Lyra', rank: 'Gold' }], expected: 'Lyra (Gold)' },
        ],
      },
    ],
  }),
  node('fw_react', 'React Spec', 'React', 56, 520, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Hooks, state updates, and declarative UI.',
    problems: [
      {
        id: 'react-immut-add',
        title: 'Immutable State Update',
        tier: 2,
        fnName: 'addTodoItem',
        refresher: 'Never mutate React state directly—return a new array `[...items, newItem]`.',
        description: 'Return a new array with `{ id, text, done: false }` appended without mutating `items`.',
        examples: ['addTodoItem([], 1, "Study") -> [{ id: 1, text: "Study", done: false }]'],
        starterCode: `function addTodoItem(items, id, text) {\n  \n}`,
        tests: [
          { args: [[], 1, 'Study'], expected: [{ id: 1, text: 'Study', done: false }] },
        ],
      },
    ],
  }),
  node('fw_svelte', 'Svelte Spec', 'Svelte', 74, 505, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Lightweight compiled components with minimal runtime.',
  }),

  // =========================================================================
  // 2. BACKEND ENGINEERING (Right, ~105 deg)
  // =========================================================================
  node('backend', 'Backend Engineering', 'Backend', 105, 175, {
    kind: 'class',
    description: 'APIs, business logic, authentication, and server architecture.',
  }),
  node('back_langs', 'Backend Languages', 'Languages', 92, 340, {
    requires: 'backend',
    kind: 'group',
    description: 'Server-side languages and runtimes.',
  }),
  node('back_python', 'Python Backend', 'Python', 86, 510, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Clean backend services with Python & FastAPI.',
  }),
  node('back_rust', 'Rust Backend', 'Rust', 104, 520, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Memory-safe, blazing-fast servers with Axum/Actix.',
  }),
  node('back_apis', 'API & Servers', 'APIs', 124, 340, {
    requires: 'backend',
    kind: 'group',
    description: 'Routing, middleware, validation, and REST design.',
  }),
  node('api_fastify', 'Fastify / Node APIs', 'Fastify', 126, 515, {
    requires: 'back_apis',
    parentMastery: 'back_apis',
    kind: 'spec',
    description: 'High-throughput JSON APIs and schema validation.',
    problems: [
      {
        id: 'api-status-router',
        title: 'HTTP Status Mapper',
        tier: 1,
        fnName: 'httpResponse',
        refresher: 'Return `{ status, ok: status < 400, message }`.',
        description: 'Given a status code and message, return `{ status, ok, message }` where `ok` is true if `status >= 200 && status < 400`.',
        examples: ['httpResponse(200, "OK") -> { status: 200, ok: true, message: "OK" }'],
        starterCode: `function httpResponse(status, message) {\n  \n}`,
        tests: [
          { args: [200, 'OK'], expected: { status: 200, ok: true, message: 'OK' } },
          { args: [404, 'Not Found'], expected: { status: 404, ok: false, message: 'Not Found' } },
        ],
      },
    ],
  }),

  // =========================================================================
  // 3. DATA & DATABASES (Bottom-Right, ~165 deg)
  // =========================================================================
  node('data_db', 'Data & Databases', 'Data & DB', 165, 175, {
    kind: 'class',
    description: 'Storing, querying, and analyzing structured data.',
  }),
  node('data_sql', 'SQL & Relational', 'SQL', 155, 345, {
    requires: 'data_db',
    kind: 'group',
    description: 'Tables, joins, indexes, and aggregations.',
  }),
  node('data_algo', 'Algorithms & Big-O', 'Algorithms', 180, 345, {
    requires: 'data_db',
    kind: 'group',
    description: 'Searching, sorting, hash maps, and complexity.',
    problems: [
      {
        id: 'algo-two-sum',
        title: 'Two-Sum Lookup',
        tier: 2,
        fnName: 'twoSum',
        refresher: 'Use `const seen = new Map();` to store `num -> index` in O(n) time.',
        description: 'Return `[i, j]` indices of the two numbers in `nums` that add up to `target`.',
        examples: ['twoSum([2, 7, 11, 15], 9) -> [0, 1]'],
        starterCode: `function twoSum(nums, target) {\n  \n}`,
        tests: [
          { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
          { args: [[3, 2, 4], 6], expected: [1, 2] },
        ],
      },
    ],
  }),

  // =========================================================================
  // 4. SYSTEMS & LOW-LEVEL (Bottom-Left, ~225 deg)
  // =========================================================================
  node('systems', 'Systems & Low-Level', 'Systems', 225, 175, {
    kind: 'class',
    description: 'Understanding memory, pointers, C/C++, and Rust.',
  }),
  node('sys_c_cpp', 'C & C++', 'C / C++', 212, 345, {
    requires: 'systems',
    kind: 'group',
    description: 'Manual memory, pointers, and low-level control.',
  }),
  node('sys_dsa', 'Memory & Data Structures', 'Memory/DSA', 240, 345, {
    requires: 'systems',
    kind: 'group',
    description: 'Stacks, queues, trees, and bit-level thinking.',
  }),

  // =========================================================================
  // 5. MOBILE & DESKTOP (Left, ~280 deg)
  // =========================================================================
  node('mobile', 'Mobile & Desktop', 'Mobile', 280, 175, {
    kind: 'class',
    description: 'Fast, lightweight native and cross-platform apps.',
  }),
  node('mob_native', 'Native Android (Kotlin)', 'Kotlin', 268, 345, {
    requires: 'mobile',
    kind: 'group',
    description: 'Fast native Android apps without heavy runtime overhead.',
  }),
  node('mob_tauri', 'Tauri & PWA', 'Tauri / PWA', 295, 345, {
    requires: 'mobile',
    kind: 'group',
    description: 'Rust-backed Tauri apps and installable PWAs.',
  }),

  // =========================================================================
  // 6. DEVOPS & TOOLING (Top-Left, ~330 deg)
  // =========================================================================
  node('devops', 'DevOps & Tooling', 'DevOps', 330, 175, {
    kind: 'class',
    description: 'Git workflows, Linux shell, containers, and shipping.',
  }),
  node('ops_git', 'Git & Linux CLI', 'Git / CLI', 318, 345, {
    requires: 'devops',
    kind: 'group',
    description: 'Branches, commits, SSH, and shell productivity.',
  }),
  node('ops_deploy', 'Free Edge Deployment', 'Deploy', 344, 345, {
    requires: 'devops',
    kind: 'group',
    description: 'GitHub Pages, Cloudflare Pages, and CI/CD.',
  }),
];
