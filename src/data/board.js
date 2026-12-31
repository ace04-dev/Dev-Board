export const BOARD_NODES = [
  {
    id: 'variables',
    title: 'Variables & Types',
    shortLabel: 'Variables',
    x: 130,
    y: 280,
    requires: null,
    unlockLevel: 0,
    description: 'Core values, numbers, strings, and type conversions.',
    problems: [
      {
        id: 'var-swap-temp',
        title: 'Format Player Tag',
        tier: 1,
        fnName: 'formatTag',
        description:
          'Given a player name (string) and item power (number), return a formatted string like "Hero [1200 IP]". Trim extra spaces around the name.',
        examples: [
          'formatTag("  Kael  ", 1200) -> "Kael [1200 IP]"',
          'formatTag("Lyra", 950) -> "Lyra [950 IP]"',
        ],
        hint: 'Use .trim() on the name and a template literal: `${name.trim()} [${ip} IP]`.',
        starterCode: `function formatTag(name, ip) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: ['  Kael  ', 1200], expected: 'Kael [1200 IP]' },
          { args: ['Lyra', 950], expected: 'Lyra [950 IP]' },
          { args: ['  Solo  ', 0], expected: 'Solo [0 IP]' },
        ],
      },
      {
        id: 'var-tax-calc',
        title: 'Market Tax Net',
        tier: 2,
        fnName: 'netSilver',
        description:
          'Given a gross sale price and a tax percentage (e.g. 6.5 for 6.5%), return the net amount rounded down to the nearest integer.',
        examples: [
          'netSilver(1000, 10) -> 900',
          'netSilver(1000, 6.5) -> 935',
        ],
        hint: 'Multiply price * (1 - taxPercent / 100) and wrap with Math.floor().',
        starterCode: `function netSilver(price, taxPercent) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [1000, 10], expected: 900 },
          { args: [1000, 6.5], expected: 935 },
          { args: [250, 4.5], expected: 238 },
        ],
      },
    ],
  },
  {
    id: 'control_flow',
    title: 'Control Flow & Loops',
    shortLabel: 'Control Flow',
    x: 295,
    y: 280,
    requires: 'variables',
    unlockLevel: 1,
    description: 'Conditionals, loops, and branching logic.',
    problems: [
      {
        id: 'cf-tier-label',
        title: 'Gear Tier Classifier',
        tier: 1,
        fnName: 'classifyTier',
        description:
          'Return "Low" if ip < 900, "Mid" if ip is between 900 and 1299 inclusive, and "High" if ip >= 1300.',
        examples: [
          'classifyTier(850) -> "Low"',
          'classifyTier(1100) -> "Mid"',
          'classifyTier(1300) -> "High"',
        ],
        hint: 'Check ip < 900 first, then ip < 1300, else return "High".',
        starterCode: `function classifyTier(ip) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [850], expected: 'Low' },
          { args: [900], expected: 'Mid' },
          { args: [1299], expected: 'Mid' },
          { args: [1300], expected: 'High' },
        ],
      },
      {
        id: 'cf-sum-evens',
        title: 'Sum Even Drops',
        tier: 2,
        fnName: 'sumEvensUpTo',
        description:
          'Given a non-negative integer n, return the sum of all even numbers from 0 up to n (inclusive).',
        examples: [
          'sumEvensUpTo(6) -> 12 (2 + 4 + 6)',
          'sumEvensUpTo(1) -> 0',
        ],
        hint: 'Loop i from 0 to n stepping by 2 (or check i % 2 === 0).',
        starterCode: `function sumEvensUpTo(n) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [6], expected: 12 },
          { args: [1], expected: 0 },
          { args: [0], expected: 0 },
          { args: [10], expected: 30 },
        ],
      },
    ],
  },
  {
    id: 'functions',
    title: 'Functions & Scope',
    shortLabel: 'Functions',
    x: 465,
    y: 280,
    requires: 'control_flow',
    unlockLevel: 1,
    description: 'Reusable helpers, closures, and clean composition.',
    problems: [
      {
        id: 'fn-clamp',
        title: 'Clamp Stat Value',
        tier: 1,
        fnName: 'clamp',
        description:
          'Write clamp(val, min, max) that restricts val to stay within [min, max].',
        examples: [
          'clamp(150, 0, 100) -> 100',
          'clamp(-5, 0, 100) -> 0',
          'clamp(42, 0, 100) -> 42',
        ],
        hint: 'Math.min(max, Math.max(min, val)) handles this in one line.',
        starterCode: `function clamp(val, min, max) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [150, 0, 100], expected: 100 },
          { args: [-5, 0, 100], expected: 0 },
          { args: [42, 0, 100], expected: 42 },
        ],
      },
      {
        id: 'fn-multiplier',
        title: 'XP Multiplier Factory',
        tier: 2,
        fnName: 'applyMultiplier',
        description:
          'Given baseXp and a boolean hasPremium, return baseXp * 1.5 (rounded down) if hasPremium is true, otherwise return baseXp.',
        examples: [
          'applyMultiplier(100, true) -> 150',
          'applyMultiplier(101, false) -> 101',
        ],
        hint: 'Use a ternary or if/else with Math.floor(baseXp * 1.5).',
        starterCode: `function applyMultiplier(baseXp, hasPremium) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [100, true], expected: 150 },
          { args: [101, true], expected: 151 },
          { args: [101, false], expected: 101 },
        ],
      },
    ],
  },
  {
    id: 'arrays',
    title: 'Arrays & Strings',
    shortLabel: 'Arrays',
    x: 635,
    y: 280,
    requires: 'functions',
    unlockLevel: 1,
    description: 'Traversals, two-pointers, filtering, and string manipulation.',
    problems: [
      {
        id: 'arr-max-profit',
        title: 'Best Flip Profit',
        tier: 2,
        fnName: 'maxProfit',
        description:
          'Given an array of daily item prices, return the maximum profit from buying on one day and selling on a later day. Return 0 if no profit is possible.',
        examples: [
          'maxProfit([7, 1, 5, 3, 6, 4]) -> 5 (buy at 1, sell at 6)',
          'maxProfit([7, 6, 4, 3, 1]) -> 0',
        ],
        hint: 'Track the lowest price seen so far as you scan left-to-right, and update best profit = Math.max(best, price - minPrice).',
        starterCode: `function maxProfit(prices) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
          { args: [[7, 6, 4, 3, 1]], expected: 0 },
          { args: [[2, 4, 1]], expected: 2 },
          { args: [[]], expected: 0 },
        ],
      },
      {
        id: 'arr-palindrome',
        title: 'Clean Palindrome',
        tier: 2,
        fnName: 'isPalindrome',
        description:
          'Return true if string s reads the same forward and backward ignoring case and non-alphanumeric characters, else false.',
        examples: [
          'isPalindrome("A man, a plan, a canal: Panama") -> true',
          'isPalindrome("race a car") -> false',
        ],
        hint: 'Strip non-alphanumerics with s.toLowerCase().replace(/[^a-z0-9]/g, ""), then compare two pointers from both ends.',
        starterCode: `function isPalindrome(s) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: ['A man, a plan, a canal: Panama'], expected: true },
          { args: ['race a car'], expected: false },
          { args: [' '], expected: true },
        ],
      },
      {
        id: 'arr-dedupe',
        title: 'Unique Loot List',
        tier: 1,
        fnName: 'uniqueInOrder',
        description:
          'Given an array of item names, return a new array with duplicates removed while preserving the original first-seen order.',
        examples: [
          'uniqueInOrder(["ore", "hide", "ore", "wood"]) -> ["ore", "hide", "wood"]',
        ],
        hint: 'Array.from(new Set(items)) preserves insertion order in JavaScript.',
        starterCode: `function uniqueInOrder(items) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [['ore', 'hide', 'ore', 'wood']], expected: ['ore', 'hide', 'wood'] },
          { args: [[]], expected: [] },
          { args: [['a', 'a', 'a']], expected: ['a'] },
        ],
      },
    ],
  },
  {
    id: 'hashmaps',
    title: 'Hash Maps & Sets',
    shortLabel: 'Hash Maps',
    x: 780,
    y: 155,
    requires: 'arrays',
    unlockLevel: 2,
    description: 'O(1) lookups, frequency counting, and pairing.',
    problems: [
      {
        id: 'map-two-sum',
        title: 'Two-Sum Craft',
        tier: 2,
        fnName: 'twoSum',
        description:
          'Given an array of numbers and a target sum, return the indices [i, j] (i < j) of the two numbers that add up to target.',
        examples: [
          'twoSum([2, 7, 11, 15], 9) -> [0, 1]',
          'twoSum([3, 2, 4], 6) -> [1, 2]',
        ],
        hint: 'Store seen numbers in a Map: value -> index. For each num, check if (target - num) is already in the Map.',
        starterCode: `function twoSum(nums, target) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
          { args: [[3, 2, 4], 6], expected: [1, 2] },
          { args: [[3, 3], 6], expected: [0, 1] },
        ],
      },
      {
        id: 'map-freq',
        title: 'Most Frequent Drop',
        tier: 2,
        fnName: 'mostFrequent',
        description:
          'Given a non-empty array of strings, return the string that appears most often. (Assume a unique winner.)',
        examples: ['mostFrequent(["rune", "soul", "rune", "relic"]) -> "rune"'],
        hint: 'Count occurrences in a Map or plain object, then track the key with the highest count.',
        starterCode: `function mostFrequent(items) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [['rune', 'soul', 'rune', 'relic']], expected: 'rune' },
          { args: [['solo']], expected: 'solo' },
        ],
      },
    ],
  },
  {
    id: 'recursion',
    title: 'Recursion & Trees',
    shortLabel: 'Recursion',
    x: 780,
    y: 405,
    requires: 'arrays',
    unlockLevel: 2,
    description: 'Base cases, recursive decomposition, and tree depth.',
    problems: [
      {
        id: 'rec-factorial',
        title: 'Factorial Steps',
        tier: 1,
        fnName: 'factorial',
        description: 'Return n! (n factorial) recursively for n >= 0. Note: 0! = 1.',
        examples: ['factorial(5) -> 120', 'factorial(0) -> 1'],
        hint: 'Base case: if (n <= 1) return 1; recursive case: return n * factorial(n - 1);',
        starterCode: `function factorial(n) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [0], expected: 1 },
          { args: [1], expected: 1 },
          { args: [5], expected: 120 },
        ],
      },
      {
        id: 'rec-flatten',
        title: 'Flatten Nested Bag',
        tier: 3,
        fnName: 'flattenArray',
        description:
          'Given an arbitrarily nested array of numbers, return a single flat array of all numbers in order (do not use Array.prototype.flat).',
        examples: ['flattenArray([1, [2, [3, 4]], 5]) -> [1, 2, 3, 4, 5]'],
        hint: 'Loop over each item: if Array.isArray(item), recursively spread/concat flattenArray(item); else push item.',
        starterCode: `function flattenArray(arr) {\n  // Write your code here\n  \n}`,
        tests: [
          { args: [[1, [2, [3, 4]], 5]], expected: [1, 2, 3, 4, 5] },
          { args: [[[], [1]]], expected: [1] },
          { args: [[]], expected: [] },
        ],
      },
    ],
  },
];
