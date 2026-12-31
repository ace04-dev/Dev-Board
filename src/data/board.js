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
    lecture: opts.lecture ?? null,
    quizzes: opts.quizzes ?? [],
    problems: opts.problems ?? [],
  };
}

export const BOARD_NODES = [
  // =========================================================================
  // RING 0: CENTER (Dev IGN + Level of Mastery + Software Engineering Map)
  // =========================================================================
  node('center', 'Dev Profile & Map', 'Dev IGN', 0, 0, {
    requires: null,
    kind: 'center',
    description: 'Your Developer Identity & Level of Mastery across all 8 disciplines.',
    lecture: `
      <h3>How Software Engineering Disciplines Are Classified</h3>
      <p>Every branch radiating from your IGN represents one of the <strong>8 Core Software Engineering Disciplines</strong>:</p>
      <ul>
        <li><strong>Web Development:</strong> Everything users see and interact with in a browser (HTML + CSS + JS, Frameworks, PHP).</li>
        <li><strong>Backend Engineering:</strong> Server-side logic, APIs, authentication, and business rules (Python, Rust, Node, Go, C#, Fastify).</li>
        <li><strong>Data &amp; Databases:</strong> Storing, querying, and optimizing information (SQL, PostgreSQL, Redis, Algorithms).</li>
        <li><strong>Game Development:</strong> Real-time loops, physics, rendering, and engines (2D Canvas, Godot, Unity, Unreal).</li>
        <li><strong>Systems &amp; Low-Level:</strong> Memory, pointers, OS internals, and high-performance code (C, C++, Rust).</li>
        <li><strong>Linux &amp; OS:</strong> Operating system mastery, terminal workflows, and distro package managers (<code>apt</code>, <code>xbps</code>, <code>pacman</code>).</li>
        <li><strong>DevOps &amp; Cloud:</strong> Version control, containers, CI/CD, and shipping apps to users (Git, Docker, Edge Deploy).</li>
        <li><strong>Mobile &amp; Desktop:</strong> Native and lightweight cross-platform apps (Kotlin, Swift, PWA, Tauri).</li>
      </ul>
      <div class="lecture-callout"><strong>How to progress:</strong> Click any branch, read the <strong>Lecture</strong> first, pass the <strong>Quiz</strong>, and solve <strong>Code Challenges</strong> to feed XP into your Destiny Board.</div>
    `,
  }),

  // =========================================================================
  // 1. WEB DEVELOPMENT (Top-Right, ~22 deg)
  // =========================================================================
  node('web_dev', 'Web Development', 'Web Dev', 22, 220, {
    kind: 'class',
    description: 'Building interactive websites, UIs, and web applications.',
    lecture: `
      <h3>Introduction to Web Development</h3>
      <p>Web Development is split into two connected worlds: what runs in the user's browser (<strong>Frontend</strong>) and what generates pages or handles requests on a server.</p>
      <ul>
        <li><strong>The Unified Core Trio (HTML + CSS + JS):</strong> You need all three together to build an actual webpage. <code>HTML</code> gives structure, <code>CSS</code> gives style and layout, and <code>JavaScript</code> adds interactivity.</li>
        <li><strong>Server-Rendered Web (PHP):</strong> Branches directly from Core Web to generate dynamic HTML on the server.</li>
        <li><strong>Frameworks:</strong> Tools like <code>TypeScript</code>, <code>React</code>, and <code>Svelte</code> help organize large, complex UIs into reusable components.</li>
      </ul>
      <div class="lecture-callout"><strong>Recommended path:</strong> Start with <strong>HTML+CSS+JS</strong> before branching into <strong>PHP</strong> or <strong>Frameworks</strong>.</div>
    `,
    quizzes: [
      {
        id: 'quiz-web-trio',
        title: 'The Core Web Trio',
        tier: 1,
        question: 'Which three technologies work together as the unified foundation of every webpage?',
        options: [
          'Python, SQL, and Docker',
          'HTML (structure), CSS (style), and JavaScript (behavior)',
          'C++, Rust, and Assembly',
          'Bash, Git, and YAML',
        ],
        correctIndex: 1,
        explanation: 'HTML defines the structure, CSS controls the visual presentation, and JavaScript handles logic and interactivity.',
      },
    ],
  }),
  node('core_web', 'Core Web (HTML + CSS + JS)', 'HTML+CSS+JS', 8, 430, {
    requires: 'web_dev',
    kind: 'group',
    description: 'HTML, CSS, and JavaScript unified together to build real web pages.',
    lecture: `
      <h3>Why HTML, CSS, and JavaScript Live Together</h3>
      <p>Instead of learning them in isolation, real web pages combine all three at once:</p>
      <ul>
        <li><strong>HTML</strong> creates semantic tags like <code>&lt;article&gt;</code>, <code>&lt;button&gt;</code>, and <code>&lt;input&gt;</code>.</li>
        <li><strong>CSS</strong> styles those tags with layout (<code>flex</code>, <code>grid</code>), responsive sizes (<code>clamp()</code>), and themes.</li>
        <li><strong>JavaScript</strong> listens for events (clicks, typing) and updates classes or DOM content dynamically.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'quiz-coreweb-dom',
        title: 'DOM & Classes',
        tier: 1,
        question: 'In JavaScript, which property/method cleanly toggles a CSS class on an HTML element?',
        options: ['element.style.toggle()', 'element.classList.toggle("active")', 'element.html.switch()', 'css.toggle(element)'],
        correctIndex: 1,
        explanation: 'element.classList.toggle("className") adds the class if missing and removes it if present.',
      },
    ],
    problems: [
      {
        id: 'web-tag-builder',
        title: 'Build Semantic Card HTML',
        tier: 1,
        fnName: 'buildCardHtml',
        refresher: 'Template literals use backticks: `<article class="card"><h2>${title.trim()}</h2><p>${body.trim()}</p></article>`.',
        description: 'Return `<article class="card"><h2>TITLE</h2><p>BODY</p></article>` with title and body trimmed.',
        examples: ['buildCardHtml(" Hello ", "World") -> "<article class=\\"card\\"><h2>Hello</h2><p>World</p></article>"'],
        starterCode: `function buildCardHtml(title, body) {\n  \n}`,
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
        refresher: 'Check `classes.includes(target)`. Use `.filter()` to remove, or `[...classes, target]` to add.',
        description: 'Given an array of CSS class names and a target class, remove it if present or add it if missing.',
        examples: ['toggleClass(["btn", "active"], "active") -> ["btn"]'],
        starterCode: `function toggleClass(classes, target) {\n  \n}`,
        tests: [
          { args: [['btn', 'active'], 'active'], expected: ['btn'] },
          { args: [['btn'], 'active'], expected: ['btn', 'active'] },
        ],
      },
    ],
  }),
  node('web_php', 'PHP Web Branch', 'PHP', -4, 645, {
    requires: 'core_web',
    unlockLevel: 1,
    parentMastery: 'core_web',
    kind: 'spec',
    description: 'Server-rendered pages, forms, and classic PHP web apps.',
    lecture: `
      <h3>PHP on the Web</h3>
      <p>PHP runs on the server and outputs HTML directly to the browser. It powers a massive portion of the web (WordPress, Laravel) and pairs naturally with HTML, CSS, and JS.</p>
      <ul>
        <li>Variables start with <code>$</code> (e.g., <code>$username = "Ace";</code>).</li>
        <li>Always sanitize user input with <code>htmlspecialchars()</code> to prevent XSS attacks.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'quiz-php-xss',
        title: 'PHP Output Safety',
        tier: 1,
        question: 'Which PHP function escapes HTML special characters before echoing user input into a page?',
        options: ['json_decode()', 'htmlspecialchars()', 'strlen()', 'array_push()'],
        correctIndex: 1,
        explanation: 'htmlspecialchars() converts characters like < and > into safe HTML entities to prevent XSS.',
      },
    ],
  }),
  node('web_frameworks', 'Web Frameworks', 'Frameworks', 34, 430, {
    requires: 'web_dev',
    kind: 'group',
    description: 'Component-driven UI libraries and typed web tooling.',
    lecture: `
      <h3>Why Developers Use Web Frameworks</h3>
      <p>Once an app has dozens of interactive views, updating the DOM manually gets messy. Frameworks let you describe <strong>UI as a function of state</strong>.</p>
    `,
  }),
  node('fw_ts', 'TypeScript', 'TypeScript', 22, 650, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Type-safe JavaScript that catches bugs before runtime.',
    problems: [
      {
        id: 'ts-safe-user',
        title: 'Safe Profile Formatter',
        tier: 2,
        fnName: 'formatProfile',
        refresher: 'Use nullish coalescing (`user.rank ?? "Unranked"`).',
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
  node('fw_react', 'React', 'React', 35, 665, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Component hooks, immutable state, and virtual DOM.',
    problems: [
      {
        id: 'react-immut-add',
        title: 'Immutable State Update',
        tier: 2,
        fnName: 'addTodoItem',
        refresher: 'Return a new array `[...items, { id, text, done: false }]`.',
        description: 'Return a new array with `{ id, text, done: false }` appended without mutating `items`.',
        examples: ['addTodoItem([], 1, "Study") -> [{ id: 1, text: "Study", done: false }]'],
        starterCode: `function addTodoItem(items, id, text) {\n  \n}`,
        tests: [{ args: [[], 1, 'Study'], expected: [{ id: 1, text: 'Study', done: false }] }],
      },
    ],
  }),
  node('fw_svelte', 'Svelte', 'Svelte', 48, 650, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Compiled reactive UI with minimal runtime overhead.',
  }),

  // =========================================================================
  // 2. BACKEND ENGINEERING (Right, ~72 deg)
  // =========================================================================
  node('backend', 'Backend Engineering', 'Backend', 72, 220, {
    kind: 'class',
    description: 'APIs, business logic, authentication, and server architecture.',
    lecture: `
      <h3>What Backend Engineering Actually Does</h3>
      <p>While the Frontend runs on the user's device, the <strong>Backend</strong> runs on a server you control. It validates requests, talks to databases, enforces security/auth, and returns structured data (usually JSON).</p>
    `,
  }),
  node('back_langs', 'Backend Languages', 'Languages', 62, 430, {
    requires: 'backend',
    kind: 'group',
    description: 'Server-side languages and runtimes.',
  }),
  node('back_python', 'Python Backend', 'Python', 54, 655, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Clean backend services with Python & FastAPI.',
  }),
  node('back_rust', 'Rust Backend', 'Rust', 64, 680, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Memory-safe, blazing-fast servers with Axum/Actix.',
  }),
  node('back_node', 'Node.js', 'Node.js', 74, 680, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'JavaScript/TypeScript on the server with event-driven I/O.',
  }),
  node('back_go', 'Go (Golang)', 'Go', 84, 655, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Simple, fast concurrent microservices.',
  }),
  node('back_csharp', 'C# / .NET', 'C#', 94, 635, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Strongly-typed enterprise APIs and game backends.',
  }),
  node('back_apis', 'API & Servers', 'APIs', 92, 430, {
    requires: 'backend',
    kind: 'group',
    description: 'Routing, middleware, validation, and REST design.',
  }),
  node('api_fastify', 'Fastify / REST APIs', 'Fastify', 105, 650, {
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
        refresher: 'Return `{ status, ok: status >= 200 && status < 400, message }`.',
        description: 'Given a status code and message, return `{ status, ok, message }`.',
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
  // 3. DATA & DATABASES (Bottom-Right, ~122 deg)
  // =========================================================================
  node('data_db', 'Data & Databases', 'Data & DB', 122, 220, {
    kind: 'class',
    description: 'Storing, querying, and optimizing structured data.',
  }),
  node('data_sql', 'SQL & Relational', 'SQL', 114, 430, {
    requires: 'data_db',
    kind: 'group',
    description: 'Tables, joins, indexes, and aggregations.',
  }),
  node('data_pg', 'PostgreSQL', 'PostgreSQL', 114, 650, {
    requires: 'data_sql',
    parentMastery: 'data_sql',
    kind: 'spec',
    description: 'Production relational database with JSONB and indexing.',
  }),
  node('data_algo', 'Algorithms & Big-O', 'Algorithms', 132, 430, {
    requires: 'data_db',
    kind: 'group',
    description: 'Searching, sorting, hash maps, and complexity.',
    problems: [
      {
        id: 'algo-two-sum',
        title: 'Two-Sum Lookup',
        tier: 2,
        fnName: 'twoSum',
        refresher: 'Use `const seen = new Map();` to store `num -> index`.',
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
  // 4. GAME DEVELOPMENT (Bottom, ~168 deg)
  // =========================================================================
  node('game_dev', 'Game Development', 'Game Dev', 168, 220, {
    kind: 'class',
    description: 'Real-time game loops, physics, rendering, and engines.',
    lecture: `
      <h3>How Games Work Under the Hood</h3>
      <p>Unlike normal websites that wait for clicks, games run a continuous <strong>Game Loop</strong> (usually 60 times per second): <code>Process Input → Update State (deltaTime) → Render Frame</code>.</p>
    `,
    quizzes: [
      {
        id: 'quiz-game-loop',
        title: 'The Game Loop',
        tier: 1,
        question: 'Why do games multiply movement speed by deltaTime (dt)?',
        options: [
          'To make graphics higher resolution',
          'So movement speed stays consistent regardless of frame rate (FPS)',
          'To connect to multiplayer servers',
          'To compress audio files',
        ],
        correctIndex: 1,
        explanation: 'Multiplying by deltaTime ensures a character moves the same distance per second on both 60Hz and 144Hz monitors.',
      },
    ],
  }),
  node('game_2d', '2D Canvas & Physics', '2D / Canvas', 156, 430, {
    requires: 'game_dev',
    kind: 'group',
    description: 'AABB collision, frame timing, and 2D math.',
    problems: [
      {
        id: 'game-aabb',
        title: 'AABB Hitbox Collision',
        tier: 2,
        fnName: 'boxesOverlap',
        refresher: 'Two boxes overlap when `a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y`.',
        description: 'Given two rectangles `{ x, y, w, h }`, return `true` if they overlap.',
        examples: ['boxesOverlap({x:0,y:0,w:10,h:10}, {x:5,y:5,w:10,h:10}) -> true'],
        starterCode: `function boxesOverlap(a, b) {\n  \n}`,
        tests: [
          { args: [{ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }], expected: true },
          { args: [{ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 10, h: 10 }], expected: false },
        ],
      },
    ],
  }),
  node('game_godot', 'Godot (GDScript)', 'Godot', 170, 650, {
    requires: 'game_dev',
    parentMastery: 'game_dev',
    kind: 'spec',
    description: 'Lightweight open-source 2D/3D engine with node scenes.',
  }),
  node('game_unity', 'Unity (C#)', 'Unity', 184, 650, {
    requires: 'game_dev',
    parentMastery: 'game_dev',
    kind: 'spec',
    description: 'Cross-platform C# game engine.',
  }),

  // =========================================================================
  // 5. SYSTEMS & LOW-LEVEL (Bottom-Left, ~215 deg)
  // =========================================================================
  node('systems', 'Systems & Low-Level', 'Systems', 215, 220, {
    kind: 'class',
    description: 'Memory management, pointers, C/C++, and Rust.',
  }),
  node('sys_c_cpp', 'C & C++', 'C / C++', 206, 430, {
    requires: 'systems',
    kind: 'group',
    description: 'Manual memory, pointers, structs, and raw speed.',
  }),
  node('sys_dsa', 'Memory & Data Structures', 'Memory/DSA', 226, 430, {
    requires: 'systems',
    kind: 'group',
    description: 'Stack vs. heap, linked lists, and bit operations.',
  }),

  // =========================================================================
  // 6. LINUX & TERMINAL (Left, ~262 deg) — Basics -> Terminal -> apt / xbps / pacman
  // =========================================================================
  node('linux', 'Linux Mastery', 'Linux', 262, 220, {
    kind: 'class',
    description: 'Linux fundamentals, permissions, processes, and shell mastery.',
    lecture: `
      <h3>Linux Fundamentals</h3>
      <p>Linux powers most cloud servers, containers, and developer workstations. Everything in Linux is organized under a single root directory <code>/</code>.</p>
      <ul>
        <li><code>pwd</code> — print current directory, <code>ls -la</code> — list all files &amp; permissions.</li>
        <li><code>cd</code> — change directory, <code>mkdir</code> — create folder, <code>rm -rf</code> — delete (use carefully!).</li>
        <li><code>chmod +x script.sh</code> — make a script executable.</li>
      </ul>
      <div class="lecture-callout"><strong>Next step:</strong> Reach Level 1 in Linux Mastery to unlock <strong>Terminal Commands</strong> and distro package managers (<code>apt</code>, <code>xbps</code>, <code>pacman</code>).</div>
    `,
    quizzes: [
      {
        id: 'quiz-linux-perms',
        title: 'Linux File Permissions',
        tier: 1,
        question: 'Which command lists all files including hidden dotfiles (starting with .) and their permissions?',
        options: ['ls -la', 'cd --all', 'pwd -h', 'cat /etc'],
        correctIndex: 0,
        explanation: 'ls -l shows long format (permissions, owner, size) and -a includes hidden files starting with a dot.',
      },
      {
        id: 'quiz-linux-exec',
        title: 'Making Scripts Executable',
        tier: 1,
        question: 'How do you grant execute permission to a shell script named deploy.sh?',
        options: ['run deploy.sh', 'chmod +x deploy.sh', 'apt exec deploy.sh', 'mkdir +x deploy.sh'],
        correctIndex: 1,
        explanation: 'chmod +x adds the executable bit so the script can be run directly with ./deploy.sh.',
      },
    ],
  }),
  node('linux_terminal', 'Terminal Commands', 'Terminal', 262, 430, {
    requires: 'linux',
    unlockLevel: 1,
    kind: 'group',
    description: 'Pipes, grep, redirection, and package management.',
    lecture: `
      <h3>Piping &amp; Package Managers</h3>
      <p>The Unix philosophy connects small tools using pipes (<code>|</code>): e.g., <code>ps aux | grep node</code> finds running Node processes.</p>
      <p>From here, branch into your favorite distro's package manager: <strong>Debian/Ubuntu (apt)</strong>, <strong>Void Linux (xbps)</strong>, or <strong>Arch Linux (pacman)</strong>.</p>
    `,
  }),
  node('linux_apt', 'Debian / Ubuntu (apt)', 'apt (Debian)', 246, 655, {
    requires: 'linux_terminal',
    parentMastery: 'linux_terminal',
    kind: 'spec',
    description: 'Package management on Debian, Ubuntu, and Mint.',
    lecture: `
      <h3>Using apt on Debian &amp; Ubuntu</h3>
      <ul>
        <li><code>sudo apt update</code> — refresh package index.</li>
        <li><code>sudo apt upgrade</code> — upgrade installed packages.</li>
        <li><code>sudo apt install git</code> — install a package.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'quiz-apt-install',
        title: 'Installing with apt',
        tier: 1,
        question: 'Which pair of commands updates your package list and installs curl on Debian/Ubuntu?',
        options: [
          'sudo apt update && sudo apt install curl',
          'sudo apt sync && sudo apt get curl',
          'pacman -Syu curl',
          'xbps-install -S curl',
        ],
        correctIndex: 0,
        explanation: 'apt update refreshes the local package index, and apt install <pkg> installs the package.',
      },
    ],
  }),
  node('linux_xbps', 'Void Linux (xbps)', 'xbps (Void)', 262, 675, {
    requires: 'linux_terminal',
    parentMastery: 'linux_terminal',
    kind: 'spec',
    description: 'Fast binary/source package management on Void Linux.',
    lecture: `
      <h3>Using xbps on Void Linux</h3>
      <ul>
        <li><code>sudo xbps-install -Su</code> — sync repos and update system.</li>
        <li><code>sudo xbps-install -S neovim</code> — install a package.</li>
        <li><code>xbps-query -Rs keyword</code> — search for packages.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'quiz-xbps-sync',
        title: 'Sync & Update in Void',
        tier: 1,
        question: 'Which command syncs remote repositories and updates all packages on Void Linux?',
        options: ['xbps-remove -Su', 'sudo xbps-install -Su', 'sudo apt upgrade', 'xbps-query -u'],
        correctIndex: 1,
        explanation: 'xbps-install -S syncs repository indexes and -u performs a system update.',
      },
    ],
  }),
  node('linux_pacman', 'Arch Linux (pacman)', 'pacman (Arch)', 278, 655, {
    requires: 'linux_terminal',
    parentMastery: 'linux_terminal',
    kind: 'spec',
    description: 'Rolling-release package management on Arch Linux.',
    lecture: `
      <h3>Using pacman on Arch Linux</h3>
      <ul>
        <li><code>sudo pacman -Syu</code> — full system sync and upgrade.</li>
        <li><code>sudo pacman -S firefox</code> — install a package.</li>
        <li><code>pacman -Ss keyword</code> — search repositories.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'quiz-pacman-syu',
        title: 'Arch System Upgrade',
        tier: 1,
        question: 'What does `sudo pacman -Syu` do on Arch Linux?',
        options: [
          'Removes unused packages',
          'Syncs package databases and upgrades all installed packages',
          'Searches for orphan files',
          'Rebuilds the Linux kernel',
        ],
        correctIndex: 1,
        explanation: '-S (sync), -y (refresh package database), -u (sysupgrade).',
      },
    ],
  }),

  // =========================================================================
  // 7. DEVOPS & CLOUD (Top-Left, ~305 deg)
  // =========================================================================
  node('devops', 'DevOps & Cloud', 'DevOps', 305, 220, {
    kind: 'class',
    description: 'Git workflows, containers, CI/CD, and shipping apps.',
  }),
  node('ops_git', 'Git & Version Control', 'Git', 298, 430, {
    requires: 'devops',
    kind: 'group',
    description: 'Commits, branches, pull requests, and collaboration.',
  }),
  node('ops_deploy', 'Docker & Edge Deploy', 'Deploy', 316, 430, {
    requires: 'devops',
    kind: 'group',
    description: 'Containers, GitHub Pages, and Cloudflare Pages.',
  }),

  // =========================================================================
  // 8. MOBILE & DESKTOP (Top-Left-Center, ~342 deg)
  // =========================================================================
  node('mobile', 'Mobile & Desktop', 'Mobile', 342, 220, {
    kind: 'class',
    description: 'Fast native and lightweight cross-platform apps.',
  }),
  node('mob_native', 'Native Android (Kotlin)', 'Kotlin', 334, 430, {
    requires: 'mobile',
    kind: 'group',
    description: 'Fast native Android apps without heavy runtime overhead.',
  }),
  node('mob_tauri', 'Tauri (Rust) & PWA', 'Tauri / PWA', 352, 430, {
    requires: 'mobile',
    kind: 'group',
    description: 'Tiny Rust-backed desktop/mobile apps and installable PWAs.',
  }),
];
