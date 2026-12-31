// Isolated Web Worker for safely running user JavaScript code.
self.onmessage = (event) => {
  const { code, fnName, tests } = event.data;

  try {
    // Compile user code and extract the target function.
    const factory = new Function(
      `${code}\n; return typeof ${fnName} === 'function' ? ${fnName} : null;`
    );
    const userFn = factory();

    if (!userFn) {
      self.postMessage({
        ok: false,
        error: `Function "${fnName}" was not found. Make sure you keep the function name intact.`,
        results: [],
      });
      return;
    }

    const results = tests.map((test) => {
      const clonedArgs = structuredClone(test.args);
      const start = performance.now();
      const actual = userFn(...clonedArgs);
      const elapsedMs = +(performance.now() - start).toFixed(2);

      const passed = JSON.stringify(actual) === JSON.stringify(test.expected);
      return {
        passed,
        args: test.args,
        expected: test.expected,
        actual,
        elapsedMs,
      };
    });

    self.postMessage({
      ok: results.every((r) => r.passed),
      error: null,
      results,
    });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      results: [],
    });
  }
};
