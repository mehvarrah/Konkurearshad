export type RichTextToken =
  | {type: 'text'; value: string}
  | {type: 'math-inline'; value: string}
  | {type: 'math-block'; value: string}
  | {type: 'bold'; children: RichTextToken[]}
  | {type: 'italic'; children: RichTextToken[]}
  | {type: 'bold-italic'; children: RichTextToken[]}
  | {type: 'strike'; children: RichTextToken[]}
  | {type: 'code'; value: string};

const isWordChar = (ch: string | undefined): boolean => {
  if (!ch) return false;
  return /[A-Za-z0-9_]/.test(ch);
};

/**
 * Find the closing delimiter for inline math `$...$`, respecting `\$` escapes.
 * Rejects empty bodies or bodies that start/end with whitespace so currency like
 * "$5 and $10" is less likely to be mis-parsed as LaTeX.
 */
function findInlineDollarEnd(input: string, start: number): number {
  let i = start + 1;
  while (i < input.length) {
    const ch = input[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '$') {
      const inner = input.slice(start + 1, i);
      if (inner.length === 0) return -1;
      if (/^\s/.test(inner) || /\s$/.test(inner)) return -1;
      return i;
    }
    i += 1;
  }
  return -1;
}

/**
 * Find closing delimiter `delim` starting after `start + delim.length`.
 * Ignores delimiters preceded by a backslash.
 */
function findClosing(input: string, start: number, delim: string): number {
  let i = start + delim.length;
  while (i <= input.length - delim.length) {
    if (input[i] === '\\') {
      i += 2;
      continue;
    }
    // Skip inline/block math spans so asterisks inside LaTeX don't close markdown
    if (input.startsWith('$$', i)) {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        i = end + 2;
        continue;
      }
    }
    if (input[i] === '$') {
      const end = findInlineDollarEnd(input, i);
      if (end !== -1) {
        i = end + 1;
        continue;
      }
    }
    if (input.startsWith(delim, i)) {
      return i;
    }
    i += 1;
  }
  return -1;
}

/**
 * Pure parser converting mixed Persian/English text containing LaTeX math
 * (`$$...$$`, `\[...\]`, `$...$`, `\(...\)`) and lightweight markdown
 * (`***bold italic***`, `**bold**`, `__bold__`, `*italic*`, `_italic_`,
 * `~~strike~~`, `` `code` ``) into a safe token tree.
 *
 * Snake-case identifiers such as `G_sb`, `C_u`, `H_dr` are intentionally left
 * as plain text rather than parsed as italics.
 */
export function parseRichText(input: string): RichTextToken[] {
  if (!input) return [];
  const tokens: RichTextToken[] = [];
  let buffer = '';
  let i = 0;

  const flushText = () => {
    if (buffer.length > 0) {
      tokens.push({type: 'text', value: buffer});
      buffer = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];

    // Escaped special characters: \$, \*, \_, \`
    if (ch === '\\' && i + 1 < input.length) {
      const next = input[i + 1];

      // LaTeX display math: \[ ... \]
      if (next === '[') {
        const end = input.indexOf('\\]', i + 2);
        if (end !== -1) {
          const expr = input.slice(i + 2, end).trim();
          if (expr.length > 0) {
            flushText();
            tokens.push({type: 'math-block', value: expr});
            i = end + 2;
            continue;
          }
        }
      }

      // LaTeX inline math: \( ... \)
      if (next === '(') {
        const end = input.indexOf('\\)', i + 2);
        if (end !== -1) {
          const expr = input.slice(i + 2, end).trim();
          if (expr.length > 0) {
            flushText();
            tokens.push({type: 'math-inline', value: expr});
            i = end + 2;
            continue;
          }
        }
      }

      if (next === '$' || next === '*' || next === '_' || next === '`' || next === '~') {
        buffer += next;
        i += 2;
        continue;
      }
    }

    // Block math: $$ ... $$
    if (input.startsWith('$$', i)) {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        const expr = input.slice(i + 2, end).trim();
        if (expr.length > 0) {
          flushText();
          tokens.push({type: 'math-block', value: expr});
          i = end + 2;
          continue;
        }
      }
    }

    // Inline math: $ ... $
    if (ch === '$') {
      const end = findInlineDollarEnd(input, i);
      if (end !== -1) {
        const expr = input.slice(i + 1, end);
        flushText();
        tokens.push({type: 'math-inline', value: expr});
        i = end + 1;
        continue;
      }
    }

    // Inline code: ` ... `
    if (ch === '`') {
      const end = input.indexOf('`', i + 1);
      if (end !== -1 && end > i + 1) {
        flushText();
        tokens.push({type: 'code', value: input.slice(i + 1, end)});
        i = end + 1;
        continue;
      }
    }

    // Bold + Italic: *** ... ***
    if (input.startsWith('***', i)) {
      const end = findClosing(input, i, '***');
      if (end !== -1 && end > i + 3) {
        const inner = input.slice(i + 3, end);
        if (!/^\s|\s$/.test(inner)) {
          flushText();
          tokens.push({type: 'bold-italic', children: parseRichText(inner)});
          i = end + 3;
          continue;
        }
      }
    }

    // Bold: ** ... **
    if (input.startsWith('**', i)) {
      const end = findClosing(input, i, '**');
      if (end !== -1 && end > i + 2) {
        const inner = input.slice(i + 2, end);
        if (!/^\s|\s$/.test(inner)) {
          flushText();
          tokens.push({type: 'bold', children: parseRichText(inner)});
          i = end + 2;
          continue;
        }
      }
    }

    // Bold: __ ... __ (avoid matching inside ASCII identifiers)
    if (input.startsWith('__', i) && !isWordChar(input[i - 1])) {
      const end = findClosing(input, i, '__');
      if (end !== -1 && end > i + 2 && !isWordChar(input[end + 2])) {
        const inner = input.slice(i + 2, end);
        if (!/^\s|\s$/.test(inner)) {
          flushText();
          tokens.push({type: 'bold', children: parseRichText(inner)});
          i = end + 2;
          continue;
        }
      }
    }

    // Strikethrough: ~~ ... ~~
    if (input.startsWith('~~', i)) {
      const end = findClosing(input, i, '~~');
      if (end !== -1 && end > i + 2) {
        const inner = input.slice(i + 2, end);
        if (!/^\s|\s$/.test(inner)) {
          flushText();
          tokens.push({type: 'strike', children: parseRichText(inner)});
          i = end + 2;
          continue;
        }
      }
    }

    // Italic: * ... * (avoid matching multiplication like 2 * 3)
    if (ch === '*' && input[i + 1] !== '*') {
      const end = findClosing(input, i, '*');
      if (end !== -1 && end > i + 1) {
        const inner = input.slice(i + 1, end);
        if (!/^\s|\s$/.test(inner)) {
          flushText();
          tokens.push({type: 'italic', children: parseRichText(inner)});
          i = end + 1;
          continue;
        }
      }
    }

    // Italic: _ ... _ (strict word-boundary guard so G_sb, H_dr, C_u stay literal!)
    if (ch === '_' && input[i + 1] !== '_' && !isWordChar(input[i - 1])) {
      const end = findClosing(input, i, '_');
      if (end !== -1 && end > i + 1 && !isWordChar(input[end + 1])) {
        const inner = input.slice(i + 1, end);
        if (!/^\s|\s$/.test(inner) && !inner.includes('__')) {
          flushText();
          tokens.push({type: 'italic', children: parseRichText(inner)});
          i = end + 1;
          continue;
        }
      }
    }

    buffer += ch;
    i += 1;
  }

  flushText();
  return tokens;
}

/**
 * Strip inline markdown/delimiters for short preview strings without ever slicing
 * halfway through a `**bold**` or `$math$` expression.
 */
export function truncateRichText(input: string, maxChars: number): string {
  const tokens = parseRichText(input);
  let out = '';
  for (const t of tokens) {
    let chunk = '';
    if (t.type === 'text' || t.type === 'code') {
      chunk = t.value;
    } else if (t.type === 'math-inline' || t.type === 'math-block') {
      chunk = `$${t.value}$`;
    } else {
      chunk =
        t.type === 'bold'
          ? `**${t.children.map(tokenToPlain).join('')}**`
          : t.type === 'italic'
            ? `*${t.children.map(tokenToPlain).join('')}*`
            : t.type === 'bold-italic'
              ? `***${t.children.map(tokenToPlain).join('')}***`
              : `~~${t.children.map(tokenToPlain).join('')}~~`;
    }

    if (out.length > 0 && out.length + chunk.length > maxChars) {
      return `${out.trimEnd()}…`;
    }
    out += chunk;
  }
  return out;
}

function tokenToPlain(t: RichTextToken): string {
  if (t.type === 'text' || t.type === 'code') return t.value;
  if (t.type === 'math-inline') return `$${t.value}$`;
  if (t.type === 'math-block') return `$$${t.value}$$`;
  return t.children.map(tokenToPlain).join('');
}
