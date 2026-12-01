# Learn: reading experience

## Layout

- `/learn` is a two-column module grid (one column below 640 px). Each card shows the module
  number, title, summary, lesson count, total minutes and competency tags.
- `/learn/[moduleId]` shows the module summary, a Start action and the ordered lesson list.
- `/learn/[moduleId]/[lessonId]` uses a two-column grid at 1024 px and wider: article plus a
  sticky table of contents. Below 1024 px the article is full width and the TOC is omitted.

## Reading

- Reading time is computed from the MDX body at 200 words per minute, rounded up, minimum one
  minute. The frontmatter `minutes` value is authoring metadata and is shown on lists only.
- Headings h2/h3 get ids from the same slug function that builds the TOC, so a link always
  lands on the heading it names. Duplicate titles become `x`, `x-2`, `x-3`.
- Code blocks show a language label and a copy button; long lines scroll inside the block, never
  the page.
- `Callout` has three variants (note, warning, trade-off) and always renders a text label, not
  colour alone.

## Motion and keyboard

- Anchor navigation uses CSS `scroll-behavior: smooth`, switched to `auto` under
  `prefers-reduced-motion: reduce`.
- The TOC is a list of real links and marks the current section with `aria-current="true"`.
- Focus is visible on every interactive element; the skip link is the first tab stop.
