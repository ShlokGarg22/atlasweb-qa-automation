# AtlasWeb QA Automation

Independent product QA and engineering audit companion. This repository contains reproducible Playwright checks, a public regression pipeline, and browser diagnostics that trace the critical black-screen and pre-authentication request defects. It is based on the AtlasWeb audit performed on 22 December 2026.

[Latest local results](reports/latest-run.md) · [Coverage and evidence](reports/coverage.md) · [Narrated walkthrough](reports/demo/atlasweb-audit-walkthrough.mp4) · [Demo recordings](reports/demo/README.md) · [GitHub Actions runs](https://github.com/ShlokGarg22/atlasweb-qa-automation/actions) · [Issue tracker](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues)

## Quick start

Requires Node.js 22 or later and a network connection to the test site. Dependencies are pinned in the lockfile.

```bash
npm ci
npx playwright install chromium
npm test
npm run report
```

`npm test` runs three checks with a single worker and no retries. It uses two fresh, unauthenticated browser sessions. The normal session verifies that the public sign-in screen works and detects premature protected requests. The second session disables WebGL and tests that sign-in remains available. The suite asserts desired product behavior. Known defects therefore appear as genuine failures until the product is fixed.

## Tests and coverage

| Audit ID | Test | Expected behavior |
|---|---|---|
| F01 | Normal public entry | Sign-in is visible with working WebGL |
| [B-00](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/1) | Isolated WebGL-disabled entry | Shell and sign-in remain visible; no uncaught graphics exception |
| [B-01](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/2) | Public startup request capture | No premature protected tile or data requests |
| [B-02](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/3) | Signed-in navigation | Switching to Workspace dismisses Search |
| [B-03](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/4) | Hindi forecast | Audited English warning text is absent when warnings occur |
| [B-04](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/5) | 2D-to-3D smoke | Return to 3D works; early and late imagery screenshots require visual review |
| [B-05](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/6) | axe-core scan | Sectors has no contrast or label-in-name violations |
| [B-06](https://github.com/ShlokGarg22/atlasweb-qa-automation/issues/7) | Opt-in AI timestamp test | Any returned, parseable IST and UTC timestamps represent the same instant |
| U-03 | Mobile viewport | Forecast fits a 390-pixel viewport without horizontal overflow |

## CI and evidence

The [GitHub Actions workflow](.github/workflows/playwright.yml) runs public checks on pushes to main and on manual dispatch. Open a workflow run and download `atlasweb-playwright-report` to view its HTML results and JSON. The report includes actual public-page screenshot attachments and sanitized request observations. A red job is a valid regression signal when a known problem still exists. No paid service or account credential is needed for the public tests.

Public tests deliberately use two short observations rather than issuing high-volume load tests. They do not submit data, call AI, or change an account. The request check observes ordinary browser activity without independently calling private endpoints.

## Optional signed-in tests

With permission to use the test site, create a local browser authentication state. Sign in manually in the Playwright codegen window, then close it to save the state.

```bash
mkdir .auth
npx playwright codegen --save-storage=.auth/state.json https://atlaswebapp.paradoxailab.com/
npm run test:authenticated
npm run report
```

Never commit `.auth/`, credentials, authenticated screenshots or traces. Signed-in checks are intentionally disabled in CI. Live content varies, so the Hindi and imagery checks have stated scope limits. Authenticated scripts are mapped to the audit steps and have not been re-run with a fresh authenticated session in this repository.

An optional B-06 test submits one live AI question. It requires `ATLAS_RUN_AI=1` and the local auth state. Run `npm run test:ai`; a response without both parseable timestamps is marked skipped and needs manual review.

## Technical investigation

```bash
npm run diagnose
npm run diagnose -- --memory
```

For a recording of the two public experiments, run `npx playwright install ffmpeg` followed by `npm run demo`. The video files appear under `diagnostics/demo/`.

The diagnostic script captures browser exception stacks, request initiators, response statuses, WebGL availability and JavaScript heap. The memory mode records before/after garbage-collection observations plus allocation samples. Results are written to `diagnostics/` locally. Set `ATLAS_BASE_URL` for an authorized alternate deployment, or `ATLAS_CHROME_CHANNEL=chrome` to use an installed Chrome browser. `ATLAS_LOCAL_TRACE=1` enables local trace capture for Playwright tests; keep those traces local.

See [coverage and prior observations](reports/coverage.md) for the evidence behind the tests. The source application was audited through its browser interface, so backend code and retaining paths were not available for root-cause confirmation.

## Extended audit

[Extended audit findings and evidence](reports/extended-audit.md) expand the original review with independently checked geographic coordinates, a reproduction of Atlas's published forecast metrics, adversarial AI scoring, browser-local fault injection, Chrome/Edge/Firefox checks, an expert usability walkthrough, public comparator research and a proposed observability design.

```bash
npx playwright install firefox
npm run audit:extended
npm run audit:geo
npm run audit:competitors
npm run audit:forecast -- path/to/downloaded-atlas-daily.csv
```

Chrome and Edge must be installed for their public probes. `ATLAS_EDGE_PATH` can specify an existing Edge executable. The extended probes run manually and write their captures under `diagnostics/extended/`. The forecast script accepts the public daily CSV from the [Atlas accuracy dashboard](https://atlaswebapp.paradoxailab.com/accuracy/?days=30&city=delhi&var=pm25). These scripts do not require credentials or paid services.

## Working graphics-fallback prototype and engineering plan

[Live working prototype](https://shlokgarg22.github.io/atlasweb-qa-automation/) · [Prototype source](docs/index.html) · [Test evidence and screenshots](reports/prototype/README.md) · [Engineering roadmap](reports/engineering-roadmap.md)

This independent prototype demonstrates a potential B-00 fix. The application shell renders separately from WebGL. Navigation and sample data tools stay usable even when graphics initialization fails or the graphics context is lost. It does not modify AtlasWeb's deployed code or require authentication.

```bash
npm run prototype
# In a separate terminal, or after stopping the server:
npm run test:prototype
```

Use the prototype's simulated failure control to see the recovery flow. The automated suite checks normal graphics and local simulation, a real Chrome instance with WebGL disabled, and actual WebGL context loss/restoration. GitHub Actions has a separate job for these offline tests.

## End-to-end synthetic ML scoring

[Verified ML evaluation experiment](reports/ml-evaluation/README.md) covers 30 fictional items, a frozen 15/6/9 split, intentionally imperfect test predictions and an independent scoring check. Atlas rejected a non-test item with HTTP 422 and measured the valid nine-row batch at 77.7778% accuracy and 0.75 macro-F1, matching independently calculated values. Reproduce the calculation with `node scripts/verify-synthetic-score.cjs reports/ml-evaluation/predictions.json`.

