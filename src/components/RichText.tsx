import {Fragment, useMemo} from 'react';
import katex from 'katex';
import {parseRichText, type RichTextToken} from '../utils/richTextParser';

interface RichTextProps {
  text: string;
  className?: string;
}

function renderLatex(expr: string, displayMode: boolean): string {
  return katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    trust: false,
    output: 'htmlAndMathml',
  });
}

function renderTokens(tokens: RichTextToken[], keyPrefix: string) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'text':
        return <Fragment key={key}>{token.value}</Fragment>;
      case 'math-inline':
        return (
          <span
            key={key}
            dir="ltr"
            className="katex-inline"
            dangerouslySetInnerHTML={{__html: renderLatex(token.value, false)}}
          />
        );
      case 'math-block':
        return (
          <div
            key={key}
            dir="ltr"
            className="katex-block"
            dangerouslySetInnerHTML={{__html: renderLatex(token.value, true)}}
          />
        );
      case 'bold':
        return (
          <strong key={key} className="font-bold">
            {renderTokens(token.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderTokens(token.children, key)}
          </em>
        );
      case 'bold-italic':
        return (
          <strong key={key} className="font-bold">
            <em className="italic">{renderTokens(token.children, key)}</em>
          </strong>
        );
      case 'strike':
        return (
          <del key={key} className="line-through opacity-75">
            {renderTokens(token.children, key)}
          </del>
        );
      case 'code':
        return (
          <code
            key={key}
            dir="ltr"
            className="inline-block rounded-sm bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[0.9em] text-[#0F766E]"
          >
            {token.value}
          </code>
        );
    }
  });
}

export function RichText({text, className}: RichTextProps) {
  const tokens = useMemo(() => parseRichText(text), [text]);
  if (!className) return <>{renderTokens(tokens, 'rt')}</>;
  return <span className={className}>{renderTokens(tokens, 'rt')}</span>;
}

interface MathBlockProps {
  expr: string;
  display?: boolean;
  className?: string;
}

export function MathExpr({expr, display = false, className}: MathBlockProps) {
  const html = useMemo(() => renderLatex(expr, display), [expr, display]);
  if (display) {
    return (
      <div
        dir="ltr"
        className={`katex-block ${className ?? ''}`}
        dangerouslySetInnerHTML={{__html: html}}
      />
    );
  }
  return (
    <span
      dir="ltr"
      className={`katex-inline ${className ?? ''}`}
      dangerouslySetInnerHTML={{__html: html}}
    />
  );
}
