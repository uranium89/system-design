import { slugify, uniqueSlug } from "./toc";

interface MdastNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdastNode[];
  data?: { hProperties?: Record<string, unknown> };
}

function textOf(node: MdastNode): string {
  if (typeof node.value === "string") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

/**
 * Adds ids to h2/h3 nodes using the same slug rules as extractToc, so the
 * table of contents and the rendered headings cannot drift.
 */
export function remarkHeadingIds() {
  return (tree: MdastNode): void => {
    const used = new Set<string>();

    const walk = (node: MdastNode): void => {
      if (node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
        const text = textOf(node).trim();
        if (text) {
          const id = uniqueSlug(slugify(text), used);
          node.data = {
            ...node.data,
            hProperties: { ...node.data?.hProperties, id },
          };
        }
      }
      node.children?.forEach(walk);
    };

    walk(tree);
  };
}
