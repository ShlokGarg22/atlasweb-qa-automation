# Coverage and reference observations

The measured values below come from the actual AtlasWeb audit and a separate controlled diagnostic retest. They are historical observations, not guaranteed live values or performance targets.

## B-00: graphics initialization (high)

Normal public Chrome had working WebGL, visible sign-in and 8,468 body characters. A fresh Chrome instance with WebGL disabled had zero visible body characters, no canvas and an uncaught error. DevTools traced the error from MapLibre `_setupPainter` through the `Map2D` constructor into the main bundle. The regression check expects the public shell to remain usable in this condition.

![Normal unauthenticated public page](normal-public.png)

![WebGL disabled, black viewport](webgl-disabled.png)

## B-01: premature protected requests (high)

The original Lighthouse network log included 103 HTTP 401 responses of 213. The initiating scripts were Cesium (78 tile responses) and the API client (25 responses). A later normal public retest recorded 255 unauthorized responses of 339 completed responses. Disabling WebGL removed the tile failures while 14 API 401 responses remained. The `/me` session check is excluded from the strict protected-route test.

## Performance and memory

| Measured indicator | Historical result |
|---|---:|
| Public Lighthouse performance | 38/100 |
| Public largest contentful paint | 11.4 s |
| Main-thread blocking time | 2,524 ms |
| Cesium attributed script execution | 9.72 s |
| Potentially unused public JavaScript | 1,076 KiB |
| Extended authenticated heap | 1,002.4 MiB |
| Public heap after forced garbage collection | 20.5–22.6 MiB |

The public memory samples do not establish an authenticated memory leak. Repeated same-state authenticated heap snapshots would be required.

## Test boundaries

- F01 checks the visible sign-in shell and working graphics control.
- B-00 and B-01 have strict acceptance assertions and run automatically. They should fail on the observed defects and pass after a fix.
- B-02, B-03, B-04, B-05 and U-03 are local-only signed-in checks. B-04 records screenshots for visual review; it does not infer tile readiness merely because a canvas exists.
- B-06 timestamp contradiction was observed in a separate AI test. An optional local Playwright check sends one prompt only with explicit opt-in; it verifies a parseable 24-hour UTC/IST pair and skips when either time is missing. The public suite does not send AI prompts.

The audit used browser observations and deployed bundle stack traces. Exact source-level and backend causes require access to the product's code and logs.
