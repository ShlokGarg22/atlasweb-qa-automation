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

[Machine-readable test results](results.json). The source in `docs/` is a standalone demonstration, not a change to the production AtlasWeb application. Run `npm run prototype` locally or `npm run test:prototype` for all three tests.
