# Theme — Washoe POS (`apps/web`)

## Part 1 — Compact token summary

### Brand / product
- Product: Washoe POS (shoe-wash laundry POS + WMS)
- Look: dark navy UI, blue primary accent, Plus Jakarta Sans

### Colors (`:root` → Tailwind `washoe-*`) — light console (Superdesign)

| Token | Value |
|-------|-------|
| `--washoe-bg` | `#f8fafc` |
| `--washoe-sidebar` | `#ffffff` |
| `--washoe-surface` | `#ffffff` |
| `--washoe-border` | `#e2e8f0` |
| `--washoe-primary` | `#3b82f6` |
| `--washoe-text` | `#0f172a` |
| `--washoe-text-secondary` | `#64748b` |
| `--washoe-text-muted` | `#94a3b8` |
| `--washoe-success` / bg | `#10b981` / `#dcfce7` |
| `--washoe-warning` / bg | `#f59e0b` / `#fef3c7` |

App is **light-mode only** (aligned to Superdesign Washoe POS Light Console).


### Typography
- Font: **Plus Jakarta Sans** (Next `next/font/google`), CSS var `--font-plus-jakarta`
- Mapped in `@theme`: `--font-sans`, `--font-display` → Plus Jakarta
- Weights loaded: 400, 500, 600, 700
- Body: `font-family: var(--font-plus-jakarta), system-ui, sans-serif`
- Common sizes: page titles `text-2xl`/`text-3xl font-semibold`, body `text-sm`, muted labels `text-xs` / `text-[11px]` uppercase tracking

### Radius (common in components)
- Inputs/buttons: `rounded-xl`
- Cards/panels: `rounded-2xl`
- Nav items / badges: `rounded-lg` / `rounded-md`
- Avatar: `rounded-full`
- Scrollbar thumb: `border-radius: 999px`

### Spacing / layout
- Sidebar width: `w-60` (15rem)
- Main padding: `px-8 py-6`
- Topbar padding: `px-8 py-4`
- Card padding: typically `p-5` / `px-5 py-5`

### Shadows
- No elevation shadow system; depth via bordered surfaces on dark bg

### CSS approach
- Tailwind CSS **v4** via `@import "tailwindcss"` + `@theme inline` in `globals.css`
- **No** classic `tailwind.config.ts/js` — theme tokens live in CSS
- PostCSS plugin: `@tailwindcss/postcss` (`postcss.config.mjs`)

---

## Part 2 — Raw source dumps

### `apps/web/src/app/globals.css` (full)

```css
@import "tailwindcss";

:root {
  --washoe-bg: #0b1220;
  --washoe-sidebar: #070b14;
  --washoe-surface: #121a2b;
  --washoe-surface-elevated: #162033;
  --washoe-border: #1c2740;
  --washoe-border-subtle: #152036;
  --washoe-primary: #3b82f6;
  --washoe-primary-hover: #2563eb;
  --washoe-text: #f8fafc;
  --washoe-text-secondary: #94a3b8;
  --washoe-text-muted: #64748b;
  --washoe-success: #34d399;
  --washoe-success-bg: #0f2e24;
  --washoe-warning: #fbbf24;
  --washoe-warning-bg: #3a2a12;
  --washoe-info: #60a5fa;
  --washoe-info-bg: #152a4a;
  --washoe-neutral: #94a3b8;
  --washoe-neutral-bg: #1a2336;
  --washoe-chart-bar: #243047;
  --washoe-chart-bar-active: #3b82f6;
}

@theme inline {
  --color-washoe-bg: var(--washoe-bg);
  --color-washoe-sidebar: var(--washoe-sidebar);
  --color-washoe-surface: var(--washoe-surface);
  --color-washoe-surface-elevated: var(--washoe-surface-elevated);
  --color-washoe-border: var(--washoe-border);
  --color-washoe-border-subtle: var(--washoe-border-subtle);
  --color-washoe-primary: var(--washoe-primary);
  --color-washoe-primary-hover: var(--washoe-primary-hover);
  --color-washoe-text: var(--washoe-text);
  --color-washoe-text-secondary: var(--washoe-text-secondary);
  --color-washoe-text-muted: var(--washoe-text-muted);
  --color-washoe-success: var(--washoe-success);
  --color-washoe-success-bg: var(--washoe-success-bg);
  --color-washoe-warning: var(--washoe-warning);
  --color-washoe-warning-bg: var(--washoe-warning-bg);
  --color-washoe-info: var(--washoe-info);
  --color-washoe-info-bg: var(--washoe-info-bg);
  --color-washoe-neutral: var(--washoe-neutral);
  --color-washoe-neutral-bg: var(--washoe-neutral-bg);
  --font-sans: var(--font-plus-jakarta);
  --font-display: var(--font-plus-jakarta);
}

* {
  box-sizing: border-box;
}

html,
body {
  height: 100%;
}

body {
  margin: 0;
  background: var(--washoe-bg);
  color: var(--washoe-text);
  font-family: var(--font-plus-jakarta), system-ui, sans-serif;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-thumb {
  background: #243047;
  border-radius: 999px;
}

::-webkit-scrollbar-track {
  background: transparent;
}
```

### Tailwind config

No `tailwind.config.ts` / `tailwind.config.js` in `apps/web`. Theme is entirely CSS-first (Tailwind v4 `@theme inline` above).

### `apps/web/postcss.config.mjs` (full)

```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

### Font wiring (`apps/web/src/app/layout.tsx` excerpt)

```tsx
const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
// html className includes `${plusJakarta.variable}`
```
