# expensis.live — landing page

Static single-page site. No build step, no dependencies, no framework.

```
index.html    the whole page (inline CSS, inline SVG, one Google Fonts request)
vercel.json   clean URLs + security headers
```

## Deploy

**From this folder, with the CLI:**

```bash
npm i -g vercel     # once
vercel              # preview deploy
vercel --prod       # production
```

**Or from GitHub:** push this folder to a repo, then import it at
vercel.com/new. Framework preset: **Other**. Leave build command and
output directory empty — Vercel serves `index.html` from the root.

## Custom domain

In the Vercel project: Settings → Domains → add `expensis.live`, then
point the domain's nameservers (or an A / CNAME record) at Vercel as
the dashboard instructs.

## Editing

Everything lives in `index.html`. The palette is the `:root` block at the
top of `<style>` — change those tokens and the whole page follows. The
page is dark-only by design: there is no light palette and no
`prefers-color-scheme` switching.

## Still to wire up

The nav and footer links (`Docs`, `Repo`, `Changelog`) and the two
download buttons point at on-page anchors. Replace those `href`
values with the real URLs before launch.
