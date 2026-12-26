# aFina product site

Static, bilingual reference for the [Evolution CMS aFina ecosystem](https://github.com/topics/evolution-cms-afina). The site runs independently of the CMS. The packages described here require Evolution CMS.

## Run locally

Use Node.js 22+ and npm. The generator and unit tests need no downloads.

```sh
npm run build
npm test
npm run preview
```

Open [English](http://127.0.0.1:8640/) or [Ukrainian](http://127.0.0.1:8640/uk/). Rebuild after edits. The checked-in catalog, mock checkout walkthrough and two template previews are the site’s seed data. No database or credentials are required.

For Docker, stop any preview on port 8640 first. In MSYS2 Bash run

```sh
docker.exe compose up -d --build
docker.exe compose down
```

The second command stops the preview when finished. Compose builds `afina-site:local` and serves the generated files through unprivileged nginx. The Docker demos described on the website are separate projects. Each demo’s `bin/demo.sh up` builds its own services, seeds test accounts, verifies them and prints local URLs. Use isolated development machines and fictional data.

## GitHub Pages deployment

The `Build and deploy Pages` workflow tests and builds on pushes to `main` and manual dispatch, then publishes `dist/` with GitHub's official Pages artifact and deployment actions. In repository Settings → Pages, select GitHub Actions as the build and deployment source. The production build uses `SITE_URL=https://afina.artur.work`; the checked-in `assets/CNAME` configures the custom domain.

Set DNS for `afina.artur.work` at your DNS provider. For an apex domain, create the four GitHub Pages A records (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and optionally the matching AAAA records. For a subdomain, create a CNAME to `elcreator.github.io`. Verify the domain in GitHub Pages settings and enable Enforce HTTPS after DNS resolves. DNS propagation can take time.

For the default project URL, build with `SITE_URL=https://elcreator.github.io` and `BASE_PATH=/afina-site`; generated assets, language links, canonical URLs and sitemap entries then include that subpath. For the custom domain root, leave `BASE_PATH` unset. GitHub Pages does not support custom HTTP response security headers. The pages include a CSP meta policy and a referrer meta policy, but headers such as `X-Content-Type-Options` and `frame-ancestors` cannot be configured on Pages.

Local validation uses Node.js 22+ and no install step:

```sh
NODE_ENV=production SITE_URL=https://afina.artur.work npm test
NODE_ENV=production SITE_URL=https://afina.artur.work npm run build
```

Docker remains optional for local previews. Run `docker.exe compose up -d --build` and then `docker.exe compose down` when finished. No Docker service is used in the Pages workflow.

Asset URLs include a content-derived version, so a newly fetched page requests the matching CSS, JavaScript and images after their contents change. GitHub Pages controls HTTP response headers for the HTML document. A browser or intermediary that serves a cached HTML response without revalidation can still show an older page until it revalidates. Immediate freshness for cached HTML requires a hosting layer with appropriate cache-control and purge settings.

## Refreshing the directory

Run `npm run sync` on a networked machine before a scheduled build or as a separate review job. `GITHUB_TOKEN` is optional and should be provided by the job environment. No project credentials are needed. The script paginates GitHub’s public topic search and reads the first tag and most recent published non-prerelease from the repository endpoints. A tag can differ from a release. This is snapshot metadata, not dependency resolution.

- `data/metadata.json` is the last complete cache. A failed request, partial search or changed membership leaves it intact and exits nonzero. Log that result and keep serving the previous build. An offline `npm run build` can still use the cache.
- New and missing repositories are printed for review. Check ownership, code, documentation, release evidence, license and limits before updating `data/catalog.json`, `data/sources.json`, `data/evidence.json` and the locale files. The reviewed repositories currently belong to elcreator. If another owner joins, update the owner mapping in the scripts and links first.
- `data/catalog.json` owns categories and capability assessments. Missing capabilities render as unverified. `data/sources.json` pins the reviewed source revisions and Composer declarations. The first and second entries per package in `data/evidence.json` point into `src/` and `tests/Unit/` respectively. Refresh never rewrites those files or editorial text.
- `data/dependencies.json` maps each dependency marker to example components highlighted in the comparison. Stripe and aPaywall are examples of compatible providers and consumers. The sCommerce link appears with aVoucher because its checkout integration depends on sCommerce. Review these examples alongside the package contracts when the catalog changes.
- For a reproducible audit, run `node checkout.js`. It creates a new OS temporary directory, checks out the reviewed repositories and retrieves just the README and license from the media repository. Set `AUDIT_ROOT` to that directory. Run `node links.js --offline` to check paths against those snapshots, Composer manifests and video references. Website links open main, which can differ from the snapshots. Run `npm run links` for HTTP checks. Review the [source audit](AUDIT.md) before promoting new claims.
- The reusable card renderer is `card` in `build.js`. `art.js` supplies inline graphics. `assets/site.js` progressively enhances native anchors, details and tables. All editorial and UI strings are in `locales/en.json` and `locales/uk.json`. Keep keys, array order, numbers and code identifiers aligned. Czech, Slovak and Polish are registered in the generator. Add complete `cs.json`, `sk.json` or `pl.json` files to activate them and include those language codes in test loops.

## Browser verification

With Playwright installed in a development environment, run `npm run browser` against the running preview. Set `PLAYWRIGHT_PATH` to a Playwright package directory and `CHROME_PATH` to an installed Chromium executable if needed. `PREVIEW_URL` overrides the server origin. Screenshots go in ignored `tmp/`. Checks cover navigation, keyboard focus, filtering, deep links, architecture content, image decoding, light/dark/system switching and overflow at five widths. Manual screen reader and formal WCAG conformance audits are still appropriate before a public launch.

## Media

The Evolution mark comes from the workspace brand asset `evo-wo-text.svg`. The stacked symbol and integration board are site illustrations. Service names and stylized letter tiles identify integrations. The screenshot sources and license boundaries are recorded in [AUDIT.md](AUDIT.md). Confirm brand and distribution rights before publishing. No license for the website itself was supplied.
