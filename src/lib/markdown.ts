/**
 * Lightweight, safe Markdown-to-block AST renderer (no innerHTML / zero XSS).
 * Supports headings, checklists, bullets, numbered lists, blockquotes, code blocks,
 * horizontal rules, and inline bold / italic / code / strikethrough.
 */

export type InlineToken =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "italic"; text: string }
  | { type: "code"; text: string }
  | { type: "strike"; text: string };

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; tokens: InlineToken[] }
  | { type: "hr" }
  | { type: "quote"; tokens: InlineToken[] }
  | { type: "codeblock"; lang: string; code: string }
  | { type: "check"; checked: boolean; lineIndex: number; tokens: InlineToken[] }
  | { type: "bullet"; tokens: InlineToken[] }
  | { type: "ordered"; index: string; tokens: InlineToken[] }
  | { type: "paragraph"; tokens: InlineToken[] }
  | { type: "spacer" };

const INLINE_PATTERN = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*)/g;

export function parseInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_PATTERN)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ type: "text", text: text.slice(lastIndex, idx) });
    }
    const raw = match[0];
    if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", text: raw.slice(1, -1) });
    } else if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "bold", text: raw.slice(2, -2) });
    } else if (raw.startsWith("~~") && raw.endsWith("~~")) {
      tokens.push({ type: "strike", text: raw.slice(2, -2) });
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push({ type: "italic", text: raw.slice(1, -1) });
    }
    lastIndex = idx + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", text: text.slice(lastIndex) });
  }
  return tokens.length > 0 ? tokens : [{ type: "text", text }];
}

export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let inCode = false;
  let codeLang = "";
  let codeBuf: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (line.trimStart().startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeLang = line.trimStart().slice(3).trim();
        codeBuf = [];
      } else {
        blocks.push({ type: "codeblock", lang: codeLang, code: codeBuf.join("\n") });
        inCode = false;
        codeLang = "";
        codeBuf = [];
      }
      continue;
    }

    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      blocks.push({ type: "spacer" });
      continue;
    }

    if (/^([-*_]){3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: "heading", level, tokens: parseInline(hMatch[2]) });
      continue;
    }

    const checkMatch = line.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      blocks.push({
        type: "check",
        checked: checkMatch[1].toLowerCase() === "x",
        lineIndex: i,
        tokens: parseInline(checkMatch[2]),
      });
      continue;
    }

    const bulletMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    if (bulletMatch) {
      blocks.push({ type: "bullet", tokens: parseInline(bulletMatch[1]) });
      continue;
    }

    const orderedMatch = line.match(/^\s*(\d+\.)\s+(.+)$/);
    if (orderedMatch) {
      blocks.push({ type: "ordered", index: orderedMatch[1], tokens: parseInline(orderedMatch[2]) });
      continue;
    }

    const quoteMatch = line.match(/^\s*>\s?(.*)$/);
    if (quoteMatch) {
      blocks.push({ type: "quote", tokens: parseInline(quoteMatch[1]) });
      continue;
    }

    blocks.push({ type: "paragraph", tokens: parseInline(line) });
  }

  if (inCode) {
    blocks.push({ type: "codeblock", lang: codeLang, code: codeBuf.join("\n") });
  }

  return blocks;
}

export function toggleMarkdownChecklistLine(source: string, lineIndex: number): string {
  const lines = source.split(/\r?\n/);
  if (lineIndex < 0 || lineIndex >= lines.length) return source;
  lines[lineIndex] = lines[lineIndex].replace(/^(\s*[-*]\s+\[)([ xX])(\])/, (_m, pre, mark, post) => {
    return `${pre}${mark.toLowerCase() === "x" ? " " : "x"}${post}`;
  });
  return lines.join("\n");
}
