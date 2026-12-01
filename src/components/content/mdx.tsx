import type { ReactNode } from "react";

import { Callout } from "./callout";
import { CodeBlock } from "./code-block";
import { Diagram } from "./diagram";

function H2({ id, children }: { id?: string; children?: ReactNode }) {
  return (
    <h2 id={id} className="mb-3 mt-8 scroll-mt-24 text-heading font-semibold">
      {children}
    </h2>
  );
}

function H3({ id, children }: { id?: string; children?: ReactNode }) {
  return (
    <h3 id={id} className="mb-2 mt-6 scroll-mt-24 text-body font-semibold">
      {children}
    </h3>
  );
}

export const mdxComponents = {
  h2: H2,
  h3: H3,
  p: ({ children }: { children?: ReactNode }) => <p className="my-3">{children}</p>,
  ul: ({ children }: { children?: ReactNode }) => (
    <ul className="my-3 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }: { children?: ReactNode }) => (
    <ol className="my-3 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  li: ({ children }: { children?: ReactNode }) => <li>{children}</li>,
  a: ({ href, children }: { href?: string; children?: ReactNode }) => (
    <a href={href} className="rounded-small underline underline-offset-2">
      {children}
    </a>
  ),
  code: ({ children }: { children?: ReactNode }) => (
    <code className="rounded-small bg-muted px-1 py-0.5 font-mono text-caption">{children}</code>
  ),
  pre: CodeBlock,
  blockquote: ({ children }: { children?: ReactNode }) => (
    <blockquote className="my-4 border-l-4 border-border pl-4 text-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-8 border-border" />,
  table: ({ children }: { children?: ReactNode }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-caption">{children}</table>
    </div>
  ),
  thead: ({ children }: { children?: ReactNode }) => (
    <thead className="border-b border-border text-left">{children}</thead>
  ),
  tbody: ({ children }: { children?: ReactNode }) => <tbody>{children}</tbody>,
  tr: ({ children }: { children?: ReactNode }) => (
    <tr className="border-b border-border last:border-0">{children}</tr>
  ),
  th: ({ children }: { children?: ReactNode }) => (
    <th className="px-2 py-1 font-semibold">{children}</th>
  ),
  td: ({ children }: { children?: ReactNode }) => <td className="px-2 py-1">{children}</td>,
  Callout,
  Diagram,
};
