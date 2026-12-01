# Design tokens

All tokens live in `src/app/globals.css` as CSS custom properties. Tailwind v4 exposes them
through `@theme inline`, so components use utilities such as `bg-surface` or `text-caption` and
never a raw colour.

## Colour

| Token | Utility | Use |
|---|---|---|
| `--background` | `bg-background` | Page background |
| `--foreground` | `text-foreground` | Primary text |
| `--surface` | `bg-surface` | Cards, header, raised areas |
| `--border` | `border-border` | Dividers and card edges |
| `--primary` | `bg-primary` | Primary action, focus ring |
| `--primary-foreground` | `text-primary-foreground` | Text on primary |
| `--muted` | `bg-muted` | Secondary surfaces, hover |
| `--muted-foreground` | `text-muted-foreground` | Secondary text |
| `--destructive` | `bg-destructive` | Errors and destructive actions |
| `--success`, `--warning` | `text-success`, `text-warning` | Status accents |

Colour is never the only signal: pair it with an icon or a text label.

## Type scale (4 steps)

| Token | Utility | Size |
|---|---|---|
| `--text-caption` | `text-caption` | 13 px |
| `--text-body` | `text-body` | 16 px |
| `--text-heading` | `text-heading` | 22 px |
| `--text-display` | `text-display` | 36 px |

## Spacing (3 steps)

| Token | Utility | Size |
|---|---|---|
| `--space-tight` | `gap-tight`, `p-tight` | 8 px |
| `--space-gutter` | `gap-gutter`, `px-gutter` | 16 px |
| `--space-section` | `py-section` | 40 px |

## Radius

`--radius` (10 px) is the default for cards and buttons; `--radius-sm` (6 px) is for inline
elements such as links and tags.

## Accessibility rules

- Focus is always visible: a 2 px `--primary` outline with 2 px offset.
- `prefers-reduced-motion: reduce` disables smooth scrolling and reduces transition durations.
- Text must keep at least 4.5:1 contrast against its background; the token pairs above are
  chosen for that.
