import { normalizeHex } from './colorMath.ts';

export type DetectedCodeSyntax =
  | 'json'
  | 'html'
  | 'sql'
  | 'css'
  | 'scss'
  | 'python'
  | 'typescript'
  | 'javascript'
  | 'c-brace'
  | 'plain';

export interface CodeFormatResult {
  formatted: string;
  detectedLanguage: DetectedCodeSyntax;
  resolvedBadgeLabel: string;
}

export type CodeTokenType =
  | 'comment'
  | 'string'
  | 'hex'
  | 'keyword'
  | 'property'
  | 'tag'
  | 'number'
  | 'punctuation'
  | 'plain';

export interface CodeToken {
  type: CodeTokenType;
  text: string;
  hexValue?: string;
}

const C_BRACE_LANGUAGE_ALIASES = new Set([
  'c',
  'cpp',
  'c++',
  'csharp',
  'c#',
  'cs',
  'java',
  'kotlin',
  'swift',
  'rust',
  'rs',
  'go',
  'golang',
  'glsl',
  'hlsl',
  'wgsl',
  'shader',
  'php',
  'dart',
  'zig',
  'scala',
  'solidity',
  'sol',
  'objc',
]);

const PLAIN_INDENT_LANGUAGE_ALIASES = new Set([
  'yaml',
  'yml',
  'toml',
  'ini',
  'env',
  'bash',
  'sh',
  'zsh',
  'shell',
  'powershell',
  'ps1',
  'markdown',
  'md',
  'txt',
  'text',
  'dockerfile',
  'makefile',
]);

const SQL_UPPER_KEYWORDS = [
  'CREATE UNIQUE INDEX IF NOT EXISTS',
  'CREATE INDEX IF NOT EXISTS',
  'CREATE TABLE IF NOT EXISTS',
  'INSERT OR IGNORE INTO',
  'INSERT OR REPLACE INTO',
  'ON DELETE CASCADE',
  'ON UPDATE CASCADE',
  'CURRENT_TIMESTAMP',
  'AUTOINCREMENT',
  'PRIMARY KEY',
  'FOREIGN KEY',
  'REFERENCES',
  'CREATE TABLE',
  'ALTER TABLE',
  'DROP TABLE',
  'ADD COLUMN',
  'INSERT INTO',
  'DELETE FROM',
  'LEFT OUTER JOIN',
  'INNER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'FULL JOIN',
  'CROSS JOIN',
  'GROUP BY',
  'ORDER BY',
  'HAVING',
  'NOT EXISTS',
  'NOT NULL',
  'DISTINCT',
  'WHERE',
  'SELECT',
  'VALUES',
  'UPDATE',
  'DEFAULT',
  'UNIQUE',
  'PRAGMA',
  'EXISTS',
  'LIMIT',
  'OFFSET',
  'UNION',
  'EXCEPT',
  'FROM',
  'JOIN',
  'INTO',
  'SET',
  'AND',
  'OR',
  'AS',
  'ON',
  'IN',
  'IS',
  'NULL',
  'ASC',
  'DESC',
  'TEXT',
  'INTEGER',
  'REAL',
  'BLOB',
  'BOOLEAN',
];

const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

/**
 * Universal non-destructive cleanup:
 * - Normalizes CRLF -> LF
 * - Converts tabs to spaces (4 for Python, 2 otherwise)
 * - Trims trailing whitespace on every line
 * - Strips common leading margin (smart dedent) across non-empty lines
 * - Collapses 3+ consecutive blank lines into at most 1 blank line
 */
export function dedentAndNormalizeWhitespace(rawCode: string, tabSize = 2): string {
  const normalized = String(rawCode || '').replace(/\r\n?/g, '\n');
  const spaceTab = ' '.repeat(Math.max(1, tabSize));
  const rawLines = normalized.split('\n').map((line) => line.replace(/\t/g, spaceTab).replace(/[ \t]+$/g, ''));

  // Trim leading and trailing blank lines
  while (rawLines.length > 0 && rawLines[0].trim() === '') {
    rawLines.shift();
  }
  while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') {
    rawLines.pop();
  }
  if (rawLines.length === 0) return '';

  // Compute common leading indentation across non-empty lines
  // If line 0 starts at column 0 (common when pasting from mid-line) and lines 1..N are indented,
  // check both all lines and lines 1..N so we don't leave a huge margin on lines 1..N.
  const nonEmptyAll = rawLines.filter((l) => l.trim().length > 0);
  const minIndentAll = nonEmptyAll.reduce((min, line) => {
    const match = line.match(/^( *)/);
    const count = match ? match[1].length : 0;
    return Math.min(min, count);
  }, Infinity);

  let dedentedLines = rawLines;
  if (Number.isFinite(minIndentAll) && minIndentAll > 0) {
    dedentedLines = rawLines.map((line) => (line.length >= minIndentAll ? line.slice(minIndentAll) : line.trimStart()));
  } else if (rawLines.length >= 3 && rawLines[0].trim().length > 0 && !rawLines[0].startsWith(' ')) {
    const restNonEmpty = rawLines.slice(1).filter((l) => l.trim().length > 0);
    const minIndentRest = restNonEmpty.reduce((min, line) => {
      const match = line.match(/^( *)/);
      const count = match ? match[1].length : 0;
      return Math.min(min, count);
    }, Infinity);
    if (Number.isFinite(minIndentRest) && minIndentRest >= 4) {
      const shift = minIndentRest - (rawLines[0].trim().endsWith('{') || rawLines[0].trim().endsWith(':') ? tabSize : 0);
      if (shift > 0) {
        dedentedLines = [
          rawLines[0],
          ...rawLines.slice(1).map((line) => (line.length >= shift ? line.slice(shift) : line.trimStart())),
        ];
      }
    }
  }

  // Collapse 3+ consecutive empty lines into at most 1 empty line
  const collapsed: string[] = [];
  let blankStreak = 0;
  for (const line of dedentedLines) {
    if (line.trim() === '') {
      blankStreak += 1;
      if (blankStreak <= 1) {
        collapsed.push('');
      }
    } else {
      blankStreak = 0;
      collapsed.push(line);
    }
  }

  return collapsed.join('\n');
}

/**
 * Heuristic syntax detector used when the user selects "Other" (or leaves language unspecified).
 */
export function detectCodeLanguage(rawCode: string): DetectedCodeSyntax {
  const code = String(rawCode || '').trim();
  if (!code) return 'plain';

  // 1. JSON check
  if ((code.startsWith('{') && code.endsWith('}')) || (code.startsWith('[') && code.endsWith(']'))) {
    try {
      const parsed = JSON.parse(code);
      if (parsed !== null && typeof parsed === 'object') {
        return 'json';
      }
    } catch {
      // If it has quoted keys like `"name":` and no `function`/`const`/CSS selectors, still likely JSON
      if (/^\{\s*"[^"]+"\s*:/.test(code) && !/\b(?:function|const|let|var|return|export|import)\b/.test(code)) {
        return 'json';
      }
    }
  }

  // 2. HTML / SVG / XML check
  if (
    /^\s*(?:<!DOCTYPE\s+html|<html\b|<head\b|<body\b|<div\b|<section\b|<main\b|<header\b|<footer\b|<article\b|<nav\b|<button\b|<form\b|<svg\b|<template\b)/i.test(
      code
    ) ||
    (/<[a-zA-Z][\w:-]*(?:\s+[^>]*)?>[\s\S]*<\/[a-zA-Z][\w:-]*>/.test(code) &&
      !/\b(?:import\s+.*from|export\s+(?:function|const|default)|const\s+\w+\s*=)\b/.test(code))
  ) {
    return 'html';
  }

  // 3. SQL check
  if (
    /\b(?:SELECT\s+[\s\S]+?\s+FROM|CREATE\s+(?:TEMP\s+|UNIQUE\s+)?(?:TABLE|INDEX|VIEW)|ALTER\s+TABLE|INSERT\s+(?:OR\s+\w+\s+)?INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|PRAGMA\s+\w+)\b/i.test(
      code
    )
  ) {
    return 'sql';
  }

  // 4. Python check
  if (
    (/(?:^|\n)\s*(?:def\s+\w+\s*\(|class\s+\w+(?:\([^)]*\))?\s*:|elif\s+.+:|from\s+[\w.]+\s+import\s+|if\s+__name__\s*==\s*['"]__main__['"]\s*:)/.test(
      code
    ) ||
      (/(?:^|\n)\s*(?:for\s+\w+\s+in\s+|while\s+.+:|try\s*:|except(?:\s+\w+)?\s*:)/.test(code) &&
        !code.includes('{'))) &&
    !/\b(?:function|const|let|var|interface)\b/.test(code)
  ) {
    return 'python';
  }

  // 5. TypeScript / JavaScript check
  if (
    /\b(?:interface\s+[A-Z]\w*|type\s+[A-Z]\w*\s*=|as\s+const\b|:\s*(?:string|number|boolean|Record<|Array<|Promise<))/.test(
      code
    )
  ) {
    return 'typescript';
  }

  if (
    /\b(?:const|let|var|function|export|import|return|async|await|console\.log|document\.|window\.)\b/.test(code) ||
    /=>\s*[{(]?/.test(code)
  ) {
    return 'javascript';
  }

  // 6. CSS / SCSS check
  if (
    /(?:^|\n)\s*(?::root|@media|@keyframes|@layer|@import|@mixin|@include|\.[a-zA-Z_-][\w-]*|#[a-zA-Z_-][\w-]*|html|body)\s*[,{]/.test(
      code
    ) ||
    /--[a-zA-Z0-9_-]+\s*:\s*[^;]+;/.test(code) ||
    (/\{[\s\S]*\}/.test(code) &&
      /[a-z-]+:\s*[^;{}]+;/i.test(code) &&
      !/\b(?:fn|func|void|int|float|pub|struct|impl|package|using|namespace|public|private|class)\b/.test(code))
  ) {
    if (/\$[a-zA-Z_-][\w-]*\s*:|@mixin\b|@include\b|&:/.test(code)) {
      return 'scss';
    }
    return 'css';
  }

  // 7. Generic C-brace language (Rust, Go, C/C++, C#, Java, Swift, GLSL shaders, etc.)
  if (code.includes('{') && code.includes('}')) {
    return 'c-brace';
  }

  return 'plain';
}

/**
 * Formats CSS / SCSS / Tailwind stylesheets into clean 2-space indented blocks.
 */
function formatCssLike(rawCode: string): string {
  const cleaned = dedentAndNormalizeWhitespace(rawCode, 2);
  if (!cleaned) return '';

  // Expand single-line or compact CSS rules while respecting strings, comments, and parentheses (like rgb(), var(), url())
  let out = '';
  let inSingle = false;
  let inDouble = false;
  let inBlockComment = false;
  let inLineComment = false;
  let parenDepth = 0;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1] || '';

    if (inBlockComment) {
      out += ch;
      if (ch === '*' && next === '/') {
        out += '/';
        i += 1;
        inBlockComment = false;
        out += '\n';
      }
      continue;
    }
    if (inLineComment) {
      out += ch;
      if (ch === '\n') {
        inLineComment = false;
      }
      continue;
    }
    if (inSingle) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      out += '/*';
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      out += '//';
      i += 1;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      out += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
      continue;
    }
    if (ch === '(') {
      parenDepth += 1;
      out += ch;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      out += ch;
      continue;
    }

    if (parenDepth === 0) {
      if (ch === '{') {
        out = out.replace(/[ \t]+$/g, '');
        if (!out.endsWith(' ') && !out.endsWith('\n') && out.length > 0) {
          out += ' ';
        }
        out += '{\n';
        continue;
      }
      if (ch === '}') {
        out = out.replace(/[ \t]+$/g, '');
        if (!out.endsWith('\n')) {
          out += '\n';
        }
        out += '}\n';
        continue;
      }
      if (ch === ';') {
        out += ';\n';
        continue;
      }
    }

    out += ch;
  }

  // Now indent line by line based on brace depth and normalize `prop: value` spacing
  const rawLines = out.split('\n');
  const formattedLines: string[] = [];
  let depth = 0;
  let blankStreak = 0;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      blankStreak += 1;
      if (blankStreak <= 1 && formattedLines.length > 0) {
        formattedLines.push('');
      }
      continue;
    }
    blankStreak = 0;

    let leadingCloses = 0;
    while (leadingCloses < trimmed.length && trimmed[leadingCloses] === '}') {
      leadingCloses += 1;
    }
    const lineDepth = Math.max(0, depth - leadingCloses);

    // Normalize declaration spacing `color:red;` -> `color: red;` when inside a rule block
    let normalizedLine = trimmed;
    if (
      lineDepth > 0 &&
      !trimmed.startsWith('@') &&
      !trimmed.startsWith('/*') &&
      !trimmed.startsWith('//') &&
      !trimmed.endsWith('{') &&
      trimmed.endsWith(';') &&
      trimmed.includes(':')
    ) {
      const colonIdx = trimmed.indexOf(':');
      const prop = trimmed.slice(0, colonIdx).trim();
      const val = trimmed.slice(colonIdx + 1, -1).trim();
      if (prop && !prop.includes(' ') && !prop.includes('{')) {
        normalizedLine = `${prop}: ${val};`;
      }
    }

    formattedLines.push(`${'  '.repeat(lineDepth)}${normalizedLine}`);

    // Update depth by counting unquoted braces on this line
    const netBraces = countNetBraces(trimmed);
    depth = Math.max(0, depth + netBraces);
  }

  return formattedLines.join('\n').trim();
}

function countNetBraces(line: string): number {
  let delta = 0;
  let inSingle = false;
  let inDouble = false;
  let inTick = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const next = line[i + 1] || '';
    if (ch === '\\') {
      i += 1;
      continue;
    }
    if (!inDouble && !inTick && ch === "'") {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inTick && ch === '"') {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && ch === '`') {
      inTick = !inTick;
      continue;
    }
    if (inSingle || inDouble || inTick) continue;
    if (ch === '/' && next === '/') break;
    if (ch === '{' || ch === '[') delta += 1;
    else if (ch === '}' || ch === ']') delta -= 1;
  }
  return delta;
}

/**
 * Formats JS / TS / C-Brace languages (Rust, Go, C++, GLSL, etc.)
 * If compacted onto 1-2 lines, expands `{`, `;`, `}` outside strings/parens;
 * then indents every line cleanly by 2 spaces per block level.
 */
function formatBraceLanguage(rawCode: string): string {
  let working = dedentAndNormalizeWhitespace(rawCode, 2);
  if (!working) return '';

  const initialLines = working.split('\n');
  // If single-line or heavily compacted with braces, expand `{`, `;`, `}` outside strings & parens
  if (initialLines.length <= 2 && working.includes('{') && working.includes('}') && working.length > 50) {
    let expanded = '';
    let inSingle = false;
    let inDouble = false;
    let inTick = false;
    let parenDepth = 0;
    for (let i = 0; i < working.length; i += 1) {
      const ch = working[i];
      const next = working[i + 1] || '';
      if (ch === '\\' && next) {
        expanded += ch + next;
        i += 1;
        continue;
      }
      if (!inDouble && !inTick && ch === "'") {
        inSingle = !inSingle;
        expanded += ch;
        continue;
      }
      if (!inSingle && !inTick && ch === '"') {
        inDouble = !inDouble;
        expanded += ch;
        continue;
      }
      if (!inSingle && !inDouble && ch === '`') {
        inTick = !inTick;
        expanded += ch;
        continue;
      }
      if (inSingle || inDouble || inTick) {
        expanded += ch;
        continue;
      }
      if (ch === '(') {
        parenDepth += 1;
        expanded += ch;
        continue;
      }
      if (ch === ')') {
        parenDepth = Math.max(0, parenDepth - 1);
        expanded += ch;
        continue;
      }
      if (parenDepth === 0) {
        if (ch === '{') {
          expanded = expanded.replace(/[ \t]+$/g, '');
          if (expanded.length > 0 && !expanded.endsWith(' ') && !expanded.endsWith('\n') && !expanded.endsWith('(')) {
            expanded += ' ';
          }
          expanded += '{\n';
          continue;
        }
        if (ch === '}') {
          expanded = expanded.replace(/[ \t]+$/g, '');
          if (!expanded.endsWith('\n')) expanded += '\n';
          expanded += '}';
          if (next && next !== ';' && next !== ',' && next !== ')' && next !== '\n') {
            expanded += '\n';
          }
          continue;
        }
        if (ch === ';') {
          expanded += ';\n';
          continue;
        }
      }
      expanded += ch;
    }
    working = expanded;
  }

  const lines = working.split('\n');
  const out: string[] = [];
  let depth = 0;
  let blankStreak = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      blankStreak += 1;
      if (blankStreak <= 1 && out.length > 0) {
        out.push('');
      }
      continue;
    }
    blankStreak = 0;

    let leadingCloseCount = 0;
    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i];
      if (ch === '}' || ch === ']' || ch === ')') {
        leadingCloseCount += 1;
      } else {
        break;
      }
    }

    const effectiveDepth = Math.max(0, depth - (leadingCloseCount > 0 ? 1 : 0));
    out.push(`${'  '.repeat(effectiveDepth)}${trimmed}`);

    const net = countNetBraces(trimmed);
    depth = Math.max(0, depth + net);
  }

  return out.join('\n').trim();
}

/**
 * Formats HTML / SVG / XML snippets with 2-space nested tag indentation.
 */
function formatHtmlSnippet(rawCode: string): string {
  const cleaned = dedentAndNormalizeWhitespace(rawCode, 2);
  if (!cleaned) return '';

  // Split adjacent tags `><` onto separate lines when not inline text
  const tokenized = cleaned.replace(/>\s*</g, '>\n<');
  const rawLines = tokenized.split('\n');
  const out: string[] = [];
  let depth = 0;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const isClosingTag = /^<\/[a-zA-Z0-9_:-]+/.test(trimmed);
    const isCommentOrDoctype = /^<!(?:--|[a-zA-Z])/.test(trimmed);
    const openMatch = trimmed.match(/^<([a-zA-Z0-9_:-]+)\b/);
    const tagName = openMatch ? openMatch[1].toLowerCase() : '';
    const isSelfClosing =
      /\/>$/.test(trimmed) ||
      VOID_HTML_TAGS.has(tagName) ||
      (openMatch && new RegExp(`</${tagName}>\\s*$`, 'i').test(trimmed));

    if (isClosingTag) {
      depth = Math.max(0, depth - 1);
    }

    out.push(`${'  '.repeat(depth)}${trimmed}`);

    if (openMatch && !isClosingTag && !isCommentOrDoctype && !isSelfClosing) {
      depth += 1;
    }
  }

  return out.join('\n').trim();
}

/**
 * Formats SQL queries by uppercasing keywords outside strings and breaking major clauses onto readable lines.
 */
function formatSqlSnippet(rawCode: string): string {
  const cleaned = dedentAndNormalizeWhitespace(rawCode, 2);
  if (!cleaned) return '';

  // Mask string literals so we never alter characters inside '...' or "..."
  const literals: string[] = [];
  let masked = cleaned.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"/g, (match) => {
    const idx = literals.length;
    literals.push(match);
    return `__PRIZM_SQL_LIT_${idx}__`;
  });

  for (const kw of SQL_UPPER_KEYWORDS) {
    const pattern = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    masked = masked.replace(pattern, kw);
  }

  // Place major clauses on new lines if written on a single long line
  if (!masked.includes('\n') && masked.length > 60) {
    masked = masked
      .replace(
        /\s+\b(SELECT|FROM|WHERE|LEFT OUTER JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|JOIN|GROUP BY|ORDER BY|HAVING|LIMIT|VALUES|SET)\b/g,
        '\n$1'
      )
      .replace(/;\s*/g, ';\n');
  }

  const restored = masked.replace(/__PRIZM_SQL_LIT_(\d+)__/g, (_, idxStr) => literals[Number(idxStr)] || '');
  return restored
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Formats Python code safely without altering indentation-sensitive block depth:
 * - Converts tabs to 4 spaces
 * - Smart dedents common leading margin
 * - Normalizes `#comment` -> `# comment` on comment lines
 */
function formatPythonSnippet(rawCode: string): string {
  const dedented = dedentAndNormalizeWhitespace(rawCode, 4);
  if (!dedented) return '';

  return dedented
    .split('\n')
    .map((line) => {
      return line.replace(/^(\s*)#([^\s#!])/, '$1# $2');
    })
    .join('\n')
    .trim();
}

/**
 * Formats a code snippet according to the selected language (or auto-detects when `language` is `'other'`).
 */
export function formatCodeSnippet(rawCode: string, language = 'css', customLanguageLabel = ''): CodeFormatResult {
  const normalizedLang = String(language || 'other').trim().toLowerCase();
  const customTrimmed = String(customLanguageLabel || '').trim();
  const detected = detectCodeLanguage(rawCode);

  let targetSyntax: DetectedCodeSyntax | 'tailwind' = 'plain';

  if (normalizedLang === 'json') targetSyntax = 'json';
  else if (normalizedLang === 'css') targetSyntax = 'css';
  else if (normalizedLang === 'scss') targetSyntax = 'scss';
  else if (normalizedLang === 'tailwind') targetSyntax = 'tailwind';
  else if (normalizedLang === 'html') targetSyntax = 'html';
  else if (normalizedLang === 'javascript' || normalizedLang === 'js') targetSyntax = 'javascript';
  else if (normalizedLang === 'typescript' || normalizedLang === 'ts' || normalizedLang === 'tsx') {
    targetSyntax = 'typescript';
  } else if (normalizedLang === 'sql') targetSyntax = 'sql';
  else if (normalizedLang === 'python' || normalizedLang === 'py') targetSyntax = 'python';
  else {
    // "other" or a custom language name
    const hintKey = (customTrimmed || normalizedLang).toLowerCase();
    if (hintKey === 'json') targetSyntax = 'json';
    else if (hintKey === 'html' || hintKey === 'xml' || hintKey === 'svg') targetSyntax = 'html';
    else if (hintKey === 'css' || hintKey === 'less') targetSyntax = 'css';
    else if (hintKey === 'scss' || hintKey === 'sass') targetSyntax = 'scss';
    else if (hintKey === 'sql' || hintKey === 'sqlite' || hintKey === 'postgres') targetSyntax = 'sql';
    else if (hintKey === 'python' || hintKey === 'py') targetSyntax = 'python';
    else if (C_BRACE_LANGUAGE_ALIASES.has(hintKey)) targetSyntax = 'c-brace';
    else if (PLAIN_INDENT_LANGUAGE_ALIASES.has(hintKey)) targetSyntax = 'plain';
    else targetSyntax = detected;
  }

  let formatted = '';
  const trimmed = String(rawCode || '').trim();

  if (!trimmed) {
    formatted = '';
  } else if (targetSyntax === 'json') {
    try {
      formatted = JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      formatted = formatBraceLanguage(rawCode);
    }
  } else if (targetSyntax === 'css' || targetSyntax === 'scss') {
    formatted = formatCssLike(rawCode);
  } else if (targetSyntax === 'tailwind') {
    if (trimmed.startsWith('<') || detected === 'html') {
      formatted = formatHtmlSnippet(rawCode);
    } else if (detected === 'javascript' || detected === 'typescript' || /\b(?:module\.exports|export\s+default)\b/.test(trimmed)) {
      formatted = formatBraceLanguage(rawCode);
    } else {
      formatted = formatCssLike(rawCode);
    }
  } else if (targetSyntax === 'html') {
    formatted = formatHtmlSnippet(rawCode);
  } else if (targetSyntax === 'sql') {
    formatted = formatSqlSnippet(rawCode);
  } else if (targetSyntax === 'python') {
    formatted = formatPythonSnippet(rawCode);
  } else if (targetSyntax === 'javascript' || targetSyntax === 'typescript' || targetSyntax === 'c-brace') {
    formatted = formatBraceLanguage(rawCode);
  } else {
    formatted = dedentAndNormalizeWhitespace(rawCode, 2);
  }

  const resolvedBadgeLabel =
    normalizedLang === 'other'
      ? customTrimmed || (detected === 'c-brace' ? 'code' : detected === 'plain' ? 'text' : detected)
      : customTrimmed || normalizedLang;

  return {
    formatted,
    detectedLanguage: targetSyntax === 'tailwind' ? 'css' : targetSyntax,
    resolvedBadgeLabel,
  };
}

const HIGHLIGHT_TOKEN_REGEX =
  /(\/\*[\s\S]*?\*\/|\/\/.*$|#(?![0-9a-fA-F]{3}\b|[0-9a-fA-F]{6}\b).*$|<!--[\s\S]*?-->)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b)|(<\/?[a-zA-Z][\w:-]*|\/>|>)|(--[a-zA-Z0-9_-]+|\b[a-zA-Z_-][\w-]*(?=\s*:))|\b(const|let|var|function|return|export|import|from|default|interface|type|async|await|if|else|for|while|switch|case|break|continue|new|class|extends|implements|try|catch|finally|def|elif|None|True|False|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|JOIN|LEFT|INNER|ORDER|GROUP|BY|LIMIT|PRAGMA|NOT|NULL|PRIMARY|KEY|fn|pub|struct|impl|let|mut|func|package|void|uniform|varying|vec2|vec3|vec4|float|int|bool)\b|(\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|deg|s|ms|%)?\b)/gm;

/**
 * Splits formatted code into lines of syntax-highlighted tokens, including interactive `#HEX` color tokens.
 */
export function tokenizeCodeForHighlight(code: string): CodeToken[][] {
  const lines = String(code || '').replace(/\r\n?/g, '\n').split('\n');
  return lines.map((line) => {
    if (!line) return [{ type: 'plain', text: '' }];
    const tokens: CodeToken[] = [];
    let lastIndex = 0;
    HIGHLIGHT_TOKEN_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null = null;

    while ((match = HIGHLIGHT_TOKEN_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'plain', text: line.slice(lastIndex, match.index) });
      }
      const full = match[0];
      if (match[1]) {
        tokens.push({ type: 'comment', text: full });
      } else if (match[2]) {
        tokens.push({ type: 'string', text: full });
      } else if (match[3]) {
        const normalized = normalizeHex(full);
        if (normalized) {
          tokens.push({ type: 'hex', text: full, hexValue: normalized });
        } else {
          tokens.push({ type: 'plain', text: full });
        }
      } else if (match[4]) {
        tokens.push({ type: 'tag', text: full });
      } else if (match[5]) {
        tokens.push({ type: 'property', text: full });
      } else if (match[6]) {
        tokens.push({ type: 'keyword', text: full });
      } else if (match[7]) {
        tokens.push({ type: 'number', text: full });
      } else {
        tokens.push({ type: 'plain', text: full });
      }
      lastIndex = match.index + full.length;
    }

    if (lastIndex < line.length) {
      tokens.push({ type: 'plain', text: line.slice(lastIndex) });
    }
    return tokens;
  });
}
