# Line-by-Line Teaching Notes: `tsconfig.server.json`

Assigned reviewer: **Agent 3**

This document explains each line with two lenses:
- **What** the line does technically
- **Why** it is implemented this way from a senior-engineering perspective

| Line | Code | Detailed Explanation |
| ---: | --- | --- |
| 1 | <code>{</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 2 | <code>  &quot;extends&quot;: &quot;./tsconfig.base.json&quot;,</code> | What: This JSON key (extends) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 3 | <code>  &quot;compilerOptions&quot;: {</code> | What: This JSON key (compilerOptions) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 4 | <code>    &quot;module&quot;: &quot;NodeNext&quot;,</code> | What: This JSON key (module) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 5 | <code>    &quot;moduleResolution&quot;: &quot;NodeNext&quot;,</code> | What: This JSON key (moduleResolution) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 6 | <code>    &quot;lib&quot;: [&quot;ES2022&quot;],</code> | What: This JSON key (lib) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 7 | <code>    &quot;types&quot;: [&quot;node&quot;],</code> | What: This JSON key (types) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 8 | <code>    &quot;rootDir&quot;: &quot;.&quot;,</code> | What: This JSON key (rootDir) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 9 | <code>    &quot;outDir&quot;: &quot;dist/server&quot;,</code> | What: This JSON key (outDir) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 10 | <code>    &quot;sourceMap&quot;: true,</code> | What: This JSON key (sourceMap) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 11 | <code>    &quot;noEmit&quot;: false</code> | What: This JSON key (noEmit) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 12 | <code>  },</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 13 | <code>  &quot;include&quot;: [&quot;server/**/*.ts&quot;, &quot;shared/**/*.ts&quot;],</code> | What: This JSON key (include) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 14 | <code>  &quot;exclude&quot;: [&quot;server/**/__tests__/**&quot;]</code> | What: This JSON key (exclude) defines serialized configuration or metadata. Why: Stable key-based structure allows deterministic parsing across tools and environments. |
| 15 | <code>}</code> | What: This structural delimiter opens or closes an object, array, or block scope. Why: Correct structural boundaries ensure parser correctness and keep nesting understandable. |
| 16 | <code>&nbsp;</code> | What: This is an intentional blank line separating logical blocks for readability. Why: Clear visual grouping reduces cognitive load during maintenance and code reviews. |