# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal portfolio site for Oluwamurewa Oyetoro (Eddy Jordan) — ML Engineer, Full-Stack
Developer, Designer, and Artist. Astro + Tailwind CSS v4, built as a fully static site and
deployed to both GitHub Pages (under a non-root path) and Vercel.

## Commands

```sh
npm install       # install dependencies
npm run dev       # dev server at localhost:4321 (serves under the /ej-nexus-portfolio/ base path)
npm run build     # production build to ./dist/
npm run preview   # preview the production build locally
```

There is no test suite or linter configured in this project.

## Architecture

**Single-page site, component-per-section.** `src/pages/index.astro` assembles the entire
homepage by importing and stacking section components from `src/components/` in order
(Header, Showcase, Hero, About, Skills, Projects, DesignGallery, ArtGallery, Resume, Contact,
Footer). Each section component owns its own `id` (e.g. `id="projects"`) that the nav bar
scrolls to. There's a second real page, `src/pages/resume.astro`, which reuses
`Header`/`Footer` and renders the full CV inline.

**Content lives in `src/data/`, not hardcoded in components.** `projects.ts`, `art.ts`, and
`design.ts` export typed arrays that `Projects.astro`, `ArtGallery.astro`, and
`DesignGallery.astro` map over. To add/edit a project or artwork, edit the data file,
don't touch the component markup.

- `projects.ts` entries carry a `categories` array (`"ml"` / `"fullstack"` / `"design"`)
  that drives the client-side filter buttons in `Projects.astro`, and an `id={project.slug}`
  on each card (also what `CommandPalette.astro` links to). `featured: true` spans the card
  full-width in the grid and adds a "Featured" badge. Most projects use a single `liveUrl`,
  but a project with more than one deployed service (e.g. two separate demos) should use
  the `demos: { label, url }[]` array instead, `Projects.astro` renders one button per
  entry.
- `art.ts` / `design.ts` entries reference images by filename only
  (`file: "art-01-fury.jpg"`), resolved against `src/assets/art/` / `src/assets/design/`
  respectively, see the image pipeline note below. `DesignGallery.astro` shares
  `ArtGallery.astro`'s masonry layout (CSS columns, `break-inside-avoid`) and lightbox
  pattern, with every element id prefixed `design-` so the two galleries' lightboxes can
  coexist on the same page without id collisions. It diverges on one thing deliberately:
  `DesignGallery` shows an always-visible caption (title + client + type) below each
  thumbnail rather than `ArtGallery`'s hover-only overlay, since flyer work reads better
  with the client/context visible without requiring hover (and works on touch devices).

**Art/design images are optimized through `astro:assets`, not served raw from `public/`.**
Source files live in `src/assets/art/` and `src/assets/design/`. The gallery components glob
them with `import.meta.glob(...)` (design's pattern covers multiple extensions:
`*.{webp,png,jpg,jpeg}`, art's is `*.jpg` only), match each to its data-file entry by
filename, and render them through Astro's `<Image>` component (responsive `widths`, `webp`
format) for the grid, plus `getImage()` to pre-render a full-size webp URL for the lightbox.
Adding new artwork/design work means dropping the file in the matching `src/assets/`
subfolder **and** adding a matching entry to the data file, the component throws a build
error if an entry has no matching asset.

**Critical gotcha: the site is deployed under a base path, not root, and that path
differs per host.** This project deploys to both GitHub Pages and Vercel from the same
`main` branch. GitHub Pages serves it as a project site under a subpath
(`base: '/ej-nexus-portfolio/'`); Vercel serves it from its own domain root (`base: '/'`).
`astro.config.mjs` picks between them at build time by checking `process.env.VERCEL`
(set automatically by Vercel, absent in the GitHub Actions runner), so there is no manual
toggle to remember when deploying, but it does mean `base` is never a fixed string you can
assume while reading the code. Every internal link/asset reference that isn't handled by
`astro:assets` must be built from `import.meta.env.BASE_URL`, never a bare `/path` or bare
`#hash`:

- Bare `href="#about"` only works from the homepage — it silently no-ops on any other page
  (this broke nav on `/resume` once already; fixed by prefixing every nav link with
  `${BASE}#about`, see `Header.astro`).
- Asset paths must be `${BASE}${path.replace(/^\//, "")}`, and `base` in
  `astro.config.mjs` must end in a trailing slash — Astro does not add one automatically,
  so `BASE_URL` + a path without careful slash handling produces broken concatenations
  like `/ej-nexus-portfolioimages/...` (this exact bug shipped once and broke every art
  image, the resume download, and the favicon simultaneously, back when art images were
  still served from `public/`).

When adding any new internal link or download href, follow the existing pattern
(`const BASE = import.meta.env.BASE_URL` at the top of the component) rather than
hand-writing a path.

**Client-side interactivity is vanilla JS in `<script>` tags**, not a UI framework — there's
no React/Vue/Svelte integration installed. See `Header.astro` (mobile menu toggle),
`Projects.astro` (category filter buttons, toggles `display: none` on card elements),
`ArtGallery.astro` / `DesignGallery.astro` (lightbox with keyboard nav, built with
`<script define:vars>` to pass gallery data into plain JS), `Hero.astro` (count-up
animation on the stat numbers, triggered by `IntersectionObserver`), and
`CommandPalette.astro` (Cmd/Ctrl+K fuzzy-searchable nav, see below).

**Astro View Transitions (`<ClientRouter />`, wired up in `Layout.astro`) are enabled**,
so navigating Home ↔ `/resume` swaps content in place instead of a hard reload. This is the
single biggest thing to understand before touching any script in this codebase, because it
breaks assumptions that would otherwise be safe:

- A plain `<script>` tag (no `define:vars`) is bundled as a JS module by Astro, and module
  scripts only execute **once per browser session**, not once per navigation. Any init logic
  that used to run implicitly at the top of the script now has to run on the
  `astro:page-load` event instead, which fires on both the first load and every later
  transition. Every interactive component in this codebase follows this pattern:
  `function init() { ... } document.addEventListener("astro:page-load", init);`. When adding
  a new one, follow it too, don't rely on top-level execution.
- A script using `define:vars` (needed to pass server-computed data into client JS, see the
  two gallery lightboxes) is forced inline, and inline scripts **are** re-executed by the
  router on every transition. Naively wrapping that re-executing code in the same
  `astro:page-load` pattern would re-register `document`-level listeners (like the
  lightbox's `keydown` handler) on every visit, compounding with each navigation. Both
  galleries guard their one-time setup behind a `window.__xInitialized` flag, while the
  parts that must re-bind to that page's freshly-swapped elements (`init()`, re-querying
  thumbnails/lightbox) still run on every `astro:page-load`.
- Elements that must survive navigation with their references and state intact (rather than
  being torn down and recreated like everything else) need `transition:persist` *and* an
  `id` so Astro can match the old node to the new one. `CommandPalette.astro`'s trigger
  button and overlay use this, they're genuinely the same UI on every page, re-querying/
  re-binding them on each transition isn't just unnecessary, it's actively wrong (their
  open/closed state would reset mid-navigation). Without `transition:persist`, Astro's
  router replaces even byte-identical markup across navigations by default, discovered the
  hard way: the command palette's cached element references went stale after a single round
  trip until this was added.
- A window-level listener (unlike per-element ones) must still only ever be attached once,
  since `window`/`document` persist across transitions even when the elements they act on
  don't. `ScrollEffects.astro`'s scroll listener (for parallax) guards itself with
  `window.__scrollListenerAttached`; the `[data-reveal]`/`[data-magnetic]`/`[data-tilt]`
  per-element listeners it also sets up don't need this, since they attach to elements that
  get discarded and freshly recreated each navigation anyway.

When adding any new interactive component, verify it survives a Home → `/resume` → Home
round trip (or more) before considering it done, not just a single fresh load, several of
the bugs above only appear on the second visit to a page.

**Scroll/pointer effects are centralized in `ScrollEffects.astro`**, loaded once from
`Layout.astro` so every page gets it. It drives several independent data-attribute-driven
behaviors, all skipped under `prefers-reduced-motion`:

- `[data-reveal]`: fade/rise into view via `IntersectionObserver`, optionally staggered per
  grid item with an inline `style="--reveal-delay: Nms"`.
- `[data-parallax="0.2"]`: rAF-throttled scroll-linked drift, speed set per element (used on
  Hero's decorative background blobs).
- `[data-magnetic]`: nudges toward the cursor within a small radius on hover, snaps back on
  leave (every primary CTA button across the site).
- `[data-tilt]`: subtle perspective tilt following the cursor (project cards).

Add new scroll/pointer effects by putting the attribute on the element in its own
component, don't duplicate the observer/listener logic elsewhere.

**Command palette (`CommandPalette.astro`, mounted inside `Header.astro` so its trigger
sits in the navbar)** opens on Cmd/Ctrl+K or a click, with full keyboard nav (arrows, Enter,
Escape). Its command list (section jumps, every project via `#${project.slug}`, contact
links) is rendered as real, pre-built `<a>`/`<button>` elements at build time with a
`data-keywords` attribute each; the search box just toggles their `display` based on a
substring match, there's no client-side data structure or fuzzy-match library involved.

**The site is dark-themed only, there is no light mode or toggle.** An earlier version
supported both via `<html data-theme="light"|"dark">` and a `ThemeToggle.astro` button;
that was deliberately removed (it made the site feel slower/heavier on mobile along with
other work in the same pass), along with every `:root[data-theme="light"]` /
`@media (prefers-color-scheme: light)` CSS override and the pre-paint theme-detection
script in `Layout.astro`. `src/styles/global.css`'s `@theme` block now defines the single,
permanent value for every color token. Tailwind v4 still generates every utility
(`bg-ink-900`, `text-white`, `border-white/10`, etc.) as a reference to its `--color-*`
custom property rather than a baked-in hex value, that's what lets `BackgroundCycler.astro`
(below) repaint the accent colors site-wide without touching component markup, it's just no
longer also doing double duty for a light palette. `--color-ink-950` remains split from
`--color-surface` as two separate tokens (`ink-950` for text on the fixed violet→cyan
gradient CTAs, `surface` for page/overlay backgrounds), that split predates the light-mode
removal and isn't about theming, don't collapse them into one token.

**`BackgroundCycler.astro` (mounted once in `Layout.astro`, `transition:persist`) rotates a
full-viewport fixed background through `src/data/backgrounds.ts`'s 5 scenes every 10s, and
reassigns the site's entire accent gradient to match whichever scene is showing.**

- `--accent-a` / `--accent-b` are the two gradient stops, defaulting to the original
  violet/cyan brand pair. `--color-violet-glow`, `--color-cyan-glow`, **and Tailwind's own
  `--color-violet-500` / `--color-cyan-400`** are all defined in `global.css`'s `@theme`
  block as references to these two variables, not literal hex values. Every CTA button in
  the codebase uses the literal Tailwind utility classes `from-violet-500 to-cyan-400`
  (verified: every single occurrence across the codebase is this one gradient pairing,
  nothing depends on Tailwind's actual violet-500/cyan-400 hues), so redefining those two
  default-palette tokens means the whole site's buttons, badges, glow blobs, eyebrow labels,
  and `.gradient-text` all repaint on every background change with zero markup edits.
  `BackgroundCycler`'s script sets `--accent-a`/`--accent-b` via `root.style.setProperty(...)`
  (inline style, so it wins over the `@theme` defaults) in lockstep with the image crossfade.
- `.bg-cycler-scrim` sits between the photos and the page content so every existing
  `.glass` card, and any text that sits directly on the background with no card behind it
  (Hero's heading/paragraph, a section's eyebrow label and `<h2>`), stays legible. It's a
  single fixed `rgba(7,7,11,...)` gradient (no longer theme-conditional, see above). The
  opacity stops (~0.62 to 0.84) are deliberately low enough that the photo reads as a real,
  fairly visible background rather than a barely-there tint, tuned by checking Hero's
  un-carded heading/paragraph text against several scenes before settling on these values,
  don't lower them further without rechecking that.
- Like the two gallery lightboxes, this component's script uses `define:vars` (to receive
  the pre-resolved image URLs from `getImage()`), which Astro's router re-executes on every
  transition; the whole thing is guarded behind `window.__bgCyclerInitialized` for the same
  reason theirs are. Unlike them, the root `#bg-cycler` element also carries
  `transition:persist`, so the rotation continues uninterrupted (not reset to scene 0) across
  a Home ↔ `/resume` navigation, this was deliberate here (an ambient site-wide background
  should feel continuous), not just a leftover from copying the gallery pattern.
- `prefers-reduced-motion` stops the rotation interval entirely (scene 0 shown statically)
  rather than disabling the feature outright, since a single static photo isn't itself a
  motion concern.

**`Hero3D.astro` (rendered inside `Hero.astro`, between the CTA buttons and the stat row)
is the one component in this codebase that uses a real dependency, `three`, rather than
plain DOM APIs.** It draws a draggable, auto-rotating wireframe icosahedron (a transparent
core mesh plus a wireframe overlay, two colored point lights) into a `<canvas>`, synced to
the same `--accent-a`/`--accent-b` custom properties `BackgroundCycler` drives, so the
object's color follows the current background scene like everything else does. A few things
matter if you touch it:

- It is **not** marked `transition:persist`, Hero itself doesn't survive navigation (it
  only exists on the homepage), so the canvas element, and the WebGL context bound to it,
  get torn down whenever the router navigates away and recreated fresh whenever it navigates
  back. The script therefore can't use the usual "set up once, re-bind on every
  `astro:page-load`" pattern the galleries use, every `astro:page-load` has to do a full
  teardown-then-rebuild: cancel the running `requestAnimationFrame` loop, disconnect the
  `ResizeObserver`, remove the pointer listeners, and call `renderer.dispose()` on whatever
  the previous visit created, tracked via a single `window.__hero3dState` object, before
  constructing a new `THREE.Scene`/`WebGLRenderer` for the new canvas. Skipping this would
  leak a running render loop (and its WebGL context) every time the component unmounts.
  `teardown()` also runs on `astro:before-swap` (not just defensively at the top of `init()`),
  so the old loop stops before the old canvas is even removed from the DOM, not after.
- Drag-to-rotate is hand-rolled with Pointer Events (`pointerdown`/`pointermove`/`pointerup`,
  plus `setPointerCapture` so the drag keeps tracking even if the cursor leaves the canvas),
  not `three/examples/jsm/controls/OrbitControls`, to avoid pulling in Three's examples
  tree for something this simple. Releasing the drag leaves the object's last angular
  velocity in place and lets it decay (`* 0.97` per frame), then eases back into the idle
  auto-rotation speed, rather than snapping to a stop.
- The accent color sync sets a *target* color from the CSS custom properties every 500ms
  and `lerp`s the actual material/light colors toward it a little every frame, rather than
  snapping the color once per read. Snapping would make the object's color jump instantly
  in lockstep with the 500ms poll instead of drifting smoothly the way `BackgroundCycler`'s
  own CSS-transitioned accent usage does elsewhere (`.gradient-text`, buttons).
- `prefers-reduced-motion` stops the idle auto-rotation (velocity decays to zero and stays
  there) but still allows drag, same philosophy as the rest of the site: kill ambient motion,
  keep motion the user directly asked for.

**`Showcase.astro` (rendered in `index.astro` before `Hero`, homepage only) is a plain,
scroll-in strip of this portfolio's own project screenshots.** It replaced an earlier
three.js scroll-jacked "ribbon" version that spiraled the same screenshots through 3D space,
that version was removed for being too slow on mobile (full WebGL scene, 8 textured meshes
with per-vertex curve bending re-rendered every frame). `Showcase.astro` deliberately adds
zero new JavaScript, it's markup and CSS only, reusing `ScrollEffects.astro`'s existing
`[data-reveal]`/`[data-tilt]`/`[data-parallax]` attributes the same way `Projects.astro` and
`DesignGallery.astro` already do. A few things matter if you touch it:

- Card images live in `src/assets/showcase/*.jpg` and **do** go through `astro:assets`
  (`<Image>`, responsive `widths`, webp), unlike the deleted ribbon version's raw
  `public/` files, there's no WebGL texture here that would have required a plain URL.
  `src/data/showcase.ts` maps each card to a project slug, title, and filename; the
  component glob-matches by filename against the assets folder and throws a build error on
  a mismatch, the same convention `art.ts`/`design.ts` already use.
  `house-price-prediction.jpg` is a generated placeholder (`scripts/gen-showcase-placeholder.mjs`,
  rasterized with `sharp`) since that project has no live demo to screenshot; the other 7 are
  real screenshots of this portfolio's own live project URLs.
- The strip is a horizontally-scrolling flex row (`overflow-x-auto`, `snap-x`), not a
  scroll-jacked 900vh track, it sits in normal document flow at roughly one viewport of
  height. Each card is a plain `<a href={`${BASE}#${slug}`}>`, no hover-triggered JS pill,
  the title is always visible below the thumbnail (same reasoning `DesignGallery.astro`
  gives for its own always-visible caption: works on touch devices without requiring hover).
  The native scrollbar is hidden via `scrollbar-width: none` / `::-webkit-scrollbar { display:
  none }`, scrolling still works by touch/trackpad/drag, there's just no visible track.
- Because it has no client script of its own, it needs none of the teardown/rebuild
  machinery `Hero3D.astro` and the deleted ribbon component required for Astro view
  transitions, `[data-reveal]`/`[data-tilt]`/`[data-parallax]` already handle re-binding
  correctly per `astro:page-load` as part of `ScrollEffects.astro`.

**Contact form posts directly to Formspree** (no backend in this repo). The endpoint is a
hardcoded constant `FORMSPREE_ENDPOINT` in `Contact.astro`; the submit handler does a
`fetch()` and falls back to an inline message if the endpoint still contains the
`YOUR_FORM_ID` placeholder.

**Site copy avoids em-dashes.** All visible text (headings, descriptions, project/art data
in `src/data/`) was deliberately rewritten to use commas instead of em-dashes as
punctuation. Hyphens inside compound words (`full-stack`, `e-commerce`, `self-updating`)
are unaffected, only the standalone `—` punctuation mark. Keep new copy consistent with
this rather than reaching for an em-dash.

## Deployment

Two independent deploy targets build from the same `main` branch; see the base-path note
above for how they coexist.

- **GitHub Pages**: `.github/workflows/deploy.yml` builds and deploys on every push to
  `main` via `actions/deploy-pages`. This workflow does **not** handle one-time repo
  settings: GitHub Pages must be manually set to **Source: GitHub Actions** in repo
  Settings → Pages before the first deploy will succeed (a push before this is done builds
  fine but fails at the deploy step). If the repo is ever renamed or forked under a
  different name/owner, the GitHub Pages branch of `site`/`base` in `astro.config.mjs`
  needs to be updated to match.
- **Vercel**: no adapter needed since the site is fully static (`output: 'static'`,
  the default). `vercel.json` pins `framework: "astro"` and the build command/output
  directory, but Vercel would auto-detect these anyway. No environment variables are
  required. If the production domain changes, update the Vercel branch of `site` in
  `astro.config.mjs` (cosmetic only; `base` stays `'/'` regardless of domain).
