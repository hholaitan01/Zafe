# Zafe design system

The source of truth for spacing, color, radius, type, and motion. New screens and
components use these tokens instead of one-off values. The values live as CSS
variables in `app/globals.css`; when a token changes, change it there and here.

The look is a light "trust fintech". The landing page (`app/page.tsx`) is the
reference implementation.

## Color

| Token | Value | Use |
| ----- | ----- | --- |
| `--ink` | `#0F172A` | primary text, the navy trust anchor |
| `--ink-2` | `#334155` | secondary text, labels |
| `--muted` | `#64748B` | tertiary text, captions, hints |
| `--bg` | `#F8FAFC` | page background |
| `--card` | `#FFFFFF` | cards and surfaces |
| `--line` | `#E6EAF0` | hairline borders |
| `--safe` | `#059669` | the brand emerald: money held safe, primary buttons, focus, success |
| `--safe-2` | `#047857` | a darker shade of the same emerald, for hover and depth |
| `--safe-tint` | `#ECFDF5` | safe backgrounds, badges, focus halo |
| `--blue` / `--blue-tint` | `#1E3A8A` / `#EEF2FF` | the completed-order badge |
| `--gold` / `--gold-tint` | `#A16207` / `#FEFCE8` | notices and pending states, used sparingly |
| `--danger` / `--danger-tint` | `#DC2626` / `#FEF2F2` | risk, disputes, errors |

Emerald is a single hue. Use `--safe`, with `--safe-2` for depth. Do not pair it with
a brighter mint or teal such as `#10B981` or `#34D399`. No purple and no decorative
gradients.

## Type

Plus Jakarta Sans in three weights: **600** headings and buttons, **500** labels and
emphasis, **400** body. Body line-height is 1.55. Tight tracking only from 30px up
(`-0.02em`, hero `-0.03em`). Sentence case, no uppercase tracked labels. Tabular
figures (`.mono`) for money and IDs. On the supplier page, Chinese falls back to
PingFang SC / Noto Sans SC through the `.zh` stack.

| Token | Size | Use |
| ----- | ---- | --- |
| `--t-hero` | `clamp(34px, 6vw, 52px)` | landing hero |
| `--t-xl` | `30px` | h1 |
| `--t-lg` | `22px` | h2 |
| `--t-md` | `17px` | h3, lead paragraph |
| `--t-sm` | `15px` | body, buttons |
| `--t-xs` | `13px` | labels, captions, badges, hints |

## Radius

| Token | Value | Use |
| ----- | ----- | --- |
| `--r-sm` | `8px` | buttons, inputs, badges, notes |
| `--r` | `14px` | cards |
| `--r-pill` | `999px` | step dots, spinner |

## Spacing

A 4px scale: `--s1` 4, `--s2` 8, `--s3` 12, `--s4` 16, `--s5` 24, `--s6` 32,
`--s7` 48, `--s8` 80. Page gutter and card padding are `--s5`. Stacked elements sit
`--s4` apart, larger groups `--s6`. Landing sections get `--s8` above and below.

## Depth

Soft shadows on a light canvas. `--shadow-sm` for cards, `--shadow` for the hero
preview and card hover. No skeuomorphism or neumorphism.

## Motion

- One easing everywhere: `--ease`, `cubic-bezier(.22, 1, .36, 1)`.
- Hover and press: 120–160ms. Buttons press to `scale(0.98)`. Hover changes color,
  border, or shadow, with no glow.
- Arrival: `.fade-up`, 8px over 0.5s, siblings 60ms apart.
- Every animation serves a purpose (state change, arrival, progress), and all of them
  are off under `prefers-reduced-motion`.

## Icons

SVG line icons sized to the text beside them (16px inline, stroke 1.5). No emoji in
headings or as controls, no sparkles, no non-functional social icons.

## Component conventions

- Every page except the supplier link (`/s/[token]`) has the shared top bar
  (`app/_ui/TopBar.tsx`), and every page has its title at the top of the content
  column. A standalone form's main action is a full-width `.btn-primary`.
- Async actions show a state: buttons read "Saving…", and data-heavy sections use
  `.skeleton` while they load.
- Copy is plain and specific. Prefer periods and colons to em dashes. No vague hype,
  fake testimonials, or placeholder names.
