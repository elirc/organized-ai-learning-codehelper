import type { SupportedLanguage } from "@shared/chat";

export const languageLabels: Record<SupportedLanguage, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  json: "JSON",
  markdown: "Markdown"
};

const snippets: Record<SupportedLanguage, string> = {
  javascript: `function greet(name) {
  return \`Hello, \${name}\`;
}

console.log(greet("World"));`,
  typescript: `type User = {
  id: string;
  name: string;
};

function describeUser(user: User): string {
  return \`\${user.name} (\${user.id})\`;
}

console.log(describeUser({ id: "u1", name: "Taylor" }));`,
  python: `def greet(name: str) -> str:
    return f"Hello, {name}"

print(greet("World"))`,
  json: `{
  "project": "code-helper",
  "version": 1,
  "features": ["editor", "chat", "selection-context"]
}`,
  markdown: `# Code Helper

Use the editor on the left and ask the assistant on the right for:

- Explanations
- Bug spotting
- Refactors
- Test generation`
};

export function createDefaultCodeByLanguage(): Record<SupportedLanguage, string> {
  return { ...snippets };
}
