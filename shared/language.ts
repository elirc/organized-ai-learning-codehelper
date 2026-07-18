const extensionLanguageMap: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  json: "json",
  md: "markdown",
  markdown: "markdown",
  yml: "yaml",
  yaml: "yaml",
  html: "html",
  css: "css",
  scss: "scss",
  java: "java",
  go: "go",
  rs: "rust",
  rb: "ruby",
  php: "php",
  sh: "shell",
  bash: "shell",
  sql: "sql"
};

export function detectLanguageFromPath(path: string): string {
  const dotIndex = path.lastIndexOf(".");
  if (dotIndex < 0 || dotIndex === path.length - 1) {
    return "plaintext";
  }

  const extension = path.slice(dotIndex + 1).toLowerCase();
  return extensionLanguageMap[extension] ?? "plaintext";
}
