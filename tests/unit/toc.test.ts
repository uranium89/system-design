import { describe, expect, it } from "vitest";

import { extractToc } from "@/lib/content/toc";

const markdown = `# Page title

Intro text.

## First heading

Some text.

### A nested heading

\`\`\`text
## Not a heading, inside a fence
\`\`\`

## Second heading

#### Too deep to include

## First heading

Another paragraph.
`;

describe("extractToc", () => {
  it("returns h2/h3 headings in document order and ignores h1/h4", () => {
    expect(extractToc(markdown).map((entry) => entry.text)).toEqual([
      "First heading",
      "A nested heading",
      "Second heading",
      "First heading",
    ]);
  });

  it("records depth 2 or 3", () => {
    expect(extractToc(markdown).map((entry) => entry.depth)).toEqual([2, 3, 2, 2]);
  });

  it("dedupes repeated titles to x and x-2", () => {
    expect(extractToc(markdown).map((entry) => entry.id)).toEqual([
      "first-heading",
      "a-nested-heading",
      "second-heading",
      "first-heading-2",
    ]);
  });

  it("ignores headings inside fenced code blocks", () => {
    const ids = extractToc(markdown).map((entry) => entry.id);
    expect(ids).not.toContain("not-a-heading-inside-a-fence");
  });

  it("strips punctuation, inline code and emphasis from slugs and text", () => {
    const toc = extractToc("## Use `cache` **before** the database!");
    expect(toc).toEqual([{ id: "use-cache-before-the-database", text: "Use cache before the database!", depth: 2 }]);
  });

  it("returns an empty list for content without h2/h3", () => {
    expect(extractToc("# Only a title\n\nText.")).toEqual([]);
  });
});
