# Line-by-Line Teaching Notes: `server/services/projectStore.ts`

Assigned reviewer: **Agent 2**

This document explains each line with two lenses:
- **What** the line does technically
- **Why** it is implemented this way from a senior-engineering perspective

| Line | Code | Detailed Explanation |
| ---: | --- | --- |
| 1 | <code>import { mkdir, readFile, rm, writeFile } from &quot;node:fs/promises&quot;;</code> | What: This import pulls external or local modules into the file scope. Why: Explicit imports keep dependencies transparent and make the module graph predictable. |
| 2 | <code>import path from &quot;node:path&quot;;</code> | What: This import pulls external or local modules into the file scope. Why: Explicit imports keep dependencies transparent and make the module graph predictable. |
| 3 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 4 | <code>import type { UploadedProject } from &quot;../../shared/project.js&quot;;</code> | What: This import pulls external or local modules into the file scope. Why: Explicit imports keep dependencies transparent and make the module graph predictable. |
| 5 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 6 | <code>export interface ProjectStore {</code> | What: This line exposes a symbol as part of the module's public API. Why: Explicit exports define boundaries between internal implementation and reusable contract. |
| 7 | <code>  get: () =&gt; Promise&lt;UploadedProject | null&gt;;</code> | What: This line defines executable behavior that transforms input into output. Why: Encapsulating logic in functions enables reuse, composability, and focused testing. |
| 8 | <code>  save: (project: UploadedProject) =&gt; Promise&lt;void&gt;;</code> | What: This line defines executable behavior that transforms input into output. Why: Encapsulating logic in functions enables reuse, composability, and focused testing. |
| 9 | <code>  clear: () =&gt; Promise&lt;void&gt;;</code> | What: This line defines executable behavior that transforms input into output. Why: Encapsulating logic in functions enables reuse, composability, and focused testing. |
| 10 | <code>}</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 11 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 12 | <code>export class FileProjectStore implements ProjectStore {</code> | What: This line exposes a symbol as part of the module's public API. Why: Explicit exports define boundaries between internal implementation and reusable contract. |
| 13 | <code>  private readonly filePath: string;</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 14 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 15 | <code>  constructor(baseDir: string = process.cwd()) {</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 16 | <code>    this.filePath = path.join(baseDir, &quot;data&quot;, &quot;uploaded-project.json&quot;);</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 17 | <code>  }</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 18 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 19 | <code>  async get(): Promise&lt;UploadedProject | null&gt; {</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 20 | <code>    try {</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 21 | <code>      const content = await readFile(this.filePath, &quot;utf8&quot;);</code> | What: This line declares state or a reusable computed value for subsequent logic. Why: Naming intermediate values improves clarity, testability, and change safety. |
| 22 | <code>      return JSON.parse(content) as UploadedProject;</code> | What: This line exits the current function with a value or early termination. Why: Explicit returns simplify control flow and make outcomes easier to reason about. |
| 23 | <code>    } catch {</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 24 | <code>      return null;</code> | What: This line exits the current function with a value or early termination. Why: Explicit returns simplify control flow and make outcomes easier to reason about. |
| 25 | <code>    }</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 26 | <code>  }</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 27 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 28 | <code>  async save(project: UploadedProject): Promise&lt;void&gt; {</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 29 | <code>    await mkdir(path.dirname(this.filePath), { recursive: true });</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 30 | <code>    await writeFile(this.filePath, JSON.stringify(project), &quot;utf8&quot;);</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 31 | <code>  }</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 32 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |
| 33 | <code>  async clear(): Promise&lt;void&gt; {</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 34 | <code>    await rm(this.filePath, { force: true });</code> | What: This line participates in the local implementation flow (data shaping, control flow, or integration glue). Why: Keeping each step explicit improves debuggability and long-term maintainability. |
| 35 | <code>  }</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 36 | <code>}</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 37 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |