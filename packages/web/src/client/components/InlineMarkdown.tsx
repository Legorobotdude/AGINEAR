import React from 'react';

interface Token {
  type: 'text' | 'bold' | 'italic' | 'code' | 'link';
  content: string;
  href?: string;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  // Order matters: bold (**) before italic (*), and backtick before the rest
  const pattern = /(`[^`]+`)|(\*\*(.+?)\*\*)|(\*(.+?)\*)|(_(.+?)_)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }

    if (match[1]) {
      tokens.push({ type: 'code', content: match[1].slice(1, -1) });
    } else if (match[2]) {
      tokens.push({ type: 'bold', content: match[3] });
    } else if (match[4]) {
      tokens.push({ type: 'italic', content: match[5] });
    } else if (match[6]) {
      tokens.push({ type: 'italic', content: match[7] });
    } else if (match[8]) {
      tokens.push({ type: 'link', content: match[9], href: match[10] });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return tokens;
}

export function InlineMarkdown({ text }: { text: string }): React.ReactElement {
  const tokens = tokenize(text);

  return (
    <>
      {tokens.map((token, i) => {
        switch (token.type) {
          case 'bold':
            return <strong key={i}>{token.content}</strong>;
          case 'italic':
            return <em key={i} className="text-slate-400">{token.content}</em>;
          case 'code':
            return (
              <code key={i} className="px-1 py-0.5 rounded bg-slate-700/50 text-cyan-300 text-xs font-mono">
                {token.content}
              </code>
            );
          case 'link':
            return (
              <a
                key={i}
                href={token.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {token.content}
              </a>
            );
          default:
            return <span key={i}>{token.content}</span>;
        }
      })}
    </>
  );
}
