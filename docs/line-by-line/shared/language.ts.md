# Line-by-Line Teaching Notes: `shared/language.ts`

Assigned reviewer: **Agent 3**

This document explains each line with two lenses:
- **What** the line does technically
- **Why** it is implemented this way from a senior-engineering perspective

| Line | Code | Detailed Explanation |
| ---: | --- | --- |
| 1 | <code>const extensionLanguageMap: Record&lt;string, string&gt; = {</code> | What: This line declares state or a reusable computed value for subsequent logic. Why: Naming intermediate values improves clarity, testability, and change safety. |
| 2 | <code>  js: &quot;javascript&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 3 | <code>  jsx: &quot;javascript&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 4 | <code>  mjs: &quot;javascript&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 5 | <code>  cjs: &quot;javascript&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 6 | <code>  ts: &quot;typescript&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 7 | <code>  tsx: &quot;typescript&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 8 | <code>  py: &quot;python&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 9 | <code>  json: &quot;json&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 10 | <code>  md: &quot;markdown&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 11 | <code>  markdown: &quot;markdown&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 12 | <code>  yml: &quot;yaml&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 13 | <code>  yaml: &quot;yaml&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 14 | <code>  html: &quot;html&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 15 | <code>  css: &quot;css&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 16 | <code>  scss: &quot;scss&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 17 | <code>  java: &quot;java&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 18 | <code>  go: &quot;go&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 19 | <code>  rs: &quot;rust&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 20 | <code>  rb: &quot;ruby&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 21 | <code>  php: &quot;php&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 22 | <code>  sh: &quot;shell&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 23 | <code>  bash: &quot;shell&quot;,</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 24 | <code>  sql: &quot;sql&quot;</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 25 | <code>};</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 26 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 27 | <code>export function detectLanguageFromPath(path: string): string {</code> | What: This line exposes a symbol as part of the module's public API. Why: Explicit exports define boundaries between internal implementation and reusable contract. |
| 28 | <code>  const dotIndex = path.lastIndexOf(&quot;.&quot;);</code> | What: This line declares state or a reusable computed value for subsequent logic. Why: Naming intermediate values improves clarity, testability, and change safety. |
| 29 | <code>  if (dotIndex &lt; 0 || dotIndex === path.length - 1) {</code> | What: This conditional guards behavior behind a runtime predicate. Why: Defensive branching protects invariants and prevents invalid state transitions. |
| 30 | <code>    return &quot;plaintext&quot;;</code> | What: This line exits the current function with a value or early termination. Why: Explicit returns simplify control flow and make outcomes easier to reason about. |
| 31 | <code>  }</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 32 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 33 | <code>  const extension = path.slice(dotIndex + 1).toLowerCase();</code> | What: This line declares state or a reusable computed value for subsequent logic. Why: Naming intermediate values improves clarity, testability, and change safety. |
| 34 | <code>  return extensionLanguageMap[extension] ?? &quot;plaintext&quot;;</code> | What: This line exits the current function with a value or early termination. Why: Explicit returns simplify control flow and make outcomes easier to reason about. |
| 35 | <code>}</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 36 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |