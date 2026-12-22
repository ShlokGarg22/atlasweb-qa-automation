# Tested graphics-resilience prototype

This independent, static proof of concept demonstrates the B-00 fix. The shell and sample workspace render before WebGL initialization, errors are handled locally, and a lost context exposes recovery instead of blanking the app. The globe is an illustration and the workspace contains only fictional records.

## Verified results (Chrome, 22 December 2026)

| Local test | Result |
|---|---|
| Normal graphics, simulated failure, continued workspace access and retry | Pass |
| Browser launched with WebGL disabled; shell and filtering remain usable | Pass |
| Actual WebGL context loss and restoration with workspace preserved | Pass |

![Prototype with working graphics](normal.png)

![Actual disabled-WebGL fallback with working search](disabled-webgl.png)

![Actual context-loss test with workspace visible](context-loss.png)

[Machine-readable test results](results.json). All three checks also passed independently in the [prototype-regression GitHub Actions job](https://github.com/ShlokGarg22/atlasweb-qa-automation/actions/runs/51029523461). The [live GitHub Pages prototype](https://shlokgarg22.github.io/atlasweb-qa-automation/) was smoke-tested for startup, failure, workspace search and recovery. The source in `docs/` is a standalone demonstration, not a change to the production AtlasWeb application. Run `npm run prototype` locally or `npm run test:prototype` for all three tests.
