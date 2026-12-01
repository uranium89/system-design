import * as React from "react";

import { CopyButton } from "./copy-button";

interface Extracted {
  code: string;
  language: string;
}

function walk(node: React.ReactNode, result: { code: string; language?: string }): void {
  if (typeof node === "string" || typeof node === "number") {
    result.code += String(node);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((child) => walk(child, result));
    return;
  }
  if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(node)) {
    const className = node.props.className;
    if (typeof className === "string" && className.startsWith("language-")) {
      result.language = className.slice("language-".length);
    }
    walk(node.props.children, result);
  }
}

function extract(children: React.ReactNode): Extracted {
  const result: { code: string; language?: string } = { code: "" };
  walk(children, result);
  return { code: result.code.replace(/\n$/, ""), language: result.language ?? "text" };
}

/** Renders an MDX fenced code block with a language label and a copy button. */
export function CodeBlock({ children }: { children?: React.ReactNode }) {
  const { code, language } = extract(children);

  return (
    <div className="my-4 overflow-hidden rounded-base border border-border bg-muted">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1">
        <span className="font-mono text-caption uppercase tracking-wide text-muted-foreground">
          {language}
        </span>
        <CopyButton code={code} />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-caption leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
