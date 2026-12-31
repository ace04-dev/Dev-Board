function polar(angleDeg, radius) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * radius),
    y: Math.round(Math.sin(rad) * radius),
  };
}

// Strict concentric ring radii so every level forms a clean, balanced circle
const R1 = 300;
const R2 = 580;
const R3 = 860;

function node(id, title, shortLabel, angleDeg, radius, opts = {}) {
  const pos = radius === 0 ? { x: 0, y: 0 } : polar(angleDeg, radius);
  const defaultUnlock = radius === R1 || radius === 0 ? 0 : 1;
  return {
    id,
    title,
    shortLabel,
    x: pos.x,
    y: pos.y,
    requires: opts.requires ?? 'center',
    unlockLevel: opts.unlockLevel ?? defaultUnlock,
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
  // RING 0: CENTER (Dev IGN + Level of Mastery)
  // =========================================================================
  node('center', 'Dev Profile & Discipline Map', 'Dev IGN', 0, 0, {
    requires: null,
    kind: 'center',
    description: 'Your Developer Identity & Level of Mastery across all 8 disciplines.',
    lecture: `
      <h3>Welcome to Your Developer Destiny Board</h3>
      <p>Think of software engineering like building a city. No single person builds everything the same way—developers specialize in different <strong>Disciplines</strong>, represented by the 8 branches radiating from your IGN:</p>
      <ul>
        <li><strong>Web Development:</strong> Everything users see and click inside a browser (HTML + CSS + JS, Frameworks, PHP).</li>
        <li><strong>Backend Engineering:</strong> The invisible "kitchen" on a server that processes data, logins, and payments.</li>
        <li><strong>Data &amp; Databases:</strong> Digital filing cabinets (SQL, PostgreSQL) and fast search algorithms.</li>
        <li><strong>Game Development:</strong> Real-time worlds running 60+ frames per second (2D Canvas, Godot, Unity).</li>
        <li><strong>Systems &amp; Low-Level:</strong> Working close to the hardware—memory, pointers, C, C++, and Rust.</li>
        <li><strong>Linux &amp; OS:</strong> Mastering the terminal and operating system tools (<code>apt</code>, <code>xbps</code>, <code>pacman</code>).</li>
        <li><strong>DevOps &amp; Cloud:</strong> Version control (Git) and shipping apps reliably to the internet.</li>
        <li><strong>Mobile &amp; Desktop:</strong> Apps built for phones and computers (Kotlin, Tauri, PWAs).</li>
      </ul>
      <div class="lecture-callout"><strong>How to unlock outer rings:</strong> Click any Ring 1 branch (like <strong>Web Dev</strong>), read its Lecture, and pass its Quiz/Challenges to reach <strong>Level 1</strong>. That unlocks Ring 2, and Level 1 in Ring 2 unlocks Ring 3!</div>
    `,
  }),

  // =========================================================================
  // 1. WEB DEVELOPMENT (22.5 deg) — DEEP FOCUS BRANCH
  // =========================================================================
  node('web_dev', 'Web Development', 'Web Dev', 22.5, R1, {
    kind: 'class',
    description: 'How websites work—from the browser on your phone to servers on the internet.',
    lecture: `
      <h3>What Is Web Development? (Zero-Jargon Guide)</h3>
      <p>Every time you open a website—like YouTube, Google, or a local shop—your browser (the <strong>Client</strong>) sends a request over the internet to another computer (the <strong>Server</strong>). That server sends back files, and your browser turns them into the page you see.</p>

      <h3>The House Analogy: HTML, CSS, and JavaScript</h3>
      <p>Imagine building a house. You cannot build a livable house with just paint or just wires—you need three things working together:</p>
      <ul>
        <li><strong>HTML (The Bricks &amp; Walls):</strong> Gives the page its structure—headings, paragraphs, images, and buttons. Example: <code>&lt;button&gt;Buy Now&lt;/button&gt;</code>.</li>
        <li><strong>CSS (The Paint, Colors &amp; Layout):</strong> Makes it look good—sage green backgrounds, rounded corners, spacing, and mobile responsiveness.</li>
        <li><strong>JavaScript (The Electricity &amp; Doors):</strong> Makes it interactive—when you click "Buy Now", JavaScript updates the cart without reloading the whole page.</li>
      </ul>

      <h3>What About PHP and Frameworks?</h3>
      <ul>
        <li><strong>PHP (The Kitchen):</strong> Runs on the <em>server</em> before the page even reaches your browser. It fetches data (like your username) and builds custom HTML on the fly.</li>
        <li><strong>Frameworks (Pre-built Blueprints):</strong> Tools like <code>React</code>, <code>Svelte</code>, and <code>TypeScript</code> help teams build huge web apps faster without repeating boilerplate code.</li>
      </ul>
      <div class="lecture-callout"><strong>Goal for Level 1:</strong> Pass the 5-question quiz in the <strong>2. Quiz</strong> tab to reach Level 1 and unlock <strong>HTML+CSS+JS</strong> and <strong>Frameworks</strong>!</div>
    `,
    quizzes: [
      {
        id: 'q-web-1',
        title: 'Client vs Server',
        tier: 1,
        question: 'When you open a website in Chrome or Firefox, which role is your browser playing?',
        options: ['The Database', 'The Client (sending requests and displaying files)', 'The Router', 'The Compiler'],
        correctIndex: 1,
        explanation: 'Your browser is the Client: it requests files from a Server and renders them on your screen.',
      },
      {
        id: 'q-web-2',
        title: 'The House Analogy: HTML',
        tier: 1,
        question: 'In the house analogy from the lecture, what does HTML represent?',
        options: ['The paint and furniture', 'The electricity and moving doors', 'The bricks, walls, and structure', 'The kitchen stove'],
        correctIndex: 2,
        explanation: 'HTML provides the structural skeleton (headings, paragraphs, buttons) of every webpage.',
      },
      {
        id: 'q-web-3',
        title: 'The House Analogy: CSS',
        tier: 1,
        question: 'Which technology is responsible for colors, spacing, fonts, and layout on a webpage?',
        options: ['CSS', 'SQL', 'PHP', 'Linux'],
        correctIndex: 0,
        explanation: 'CSS (Cascading Style Sheets) controls the visual appearance and layout of HTML elements.',
      },
      {
        id: 'q-web-4',
        title: 'Interactive Behavior',
        tier: 1,
        question: 'If clicking a button updates a shopping cart count immediately without reloading the page, which language is doing that?',
        options: ['HTML', 'CSS', 'JavaScript', 'Markdown'],
        correctIndex: 2,
        explanation: 'JavaScript runs in the browser to handle clicks, logic, and live page updates.',
      },
      {
        id: 'q-web-5',
        title: 'Where PHP Runs',
        tier: 1,
        question: 'Unlike HTML, CSS, and JavaScript, where does PHP execute its code?',
        options: ['Only inside CSS stylesheets', 'On the Server before sending HTML to the browser', 'Inside the user’s GPU', 'Only on Android phones'],
        correctIndex: 1,
        explanation: 'PHP is a server-side language: it runs on the server and sends finished HTML to the browser.',
      },
    ],
  }),

  // Web Dev -> Ring 2
  node('core_web', 'Core Web (HTML + CSS + JS)', 'HTML+CSS+JS', 10, R2, {
    requires: 'web_dev',
    kind: 'group',
    description: 'HTML, CSS, and JavaScript unified together to build real web pages.',
    lecture: `
      <h3>How HTML, CSS, and JavaScript Work Together in Practice</h3>
      <p>In real projects, these three don't live in separate worlds—they talk to each other constantly:</p>
      <ul>
        <li><strong>Step 1 (HTML):</strong> You write a tag with a class or id: <code>&lt;div id="card" class="box"&gt;Hello&lt;/div&gt;</code>.</li>
        <li><strong>Step 2 (CSS):</strong> You style that class: <code>.box { padding: 16px; border-radius: 8px; }</code> and use <code>clamp(min, preferred, max)</code> so text scales smoothly on phones and laptops.</li>
        <li><strong>Step 3 (JavaScript):</strong> You grab the element and react to the user: <code>card.classList.toggle("active")</code> adds or removes a CSS class when clicked!</li>
      </ul>
      <div class="lecture-callout"><strong>Try both tabs:</strong> Pass the 5-question quiz AND try the 3 hands-on coding challenges (each has a free <strong>Syntax Refresher</strong> if you forget!). Reaching Level 1 unlocks <strong>PHP</strong> on Ring 3.</div>
    `,
    quizzes: [
      {
        id: 'q-cw-1',
        title: 'Semantic HTML Tags',
        tier: 1,
        question: 'Why do developers use semantic tags like <article> or <button> instead of <div> for everything?',
        options: [
          'Because <div> is deprecated',
          'They give clear meaning to screen readers, search engines, and browsers',
          'They automatically connect to a database',
          'They make files 10x smaller',
        ],
        correctIndex: 1,
        explanation: 'Semantic HTML describes what the content IS, improving accessibility and structure.',
      },
      {
        id: 'q-cw-2',
        title: 'CSS Class Selectors',
        tier: 1,
        question: 'In CSS, which symbol targets a class attribute like class="card"?',
        options: ['#card', '.card', '@card', '$card'],
        correctIndex: 1,
        explanation: 'A dot (.) selects a class (.card), while a hash (#) selects a unique id (#card).',
      },
      {
        id: 'q-cw-3',
        title: 'Responsive clamp()',
        tier: 1,
        question: 'What does CSS clamp(16px, 2vw, 24px) guarantee?',
        options: [
          'The size is always 2px',
          'The size scales with the screen, but never shrinks below 16px or grows past 24px',
          'It hides the element on mobile',
          'It locks the page scroll',
        ],
        correctIndex: 1,
        explanation: 'clamp(min, preferred, max) keeps sizing fluid while enforcing safe minimum and maximum bounds.',
      },
      {
        id: 'q-cw-4',
        title: 'Toggling Classes in JS',
        tier: 1,
        question: 'Which JavaScript method adds a class if it is missing and removes it if it is already there?',
        options: ['element.classList.toggle("active")', 'element.css.flip("active")', 'element.html.swap()', 'document.toggleClass()'],
        correctIndex: 0,
        explanation: 'classList.toggle() is the standard DOM method for switching a class on and off.',
      },
      {
        id: 'q-cw-5',
        title: 'Trimming User Input',
        tier: 1,
        question: 'Why do we call .trim() on text like "  Kael  " before rendering it into HTML?',
        options: [
          'To convert it to uppercase',
          'To remove accidental leading and trailing spaces',
          'To encrypt the string',
          'To delete all vowels',
        ],
        correctIndex: 1,
        explanation: '.trim() strips whitespace from the start and end of a string without altering the middle.',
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

  node('web_frameworks', 'Web Frameworks', 'Frameworks', 35, R2, {
    requires: 'web_dev',
    kind: 'group',
    description: 'Component-driven UI libraries and typed web tooling.',
    lecture: `
      <h3>Why Do Developers Use Web Frameworks?</h3>
      <p>Imagine building a tiny 1-page website—plain HTML, CSS, and JS is fast and simple. Now imagine building Discord or Spotify with hundreds of buttons, chat messages, and live notifications.</p>
      <ul>
        <li><strong>Components:</strong> Instead of copy-pasting the same card HTML 50 times, you create one reusable <code>&lt;UserCard /&gt;</code> component.</li>
        <li><strong>State-Driven UI:</strong> When data changes (e.g., a new message arrives), frameworks like <strong>React</strong> or <strong>Svelte</strong> automatically update only the exact part of the screen that changed.</li>
        <li><strong>TypeScript:</strong> Adds type checking to JavaScript so typos like <code>user.naem</code> are caught before you even run the code.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'q-fw-1',
        title: 'Why Components Exist',
        tier: 1,
        question: 'What is the main benefit of UI components in frameworks like React or Svelte?',
        options: [
          'They replace the need for internet access',
          'They let you build reusable, self-contained UI pieces instead of copy-pasting HTML',
          'They automatically host your website for free',
          'They delete unused CSS files from your hard drive',
        ],
        correctIndex: 1,
        explanation: 'Components package structure, logic, and styling into reusable building blocks.',
      },
      {
        id: 'q-fw-2',
        title: 'State-Driven Updates',
        tier: 1,
        question: 'In modern frameworks, what happens when your application state (data) updates?',
        options: [
          'The user must manually refresh the browser',
          'The framework automatically re-renders the affected UI parts',
          'All localStorage data is wiped',
          'The server restarts',
        ],
        correctIndex: 1,
        explanation: 'Frameworks bind UI to state so changes automatically sync to the screen.',
      },
      {
        id: 'q-fw-3',
        title: 'TypeScript Purpose',
        tier: 1,
        question: 'What problem does TypeScript solve compared to plain JavaScript?',
        options: [
          'It makes images load in 3D',
          'It catches type mismatches and property typos before the code runs',
          'It replaces HTML',
          'It compiles code into Linux kernels',
        ],
        correctIndex: 1,
        explanation: 'TypeScript adds static types on top of JavaScript to catch bugs early.',
      },
      {
        id: 'q-fw-4',
        title: 'Svelte vs React',
        tier: 1,
        question: 'How does Svelte keep apps lightweight on slower phones?',
        options: [
          'It compiles components into minimal vanilla JS at build time instead of shipping a heavy runtime',
          'It disables all animations',
          'It runs on PHP',
          'It only works on iPhones',
        ],
        correctIndex: 0,
        explanation: 'Svelte shifts work to compile time, producing tiny, fast DOM updates.',
      },
      {
        id: 'q-fw-5',
        title: 'When NOT to Use a Framework',
        tier: 1,
        question: 'When is plain HTML + CSS + JavaScript actually a better choice than a big framework?',
        options: [
          'For simple, lightweight tools or static sites where zero bloat matters',
          'Never—every single page requires React',
          'Only when writing SQL',
          'Only for 3D games',
        ],
        correctIndex: 0,
        explanation: 'Simple tools (like this very Dev Board!) are faster and easier to maintain with vanilla web standards.',
      },
    ],
  }),

  // Web Dev -> Ring 3 (r = 860, balanced around parents)
  node('web_php', 'PHP Web Branch', 'PHP', 6, R3, {
    requires: 'core_web',
    parentMastery: 'core_web',
    kind: 'spec',
    description: 'Server-rendered pages, forms, and classic PHP web apps.',
    lecture: `
      <h3>PHP: Dynamic HTML From the Server</h3>
      <p>With PHP, you can embed server logic directly inside an HTML template. When a user visits <code>profile.php</code>, the server runs the PHP code first and sends pure HTML back.</p>
      <ul>
        <li>Every variable starts with <code>$</code>: <code>$name = "Ace";</code>.</li>
        <li>You print values safely using <code>echo htmlspecialchars($name);</code> so attackers cannot inject malicious <code>&lt;script&gt;</code> tags (XSS).</li>
        <li>Forms use <code>$_POST</code> or <code>$_GET</code> to read what the user typed.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'q-php-1',
        title: 'PHP Variables',
        tier: 1,
        question: 'How must every variable name begin in PHP?',
        options: ['let ', 'var ', '$', '@'],
        correctIndex: 2,
        explanation: 'PHP variables always start with a dollar sign, like $username.',
      },
      {
        id: 'q-php-2',
        title: 'Preventing XSS',
        tier: 1,
        question: 'Which PHP function protects your site from XSS when printing user input?',
        options: ['htmlspecialchars()', 'json_encode()', 'trim()', 'explode()'],
        correctIndex: 0,
        explanation: 'htmlspecialchars() escapes < and > so browsers display text instead of running scripts.',
      },
      {
        id: 'q-php-3',
        title: 'Reading Form Submissions',
        tier: 1,
        question: 'Which superglobal array holds data submitted from a POST form in PHP?',
        options: ['$_FORM', '$_POST', '$_INPUT', '$_HTML'],
        correctIndex: 1,
        explanation: '$_POST contains key-value pairs sent via an HTTP POST request.',
      },
      {
        id: 'q-php-4',
        title: 'Outputting Text',
        tier: 1,
        question: 'Which keyword is most commonly used in PHP to output HTML/text to the response?',
        options: ['console.log', 'print_r', 'echo', 'return'],
        correctIndex: 2,
        explanation: 'echo outputs strings directly into the rendered HTML page.',
      },
      {
        id: 'q-php-5',
        title: 'Browser Inspection',
        tier: 1,
        question: 'If a user clicks "View Page Source" in their browser on a PHP site, what do they see?',
        options: [
          'Your raw PHP source code and database passwords',
          'Only the final HTML/CSS/JS output generated by the server',
          'A binary executable',
          'Nothing at all',
        ],
        correctIndex: 1,
        explanation: 'Because PHP executes on the server, the browser only ever receives the resulting HTML.',
      },
    ],
  }),
  node('fw_ts', 'TypeScript Spec', 'TypeScript', 24, R3, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Type-safe JavaScript for scalable frontends.',
    lecture: `
      <h3>TypeScript: JavaScript With Guardrails</h3>
      <p>TypeScript lets you define the exact shape of your data, like <code>interface User { name: string; rank?: string; }</code>, so your editor warns you immediately if you forget to handle a missing value.</p>
    `,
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
  node('fw_react', 'React Spec', 'React', 35, R3, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Hooks, immutable state, and component trees.',
    lecture: `
      <h3>React: Immutable State &amp; Hooks</h3>
      <p>In React, you never mutate an existing array with <code>items.push()</code>. Instead, you create a fresh copy like <code>[...items, newItem]</code> so React immediately knows something changed and updates the screen.</p>
    `,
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
  node('fw_svelte', 'Svelte Spec', 'Svelte', 46, R3, {
    requires: 'web_frameworks',
    parentMastery: 'web_frameworks',
    kind: 'spec',
    description: 'Compiled reactive UI with minimal runtime overhead.',
  }),

  // =========================================================================
  // 2. BACKEND ENGINEERING (67.5 deg)
  // =========================================================================
  node('backend', 'Backend Engineering', 'Backend', 67.5, R1, {
    kind: 'class',
    description: 'APIs, business logic, authentication, and server architecture.',
    lecture: `
      <h3>What Backend Engineering Does</h3>
      <p>If the Frontend is the dining room of a restaurant, the <strong>Backend</strong> is the kitchen: it checks permissions, talks to the database, and sends back clean JSON data.</p>
    `,
  }),
  node('back_langs', 'Backend Languages', 'Languages', 58, R2, {
    requires: 'backend',
    kind: 'group',
    description: 'Server-side languages and runtimes.',
  }),
  node('back_python', 'Python', 'Python', 54, R3, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Clean backend services with Python & FastAPI.',
  }),
  node('back_rust', 'Rust', 'Rust', 61, R3, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Memory-safe, blazing-fast servers with Axum/Actix.',
  }),
  node('back_node', 'Node.js', 'Node.js', 68, R3, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'JavaScript/TypeScript on the server.',
  }),
  node('back_go', 'Go', 'Go', 75, R3, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Simple, fast concurrent microservices.',
  }),
  node('back_csharp', 'C#', 'C#', 82, R3, {
    requires: 'back_langs',
    parentMastery: 'back_langs',
    kind: 'spec',
    description: 'Strongly-typed APIs with .NET.',
  }),
  node('back_apis', 'API & Servers', 'APIs', 82, R2, {
    requires: 'backend',
    kind: 'group',
    description: 'Routing, middleware, validation, and REST design.',
  }),
  node('api_fastify', 'Fastify / REST', 'Fastify', 90, R3, {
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
  // 3. DATA & DATABASES (112.5 deg)
  // =========================================================================
  node('data_db', 'Data & Databases', 'Data & DB', 112.5, R1, {
    kind: 'class',
    description: 'Storing, querying, and optimizing structured data.',
  }),
  node('data_sql', 'SQL & Relational', 'SQL', 104, R2, {
    requires: 'data_db',
    kind: 'group',
    description: 'Tables, joins, indexes, and aggregations.',
  }),
  node('data_pg', 'PostgreSQL', 'PostgreSQL', 104, R3, {
    requires: 'data_sql',
    parentMastery: 'data_sql',
    kind: 'spec',
    description: 'Production relational database with JSONB and indexing.',
  }),
  node('data_algo', 'Algorithms & Big-O', 'Algorithms', 122, R2, {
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
  // 4. GAME DEVELOPMENT (157.5 deg)
  // =========================================================================
  node('game_dev', 'Game Development', 'Game Dev', 157.5, R1, {
    kind: 'class',
    description: 'Real-time game loops, physics, rendering, and engines.',
    lecture: `
      <h3>How Games Work Under the Hood</h3>
      <p>Unlike normal websites that wait for clicks, games run a continuous <strong>Game Loop</strong> (usually 60 times per second): <code>Read Input → Update Positions (deltaTime) → Draw Frame</code>.</p>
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
        explanation: 'Multiplying by deltaTime ensures consistent movement on 60Hz and 144Hz monitors.',
      },
    ],
  }),
  node('game_2d', '2D Canvas & Physics', '2D / Canvas', 148, R2, {
    requires: 'game_dev',
    kind: 'group',
    description: 'AABB collision, frame timing, and 2D math.',
  }),
  node('game_engines', 'Game Engines', 'Engines', 168, R2, {
    requires: 'game_dev',
    kind: 'group',
    description: 'Dedicated 2D/3D engines and scene graphs.',
  }),
  node('game_godot', 'Godot (GDScript)', 'Godot', 160, R3, {
    requires: 'game_engines',
    parentMastery: 'game_engines',
    kind: 'spec',
    description: 'Lightweight open-source 2D/3D engine.',
  }),
  node('game_unity', 'Unity (C#)', 'Unity', 174, R3, {
    requires: 'game_engines',
    parentMastery: 'game_engines',
    kind: 'spec',
    description: 'Cross-platform C# game engine.',
  }),

  // =========================================================================
  // 5. SYSTEMS & LOW-LEVEL (202.5 deg)
  // =========================================================================
  node('systems', 'Systems & Low-Level', 'Systems', 202.5, R1, {
    kind: 'class',
    description: 'Memory management, pointers, C/C++, and Rust.',
  }),
  node('sys_c_cpp', 'C & C++', 'C / C++', 194, R2, {
    requires: 'systems',
    kind: 'group',
    description: 'Manual memory, pointers, structs, and raw speed.',
  }),
  node('sys_dsa', 'Memory & DSA', 'Memory/DSA', 212, R2, {
    requires: 'systems',
    kind: 'group',
    description: 'Stack vs. heap, linked lists, and bit operations.',
  }),

  // =========================================================================
  // 6. LINUX & TERMINAL (247.5 deg)
  // =========================================================================
  node('linux', 'Linux Mastery', 'Linux', 247.5, R1, {
    kind: 'class',
    description: 'Linux fundamentals, permissions, processes, and shell mastery.',
    lecture: `
      <h3>Linux Fundamentals</h3>
      <p>Linux powers most cloud servers and developer machines. Everything is organized under <code>/</code>.</p>
      <ul>
        <li><code>ls -la</code> — list all files including hidden ones and their permissions.</li>
        <li><code>chmod +x script.sh</code> — make a script executable.</li>
      </ul>
    `,
    quizzes: [
      {
        id: 'quiz-linux-perms',
        title: 'Linux File Permissions',
        tier: 1,
        question: 'Which command lists all files including hidden dotfiles and their permissions?',
        options: ['ls -la', 'cd --all', 'pwd -h', 'cat /etc'],
        correctIndex: 0,
        explanation: 'ls -l shows long format and -a includes hidden dotfiles.',
      },
      {
        id: 'quiz-linux-exec',
        title: 'Making Scripts Executable',
        tier: 1,
        question: 'How do you grant execute permission to deploy.sh?',
        options: ['run deploy.sh', 'chmod +x deploy.sh', 'apt exec deploy.sh', 'mkdir +x deploy.sh'],
        correctIndex: 1,
        explanation: 'chmod +x adds the executable bit.',
      },
    ],
  }),
  node('linux_terminal', 'Terminal Commands', 'Terminal', 247.5, R2, {
    requires: 'linux',
    kind: 'group',
    description: 'Pipes, grep, redirection, and package management.',
  }),
  node('linux_apt', 'Debian / Ubuntu (apt)', 'apt (Debian)', 236, R3, {
    requires: 'linux_terminal',
    parentMastery: 'linux_terminal',
    kind: 'spec',
    description: 'Package management on Debian, Ubuntu, and Mint.',
  }),
  node('linux_xbps', 'Void Linux (xbps)', 'xbps (Void)', 247.5, R3, {
    requires: 'linux_terminal',
    parentMastery: 'linux_terminal',
    kind: 'spec',
    description: 'Fast package management on Void Linux.',
  }),
  node('linux_pacman', 'Arch Linux (pacman)', 'pacman (Arch)', 259, R3, {
    requires: 'linux_terminal',
    parentMastery: 'linux_terminal',
    kind: 'spec',
    description: 'Rolling-release package management on Arch Linux.',
  }),

  // =========================================================================
  // 7. DEVOPS & CLOUD (292.5 deg)
  // =========================================================================
  node('devops', 'DevOps & Cloud', 'DevOps', 292.5, R1, {
    kind: 'class',
    description: 'Git workflows, containers, CI/CD, and shipping apps.',
  }),
  node('ops_git', 'Git & Version Control', 'Git', 284, R2, {
    requires: 'devops',
    kind: 'group',
    description: 'Commits, branches, pull requests, and collaboration.',
  }),
  node('ops_deploy', 'Docker & Edge Deploy', 'Deploy', 302, R2, {
    requires: 'devops',
    kind: 'group',
    description: 'Containers, GitHub Pages, and Cloudflare Pages.',
  }),

  // =========================================================================
  // 8. MOBILE & DESKTOP (337.5 deg)
  // =========================================================================
  node('mobile', 'Mobile & Desktop', 'Mobile', 337.5, R1, {
    kind: 'class',
    description: 'Fast native and lightweight cross-platform apps.',
  }),
  node('mob_native', 'Native Android (Kotlin)', 'Kotlin', 329, R2, {
    requires: 'mobile',
    kind: 'group',
    description: 'Fast native Android apps without heavy runtime overhead.',
  }),
  node('mob_tauri', 'Tauri (Rust) & PWA', 'Tauri / PWA', 347, R2, {
    requires: 'mobile',
    kind: 'group',
    description: 'Tiny Rust-backed desktop/mobile apps and installable PWAs.',
  }),
];
