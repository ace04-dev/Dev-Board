const SQL_JS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3';
const WANDBOX_COMPILE_URL = 'https://wandbox.org/api/compile.json';

export const PISTON_RUNTIMES = {
  py: { compiler: 'cpython-3.15.2', label: 'Python 3.15' },
  rs: { compiler: 'rust-1.100.0', label: 'Rust 1.100' },
  c: { compiler: 'gcc-13.2.0-c', label: 'C (GCC 13.2)' },
  cpp: { compiler: 'gcc-13.2.0', label: 'C++ (G++ 13.2)' },
  cc: { compiler: 'gcc-13.2.0', label: 'C++ (G++ 13.2)' },
  php: { compiler: 'php-8.3.12', label: 'PHP 8.3' },
};

export const STARTER_SNIPPETS = {
  py: 'name = "Ace"\nprint(f"Hello from Python, {name}!")\n',
  rs: 'fn main() {\n    println!("Hello from Rust!");\n}\n',
  c: '#include <stdio.h>\n\nint main() {\n    printf("Hello from C!\\n");\n    return 0;\n}\n',
  cpp: '#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}\n',
  php: '<?php\n$name = "Ace";\necho "Hello from PHP, $name!\\n";\n',
  sql: 'CREATE TABLE quests (id INTEGER PRIMARY KEY, title TEXT, xp INTEGER);\nINSERT INTO quests (title, xp) VALUES (\'Learn SQL\', 100), (\'Build Dev Board\', 250);\n\nSELECT * FROM quests;\n',
};

let sqlInitPromise = null;

function loadSqlJs() {
  if (sqlInitPromise) return sqlInitPromise;
  sqlInitPromise = new Promise((resolve, reject) => {
    if (window.initSqlJs) {
      window
        .initSqlJs({ locateFile: (file) => `${SQL_JS_CDN}/${file}` })
        .then(resolve)
        .catch(reject);
      return;
    }
    const script = document.createElement('script');
    script.src = `${SQL_JS_CDN}/sql-wasm.js`;
    script.onload = () => {
      window
        .initSqlJs({ locateFile: (file) => `${SQL_JS_CDN}/${file}` })
        .then(resolve)
        .catch(reject);
    };
    script.onerror = () => reject(new Error('Failed to load sql.js WASM from CDN.'));
    document.head.appendChild(script);
  });
  return sqlInitPromise;
}

export async function runSqlWasm(sqlCode) {
  try {
    const SQL = await loadSqlJs();
    const db = new SQL.Database();
    const results = db.exec(sqlCode);
    db.close();

    if (results.length === 0) {
      return 'SQL executed cleanly (0 result rows returned).';
    }

    return results
      .map((res, idx) => {
        const header = res.columns.join(' | ');
        const sep = res.columns.map((c) => '-'.repeat(Math.max(3, c.length))).join('-+-');
        const rows = res.values.map((row) => row.map((v) => String(v ?? 'NULL')).join(' | '));
        return `[Result #${idx + 1} · ${res.values.length} row(s)]\n${header}\n${sep}\n${rows.join('\n')}`;
      })
      .join('\n\n');
  } catch (err) {
    return `SQL Error: ${err instanceof Error ? err.message : String(err)}`;
  }
}

export async function runPistonLanguage(ext, _filename, code) {
  const runtime = PISTON_RUNTIMES[ext];
  if (!runtime) {
    return `".${ext}" is not supported yet.`;
  }

  try {
    const res = await fetch(WANDBOX_COMPILE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler: runtime.compiler,
        code,
      }),
    });

    if (res.status === 429) {
      return 'Rate limit reached on runner API — wait a couple seconds and try again.';
    }
    if (!res.ok) {
      return `Runner API error (HTTP ${res.status}).`;
    }

    const data = await res.json();
    const parts = [];
    if (data.compiler_error) parts.push(`[Compile Error]\n${data.compiler_error.trim()}`);
    if (data.compiler_message && !data.compiler_error) parts.push(`[Compiler]\n${data.compiler_message.trim()}`);
    if (data.program_output) parts.push(data.program_output.trimEnd());
    if (data.program_error) parts.push(`[stderr]\n${data.program_error.trim()}`);
    if (parts.length === 0) {
      return `(Finished with status ${data.status ?? 0}, no output)`;
    }
    return parts.join('\n\n');
  } catch (err) {
    return `Network error calling runner API: ${err instanceof Error ? err.message : String(err)}`;
  }
}
