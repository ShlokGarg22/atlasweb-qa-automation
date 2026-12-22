# Local regression run — 22 December 2026

**Result: 1 passed, 2 failed.** All three public tests executed against AtlasWeb using installed Chrome on Windows. The two regression assertions reproduced the previously documented defects. No authenticated tests were executed during this run.

| Check | Actual result | Evidence |
|---|---|---|
| F01 — normal public entry | Pass | WebGL support and sign-in visible |
| B-01 — protected requests wait for login | Fail | 196 premature protected requests, expected zero |
| B-00 — sign-in survives disabled WebGL | Fail | Sign-in absent, zero body characters and an uncaught WebGL initialization error |

The test suite intentionally treats the currently observed bugs as failures. Fixing the application should make the assertions pass. The exact request count can vary across runs because this is a live page.

## Independent GitHub Actions run

[Workflow run #1](https://github.com/ShlokGarg22/atlasweb-qa-automation/actions/runs/50981913572) completed on Ubuntu with 1 pass and 2 reproduced failures. The B-01 check captured 95 premature protected requests. B-00 again found no sign-in, no body text, and an uncaught WebGL initialization exception. The HTML/JSON artifact uploaded successfully.

Machine-readable results: [local-results.json](local-results.json). For complete per-run HTML and screenshots, open [GitHub Actions](https://github.com/ShlokGarg22/atlasweb-qa-automation/actions), select a run, and download the artifact, or run `npm test` followed by `npm run report` locally.
