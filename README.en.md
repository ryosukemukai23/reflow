# Reflow

[日本語](README.md) | English

A collection of tools that takes care of the tedious chores of web production entirely inside the browser. Files are never sent to a server; everything is processed locally in your browser.

**Live version: https://reflow-ashen.vercel.app/**

It supports Japanese / English switching and light / dark theme switching.

## Tools

| Tool | Description |
| --- | --- |
| resize | Resize images |
| privacy | Detect personal information and metadata left in HTML and files |
| cleanup | Format code and tidy up unnecessary parts |
| merge | Accept or reject differences between two texts per "group of changes". Supports Undo / Redo |
| path-convert | Bulk-convert reference paths in HTML, CSS, and ZIP files between relative / root-relative / absolute |
| tag-check | Check HTML closing tags (unclosed tags, wrong nesting order, etc.) with line numbers |
| comment-remove | Remove comments from JS / TS / PHP / Python / Ruby / HTML / CSS and more |
| password-base64 | Password generation and Base64 conversion (UTF-8, URL-safe format) |
| dummy-text | Dummy text in Japanese and English |
| dummy-image | Save dummy images and generate `img` tags and URLs |

Tools available only locally (`npm run dev`): saving a site (clone), pre-release checks (check), sitemap inspection and comparison, and a simple security configuration check (seccheck). They communicate with other sites, so they are not included in the public version.

## Tech Stack

- React + TypeScript + Vite (serverless setup)
- Vitest + Testing Library (unit and UI tests)
- Checks with ESLint + TypeScript (`npm run check`)
- GitHub Actions (CI), Vercel (hosting)
- Some tools run as Node CLIs (using Playwright, etc.)

## Design Decisions

**State management and Undo / Redo (merge)**
The logic that splits differences into groups of changes (hunks) is extracted into pure functions, and the accept / reject state is managed with a reducer. The design keeps a history stack, which enables Undo / Redo and keyboard shortcuts. Because logic and UI are separated, each can be tested on its own.

**Not trusting input (security)**

- `dummy-image`, which returns images from a public URL, limits size, text length, and color format, and always escapes text when returning an SVG
- CLIs that inspect other sites (such as seccheck) reject connections to private IPs, pin connections to DNS-verified addresses, refuse redirects to a different origin, and enforce timeouts and fetch size limits
- robots.txt is evaluated according to RFC 9309, and this is shared across the fetching CLIs
- Security headers such as CSP are set in production

**Separating logic from display text (multilingual)**
Logic does not hold any UI sentences; it returns keys or codes. Text is kept in dictionaries (ja / en) under the same keys, and the consistency of the dictionaries is checked by tests.

**Safe path conversion (path-convert)**
It reads a ZIP and rewrites only HTML and CSS. It warns when a referenced target is not in the ZIP, enforces a limit on the extracted size, and warns about dangerous paths and character encodings.

## Design

- The color scheme is navy (#1B2A49), greige (#B5A999), and white. Colors are collected in CSS variables (`src/styles/tokens.css`), and light / dark is switched simply by swapping the variables
- No rounded corners, shadows, or gradients; sections are separated with thin rules and spacing
- At 769px and wider there is a vertical navigation on the left; at 768px and below it becomes a hamburger menu. Its open state is conveyed with `aria-expanded`, and it closes on Esc, on selecting an item, or when the screen is widened
- Only colors that carry meaning, such as added and removed differences and errors, keep a desaturated green and red

## Getting Started

Node 22 or later is required.

```bash
git clone https://github.com/ryosukemukai23/reflow.git
cd reflow
npm install
npm run dev
```

```bash
npm run check   # types, lint, tests
npm run build   # production build
```

To use the local-only CLIs, run `npx playwright install chromium` the first time.

## Structure

```
src/
  app/        Tool registration, layout
  features/   Per-tool implementation (logic, UI, tests)
  i18n/       Japanese / English dictionaries
api/          Vercel functions (dummy image)
cli/          Local-only CLIs
```

## Author

Ryosuke Mukai (GitHub: [ryosukemukai23](https://github.com/ryosukemukai23))

A web developer working on WordPress site building, static-site SCSS implementation, and development with React / Next.js. I built this repository to solve inconveniences I run into in my daily work myself, and I also use it as a place to practice design and testing.
