function polar(angleDeg, radius) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * radius),
    y: Math.round(Math.sin(rad) * radius),
  };
}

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
    comingSoon: opts.comingSoon ?? false,
    kind: opts.kind ?? 'spec',
    parentMastery: opts.parentMastery ?? null,
    description: opts.description ?? '',
    lecture: opts.lecture ?? null,
    assessment: opts.assessment ?? null,
  };
}

export const BOARD_NODES = [
  // =========================================================================
  // RING 0: CENTER
  // =========================================================================
  node('center', 'Dev Profile & Discipline Map', 'Dev IGN', 0, 0, {
    requires: null,
    kind: 'center',
    description: 'Your Developer Identity & Level of Mastery across all 8 disciplines.',
    lecture: `
      <h3>Welcome to Your Developer Destiny Board</h3>
      <p>Every branch radiating from your name represents a real-world path in software:</p>
      <ul>
        <li><strong>Web Development:</strong> Everything you see and click in a browser, plus server pages like PHP.</li>
        <li><strong>Backend Engineering:</strong> Behind-the-scenes logic, logins, and data processing.</li>
        <li><strong>Data &amp; Databases:</strong> Digital filing cabinets (SQL) and fast search techniques.</li>
        <li><strong>Game Development:</strong> Real-time worlds, movement, and engines like Godot &amp; Unity.</li>
        <li><strong>Systems &amp; Low-Level:</strong> Working close to the hardware (C, C++, Rust).</li>
        <li><strong>Linux &amp; OS:</strong> Terminal commands and distro package managers (<code>apt</code>, <code>xbps</code>, <code>pacman</code>).</li>
        <li><strong>DevOps &amp; Cloud:</strong> Version control (Git) and putting apps online.</li>
        <li><strong>Mobile &amp; Desktop:</strong> Apps built for phones and computers (Kotlin, Tauri, PWAs).</li>
      </ul>
      <div class="lecture-callout"><strong>How to progress:</strong> Click <strong>Web Dev</strong>, read the Lecture, and complete its 2-Set Assessment to reach <strong>Level 1</strong> and unlock Ring 2!</div>
    `,
  }),

  // =========================================================================
  // 1. WEB DEVELOPMENT (22.5 deg)
  // =========================================================================
  node('web_dev', 'Web Development', 'Web Dev', 22.5, R1, {
    kind: 'class',
    description: 'How websites actually work, explained without confusing jargon.',
    lecture: `
      <h3>Think of a Website Like a Café</h3>
      <p>When you visit a website on your phone, it works a lot like walking into a café:</p>
      <ul>
        <li><strong>Your Phone / Browser is the Customer:</strong> You ask to see the menu, and you look at the food brought to your table.</li>
        <li><strong>The Server is the Kitchen:</strong> It sits somewhere else, prepares the page for you, and sends it to your screen.</li>
      </ul>

      <h3>The 3 Building Blocks on Your Screen</h3>
      <p>Every webpage you see is made from three partners working together:</p>
      <ul>
        <li><strong>HTML</strong> is the <em>skeleton</em>—it decides what things exist on the page (a title, a paragraph, a picture, or a button).</li>
        <li><strong>CSS</strong> is the <em>outfit &amp; decoration</em>—it picks the colors, font sizes, spacing, and where things sit on the screen.</li>
        <li><strong>JavaScript</strong> is the <em>action</em>—it makes things happen when you click a button, type in a search box, or toggle dark mode.</li>
      </ul>

      <h3>Where Do PHP and Frameworks Fit?</h3>
      <ul>
        <li><strong>PHP</strong> works inside the <em>kitchen</em> (on the server). Before the page reaches your phone, PHP can grab your username and write it straight into the page.</li>
        <li><strong>Frameworks</strong> (like React or Svelte) are like <em>pre-made LEGO kits</em> so developers don't have to build huge websites from scratch piece by piece.</li>
      </ul>
      <div class="lecture-callout"><strong>Ready?</strong> Open <strong>2. Assessment</strong>. You'll answer Set 1 (Multiple Choice) and Set 2 (Identification), then submit all at once!</div>
    `,
    assessment: {
      xpReward: 110,
      mcq: [
        {
          id: 'wd-m1',
          question: 'In the café comparison, which part prepares the webpage before sending it to your phone?',
          options: ['The Browser', 'The Server', 'The CSS file', 'The Monitor'],
          correctIndex: 1,
          explanation: 'The Server acts like the kitchen—it prepares and sends the webpage files to your browser.',
        },
        {
          id: 'wd-m2',
          question: 'You want a button on your page to turn sage green and have rounded corners. Which building block handles that?',
          options: ['HTML', 'CSS', 'JavaScript', 'PHP'],
          correctIndex: 1,
          explanation: 'CSS controls visual appearance—colors, fonts, spacing, and rounded corners.',
        },
        {
          id: 'wd-m3',
          question: 'When a user clicks "Add to Cart" and the counter changes from 0 to 1 without reloading the page, what made that happen?',
          options: ['HTML', 'CSS', 'JavaScript', 'A PDF file'],
          correctIndex: 2,
          explanation: 'JavaScript handles interactive actions and updates the page live when you click.',
        },
        {
          id: 'wd-m4',
          question: 'Why do teams use Frameworks on large websites like social networks?',
          options: [
            'Because browsers cannot read HTML anymore',
            'They provide reusable building blocks so huge apps stay organized',
            'They replace the need for an internet connection',
            'They turn websites into Linux distros',
          ],
          correctIndex: 1,
          explanation: 'Frameworks act like pre-made LEGO kits, helping teams reuse components instead of repeating code.',
        },
        {
          id: 'wd-m5',
          question: 'What is the main difference between JavaScript in the browser and PHP?',
          options: [
            'PHP runs on the server before the page arrives; browser JavaScript runs on your device',
            'PHP only changes font colors',
            'JavaScript only runs in the kitchen',
            'They are identical languages',
          ],
          correctIndex: 0,
          explanation: 'PHP runs on the server to build the page, while browser JavaScript runs on the user’s device for interactivity.',
        },
      ],
      identificationDirection: 'Answer with ONE word only (no spaces or special characters). Uppercase, lowercase, or camelCase are all accepted.',
      identification: [
        {
          id: 'wd-i1',
          question: 'Which building block acts as the skeleton that decides what headings, text, and buttons exist on a page?',
          acceptedAnswers: ['html'],
          explanation: 'HTML defines the structure and elements of every webpage.',
        },
        {
          id: 'wd-i2',
          question: 'In the café example, what do we call the customer’s app (like Chrome or Firefox) that displays the webpage?',
          acceptedAnswers: ['browser', 'client'],
          explanation: 'The browser (also called the client) requests and displays webpages.',
        },
        {
          id: 'wd-i3',
          question: 'Which building block handles the decoration—colors, spacing, and layout?',
          acceptedAnswers: ['css'],
          explanation: 'CSS (Cascading Style Sheets) styles the page.',
        },
        {
          id: 'wd-i4',
          question: 'Which language runs on the server ("kitchen") to prepare dynamic HTML before sending it?',
          acceptedAnswers: ['php'],
          explanation: 'PHP executes on the server before sending the finished HTML.',
        },
        {
          id: 'wd-i5',
          question: 'Which building block makes buttons react when you click them?',
          acceptedAnswers: ['javascript', 'js'],
          explanation: 'JavaScript brings interactivity to the page.',
        },
      ],
    },
  }),

  // Web Dev -> Ring 2: Core Web (HTML + CSS + JS) with 3-Set CodeChum-style Assessment!
  node('core_web', 'Core Web (HTML + CSS + JS)', 'HTML+CSS+JS', 10, R2, {
    requires: 'web_dev',
    kind: 'group',
    description: 'HTML, CSS, and JavaScript unified together in a 3-file web project.',
    lecture: `
      <h3>How the 3 Files Connect Together</h3>
      <p>When you build a real webpage, you usually keep three files side by side:</p>
      <ul>
        <li><code>index.html</code> — holds your elements, like <code>&lt;p id="msg"&gt;Waiting...&lt;/p&gt;</code> and <code>&lt;button id="btn"&gt;Click Me&lt;/button&gt;</code>.</li>
        <li><code>style.css</code> — targets elements by tag (<code>button</code>), class (<code>.card</code>), or ID (<code>#msg</code>) to style them.</li>
        <li><code>script.js</code> — finds an element using <code>document.getElementById('btn')</code> and listens for clicks with <code>addEventListener('click', ...)</code>.</li>
      </ul>
      <div class="lecture-callout"><strong>IDE Tip:</strong> In Set 3, you'll have 3 real file tabs (<code>index.html</code>, <code>style.css</code>, <code>script.js</code>) and a Live Preview window!</div>
    `,
    assessment: {
      xpReward: 130,
      mcq: [
        {
          id: 'cw-m1',
          question: 'In style.css, how do you target an element that has id="msg" in your HTML?',
          options: ['.msg', '#msg', '@msg', '$msg'],
          correctIndex: 1,
          explanation: 'A hash (#) targets an id (#msg), while a dot (.) targets a class.',
        },
        {
          id: 'cw-m2',
          question: 'Which JavaScript method finds <button id="btn"> from index.html?',
          options: [
            'document.getElementById("btn")',
            'css.find("#btn")',
            'html.grab("btn")',
            'window.button("btn")',
          ],
          correctIndex: 0,
          explanation: 'document.getElementById("btn") returns the element with id="btn".',
        },
        {
          id: 'cw-m3',
          question: 'How do you make a button run code when someone clicks it?',
          options: [
            'btn.onHover = ...',
            'btn.addEventListener("click", () => { ... })',
            'btn.css("click")',
            'html.click(btn)',
          ],
          correctIndex: 1,
          explanation: 'addEventListener("click", fn) runs fn every time the user clicks that element.',
        },
        {
          id: 'cw-m4',
          question: 'Which property safely changes the plain text inside <p id="msg">?',
          options: ['msg.textContent = "Done!"', 'msg.fontColor = "Done!"', 'msg.src = "Done!"', 'msg.href = "Done!"'],
          correctIndex: 0,
          explanation: 'textContent updates the text inside an element cleanly.',
        },
        {
          id: 'cw-m5',
          question: 'In a 3-file web project, which file holds the visual colors and padding?',
          options: ['index.html', 'style.css', 'script.js', 'readme.txt'],
          correctIndex: 1,
          explanation: 'style.css holds all visual styling rules.',
        },
      ],
      identificationDirection: 'Answer with ONE word only (no dots, hashes, or special characters). Case-insensitive.',
      identification: [
        {
          id: 'cw-i1',
          question: 'What is the standard filename for the main HTML page of a website?',
          acceptedAnswers: ['index', 'indexhtml'],
          explanation: 'index.html (or index) is the default entry HTML file.',
        },
        {
          id: 'cw-i2',
          question: 'Which event name do you pass to addEventListener when waiting for a mouse tap or press?',
          acceptedAnswers: ['click'],
          explanation: 'The "click" event fires when an element is clicked.',
        },
        {
          id: 'cw-i3',
          question: 'Which HTML attribute gives an element a unique name so getElementById can find it?',
          acceptedAnswers: ['id'],
          explanation: 'The id attribute uniquely identifies an element on the page.',
        },
        {
          id: 'cw-i4',
          question: 'Which JavaScript object represents the entire loaded webpage so you can search for elements?',
          acceptedAnswers: ['document'],
          explanation: 'The global document object represents the HTML page.',
        },
        {
          id: 'cw-i5',
          question: 'Which HTML tag creates a clickable button?',
          acceptedAnswers: ['button'],
          explanation: 'The <button> tag creates a clickable button.',
        },
      ],
      webChallenges: [
        {
          id: 'cw-prob-1',
          lockedLanguage: 'HTML + CSS + JavaScript (3-File Web Project)',
          title: 'Problem 1: Interactive Status Button',
          xpReward: 40,
          prompt:
            'Connect all 3 files: In index.html, keep <code>&lt;p id="status"&gt;Waiting&lt;/p&gt;</code> and <code>&lt;button id="goBtn"&gt;Activate&lt;/button&gt;</code>. In style.css, give <code>#goBtn</code> a custom background-color. In script.js, when <code>#goBtn</code> is clicked, change <code>#status</code> textContent to "Active!".',
          expectedOutput:
            'Clicking the styled "Activate" button updates the paragraph text from "Waiting" to "Active!".',
          files: {
            'index.html': `<div class="box">\n  <p id="status">Waiting</p>\n  <button id="goBtn">Activate</button>\n</div>`,
            'style.css': `.box {\n  font-family: sans-serif;\n  padding: 16px;\n}\n\n#goBtn {\n  padding: 8px 14px;\n  cursor: pointer;\n}`,
            'script.js': `const btn = document.getElementById('goBtn');\nconst statusEl = document.getElementById('status');\n\n// Add click listener to update statusEl.textContent to "Active!"\n`,
          },
          testLabels: [
            'Test #1: #status and #goBtn exist in index.html',
            'Test #2: #goBtn has a custom background-color in style.css',
            'Test #3: Clicking #goBtn updates #status to "Active!"',
          ],
        },
        {
          id: 'cw-prob-2',
          lockedLanguage: 'HTML + CSS + JavaScript (3-File Web Project)',
          title: 'Problem 2: Click Counter Card',
          xpReward: 45,
          prompt:
            'In index.html, keep <code>.profile-card</code> with <code>&lt;span id="count"&gt;0&lt;/span&gt;</code> and <code>&lt;button id="incBtn"&gt;+1&lt;/button&gt;</code>. In style.css, give <code>.profile-card</code> padding > 0px. In script.js, increment <code>#count</code> by 1 each time <code>#incBtn</code> is clicked.',
          expectedOutput:
            'Clicking "+1" twice updates the counter text from "0" to "2".',
          files: {
            'index.html': `<div class="profile-card">\n  <p>Clicks: <span id="count">0</span></p>\n  <button id="incBtn">+1</button>\n</div>`,
            'style.css': `.profile-card {\n  font-family: sans-serif;\n  border: 1px solid #ccc;\n}`,
            'script.js': `let total = 0;\nconst countEl = document.getElementById('count');\nconst incBtn = document.getElementById('incBtn');\n\n// Increment total and update countEl.textContent on click\n`,
          },
          testLabels: [
            'Test #1: .profile-card, #count, and #incBtn exist in index.html',
            'Test #2: .profile-card has padding > 0px in style.css',
            'Test #3: Clicking #incBtn twice updates #count to "2"',
          ],
        },
      ],
    },
  }),

  node('web_frameworks', 'Web Frameworks', 'Frameworks', 35, R2, {
    requires: 'web_dev',
    kind: 'group',
    description: 'Component-driven UI libraries and typed web tooling.',
    lecture: `
      <h3>Why Frameworks Exist</h3>
      <p>Plain HTML, CSS, and JS are great for small pages. When a site grows to hundreds of interactive parts, frameworks let you build reusable <strong>Components</strong> (like a custom card or navbar) and update the screen automatically whenever data changes.</p>
    `,
    assessment: {
      xpReward: 110,
      mcq: [
        {
          id: 'fw-m1',
          question: 'What is a UI Component?',
          options: [
            'A reusable building block combining structure and behavior',
            'A type of internet cable',
            'A database password',
            'A Linux terminal command',
          ],
          correctIndex: 0,
          explanation: 'Components let you reuse UI pieces instead of copy-pasting HTML.',
        },
        {
          id: 'fw-m2',
          question: 'What does TypeScript add to JavaScript?',
          options: ['3D graphics', 'Type checking to catch typos and wrong data shapes early', 'Server hosting', 'Audio playback'],
          correctIndex: 1,
          explanation: 'TypeScript catches type mistakes before your code runs.',
        },
        {
          id: 'fw-m3',
          question: 'How does Svelte keep apps fast on slower phones?',
          options: [
            'It compiles your components into tiny vanilla JS ahead of time',
            'It disables CSS',
            'It requires a gaming PC',
            'It runs on PHP',
          ],
          correctIndex: 0,
          explanation: 'Svelte compiles away the framework overhead at build time.',
        },
        {
          id: 'fw-m4',
          question: 'In React, what triggers the screen to update automatically?',
          options: ['Updating state', 'Renaming style.css', 'Restarting the browser', 'Adding comments'],
          correctIndex: 0,
          explanation: 'React re-renders components when their state changes.',
        },
        {
          id: 'fw-m5',
          question: 'When is plain HTML + CSS + JS better than a big framework?',
          options: [
            'For lightweight single-page tools where speed and simplicity matter',
            'Never',
            'Only for mobile games',
            'Only for SQL queries',
          ],
          correctIndex: 0,
          explanation: 'Simple tools load faster with zero framework overhead.',
        },
      ],
      identificationDirection: 'Answer with ONE word only (no special characters). Case-insensitive.',
      identification: [
        {
          id: 'fw-i1',
          question: 'What do we call a reusable UI building block in React or Svelte?',
          acceptedAnswers: ['component'],
          explanation: 'A component is a reusable UI unit.',
        },
        {
          id: 'fw-i2',
          question: 'Which Microsoft language adds static types on top of JavaScript?',
          acceptedAnswers: ['typescript', 'ts'],
          explanation: 'TypeScript adds static types to JS.',
        },
        {
          id: 'fw-i3',
          question: 'In React, what is the data called that triggers a UI re-render when updated?',
          acceptedAnswers: ['state'],
          explanation: 'Updating state triggers a re-render.',
        },
        {
          id: 'fw-i4',
          question: 'Which framework compiles components at build time instead of shipping a large runtime?',
          acceptedAnswers: ['svelte'],
          explanation: 'Svelte is a compiler-based UI framework.',
        },
        {
          id: 'fw-i5',
          question: 'Which Meta-created library popularized hooks and component-based UI?',
          acceptedAnswers: ['react'],
          explanation: 'React popularized hooks and component trees.',
        },
      ],
    },
  }),

  // Web Dev -> Ring 3
  node('web_php', 'PHP Web Branch', 'PHP', 6, R3, {
    requires: 'core_web',
    parentMastery: 'core_web',
    kind: 'spec',
    description: 'Server-rendered pages, forms, and classic PHP web apps.',
    lecture: `
      <h3>PHP: Server-Side Web Pages</h3>
      <p>PHP runs in the server ("kitchen") and prints HTML before the browser sees it. Variables start with <code>$</code>, and <code>htmlspecialchars()</code> keeps user text safe from script injection.</p>
    `,
    assessment: {
      xpReward: 110,
      mcq: [
        {
          id: 'php-m1',
          question: 'How does every variable name start in PHP?',
          options: ['let', 'var', '$', '@'],
          correctIndex: 2,
          explanation: 'PHP variables always start with $.',
        },
        {
          id: 'php-m2',
          question: 'Which function safely escapes user text before printing it in HTML?',
          options: ['htmlspecialchars()', 'json_encode()', 'trim()', 'strlen()'],
          correctIndex: 0,
          explanation: 'htmlspecialchars() prevents XSS by escaping < and >.',
        },
        {
          id: 'php-m3',
          question: 'Which superglobal holds data from an HTTP POST form?',
          options: ['$_FORM', '$_POST', '$_GET', '$_DATA'],
          correctIndex: 1,
          explanation: '$_POST stores POST form submissions.',
        },
        {
          id: 'php-m4',
          question: 'Which keyword outputs text/HTML in PHP?',
          options: ['echo', 'console', 'say', 'write'],
          correctIndex: 0,
          explanation: 'echo prints output to the HTML response.',
        },
        {
          id: 'php-m5',
          question: 'What does "View Page Source" show on a PHP website?',
          options: ['Raw PHP code', 'Only the final HTML/CSS/JS output', 'Server passwords', 'Nothing'],
          correctIndex: 1,
          explanation: 'PHP runs on the server, so browsers only receive HTML.',
        },
      ],
      identificationDirection: 'Answer with ONE word only (no $ or special characters). Case-insensitive.',
      identification: [
        {
          id: 'php-i1',
          question: 'Which PHP keyword prints text directly into the webpage?',
          acceptedAnswers: ['echo'],
          explanation: 'echo outputs text into the response.',
        },
        {
          id: 'php-i2',
          question: 'Where does PHP code execute: on the browser or the server?',
          acceptedAnswers: ['server'],
          explanation: 'PHP executes on the server.',
        },
        {
          id: 'php-i3',
          question: 'What security attack injects malicious <script> tags if you forget htmlspecialchars?',
          acceptedAnswers: ['xss'],
          explanation: 'XSS (Cross-Site Scripting) injects scripts into pages.',
        },
        {
          id: 'php-i4',
          question: 'Which HTTP method sends form data in $_POST?',
          acceptedAnswers: ['post'],
          explanation: 'POST sends form data in the request body.',
        },
        {
          id: 'php-i5',
          question: 'What file extension do PHP pages use?',
          acceptedAnswers: ['php'],
          explanation: 'PHP files end with .php.',
        },
      ],
    },
  }),
  node('fw_ts', 'TypeScript Spec', 'TypeScript', 24, R3, { requires: 'web_frameworks', parentMastery: 'web_frameworks', kind: 'spec', description: 'Type-safe JavaScript.' }),
  node('fw_react', 'React Spec', 'React', 35, R3, { requires: 'web_frameworks', parentMastery: 'web_frameworks', kind: 'spec', description: 'Hooks and component state.' }),
  node('fw_svelte', 'Svelte Spec', 'Svelte', 46, R3, { requires: 'web_frameworks', parentMastery: 'web_frameworks', kind: 'spec', description: 'Compiled reactive UI.' }),

  // =========================================================================
  // 2–8 OTHER RADIAL BRANCHES (Concentric R1=300, R2=580, R3=860)
  // =========================================================================
  node('backend', 'Backend Engineering', 'Backend', 67.5, R1, { kind: 'class', comingSoon: true, description: 'APIs, servers, and business logic.' }),
  node('back_langs', 'Backend Languages', 'Languages', 58, R2, { requires: 'backend', kind: 'group', description: 'Server-side languages.' }),
  node('back_python', 'Python', 'Python', 54, R3, { requires: 'back_langs', parentMastery: 'back_langs', kind: 'spec' }),
  node('back_rust', 'Rust', 'Rust', 61, R3, { requires: 'back_langs', parentMastery: 'back_langs', kind: 'spec' }),
  node('back_node', 'Node.js', 'Node.js', 68, R3, { requires: 'back_langs', parentMastery: 'back_langs', kind: 'spec' }),
  node('back_go', 'Go', 'Go', 75, R3, { requires: 'back_langs', parentMastery: 'back_langs', kind: 'spec' }),
  node('back_csharp', 'C#', 'C#', 82, R3, { requires: 'back_langs', parentMastery: 'back_langs', kind: 'spec' }),
  node('back_apis', 'API & Servers', 'APIs', 82, R2, { requires: 'backend', kind: 'group', description: 'REST APIs and routing.' }),
  node('api_fastify', 'Fastify / REST', 'Fastify', 90, R3, { requires: 'back_apis', parentMastery: 'back_apis', kind: 'spec' }),

  node('data_db', 'Data & Databases', 'Data & DB', 112.5, R1, { kind: 'class', comingSoon: true, description: 'SQL, storage, and algorithms.' }),
  node('data_sql', 'SQL & Relational', 'SQL', 104, R2, { requires: 'data_db', kind: 'group' }),
  node('data_pg', 'PostgreSQL', 'PostgreSQL', 104, R3, { requires: 'data_sql', parentMastery: 'data_sql', kind: 'spec' }),
  node('data_algo', 'Algorithms & Big-O', 'Algorithms', 122, R2, { requires: 'data_db', kind: 'group' }),

  node('game_dev', 'Game Development', 'Game Dev', 157.5, R1, { kind: 'class', comingSoon: true, description: 'Game loops, physics, and engines.' }),
  node('game_2d', '2D Canvas & Physics', '2D / Canvas', 148, R2, { requires: 'game_dev', kind: 'group' }),
  node('game_engines', 'Game Engines', 'Engines', 168, R2, { requires: 'game_dev', kind: 'group' }),
  node('game_godot', 'Godot (GDScript)', 'Godot', 160, R3, { requires: 'game_engines', parentMastery: 'game_engines', kind: 'spec' }),
  node('game_unity', 'Unity (C#)', 'Unity', 174, R3, { requires: 'game_engines', parentMastery: 'game_engines', kind: 'spec' }),

  node('systems', 'Systems & Low-Level', 'Systems', 202.5, R1, { kind: 'class', comingSoon: true, description: 'Memory, pointers, C/C++, and Rust.' }),
  node('sys_c_cpp', 'C & C++', 'C / C++', 194, R2, { requires: 'systems', kind: 'group' }),
  node('sys_dsa', 'Memory & DSA', 'Memory/DSA', 212, R2, { requires: 'systems', kind: 'group' }),

  node('linux', 'Linux Mastery', 'Linux', 247.5, R1, { kind: 'class', description: 'Linux fundamentals, file systems, and terminal mastery.' }),
  node('linux_terminal', 'Terminal Commands', 'Terminal', 238, R2, { requires: 'linux', kind: 'group', description: 'Pipes, grep, redirection, and package management.' }),
  node('linux_fs', 'File Systems & Permissions', 'File Systems', 257, R2, { requires: 'linux', kind: 'group', description: 'Linux directory hierarchy (/, /etc, /home, /var), chmod, chown, and mounts.' }),
  node('linux_apt', 'Debian / Ubuntu (apt)', 'apt (Debian)', 226, R3, { requires: 'linux_terminal', parentMastery: 'linux_terminal', kind: 'spec' }),
  node('linux_xbps', 'Void Linux (xbps & runit sv)', 'xbps (Void)', 238, R3, { requires: 'linux_terminal', parentMastery: 'linux_terminal', kind: 'spec', description: 'xbps package manager and runit service supervision (sv up/down/status).' }),
  node('linux_pacman', 'Arch Linux (pacman)', 'pacman (Arch)', 250, R3, { requires: 'linux_terminal', parentMastery: 'linux_terminal', kind: 'spec' }),

  node('devops', 'DevOps & Cloud', 'DevOps', 292.5, R1, { kind: 'class', comingSoon: true, description: 'Git workflows, containers, and shipping.' }),
  node('ops_git', 'Git & Version Control', 'Git', 284, R2, { requires: 'devops', kind: 'group' }),
  node('ops_deploy', 'Docker & Edge Deploy', 'Deploy', 302, R2, { requires: 'devops', kind: 'group' }),

  node('mobile', 'Mobile & Desktop', 'Mobile', 337.5, R1, { kind: 'class', comingSoon: true, description: 'Native mobile and lightweight cross-platform.' }),
  node('mob_native', 'Native Android (Kotlin)', 'Kotlin', 329, R2, { requires: 'mobile', kind: 'group' }),
  node('mob_tauri', 'Tauri (Rust) & PWA', 'Tauri / PWA', 347, R2, { requires: 'mobile', kind: 'group' }),
];
