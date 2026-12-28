# Freeborn Field

The design system showcase for Freeborn Labs. Explore continuous corners, flowing selection indicators, expressive status shapes and spacing. Test the Svelte controls in a local issue list and an appearance editor.

![Field landscape](static/meadow.webp)

## Development

Use Node 24 and the pnpm version in package.json.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Verification

```sh
pnpm lint
pnpm check
pnpm build
pnpm exec playwright install chromium
pnpm test
```

Run `pnpm format` before committing. CI checks formatting, Svelte diagnostics, the static build and Chromium interactions on desktop and phone. Compare the screenshots in the workflow artifact when changing layout or art.

## Design and implementation

- [Tokens](src/lib/tokens.json) keep palette and shape references independent of the renderer.
- [Foundations](src/lib/Foundations.svelte) demonstrates geometry with live SVG.
- [Components](src/lib/Playground.svelte) uses the same Svelte primitives as the [examples](src/lib/Examples.svelte).
- Use the same text-free landscape for the full-height hero and workspace cover. Preserve the glass entering the grass and the open sky around the heading. Keep reduced motion available.

Deploy the generated `build/` directory at the root of a static host. The examples use in-memory data and require no credentials. This repository contains the web showcase. It does not publish a component package or include a desktop runtime.
