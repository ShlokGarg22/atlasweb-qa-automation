# Engineering roadmap and acceptance criteria

Estimates are indicative engineer-days, assuming access to the product repository, an isolated test deployment, and a developer familiar with the code. Validate estimates after source inspection. The public audit identified user-facing behavior and deployed bundle evidence, so exact implementation complexity is not yet known.

## P0 — entry, correctness and trust

| Finding | Estimated engineer-days | Dependency | Definition of done |
|---|---:|---|---|
| B-00: black screen on WebGL failure | 2–4 | Application shell and map lifecycle | In three normal and three disabled-WebGL runs, sign-in and non-map navigation remain usable. No uncaught renderer exception blanks the shell. |
| B-01: premature protected requests | 2–4 | Authentication state and API client | Zero protected tile/data requests before sign-in, apart from deliberate session probes. Protected requests resume after login. |
| B-01: heavy public entry bundles | 3–5 | B-01 auth gate and lazy route imports | Repeat Lighthouse under the original mobile conditions. Aim for LCP below 4 s initially, then field p75 at or below 2.5 s. Record JavaScript transfer and blocking time. |
| B-06: incompatible UTC/IST timestamps | 1–2 | Canonical source timestamp and answer formatting | Ten deterministic UTC/IST fixtures pass, including midnight rollover; unavailable timestamps are reported as unavailable. |

## P1 — task reliability and accessible information

| Finding | Estimated engineer-days | Dependency | Definition of done |
|---|---:|---|---|
| B-02: persistent Search palette | 0.5–1.5 | Routing and focus handling | Changing routes, Escape and clicking outside dismiss the modal as intended; keyboard focus returns to a usable control. |
| B-03/U-02: incomplete Hindi and pollutant context | 2–4 | Translation catalog and forecast metadata | Warning titles, descriptions and labels are localized; every value shows location, source, validity and averaging scope. |
| B-04/U-03: blank map transition | 2–4 | Renderer fallback plus per-layer loading events | During controlled slow and failing tile requests, show loading or recovery status; 2D/3D switch remains usable. |
| B-05: low contrast and accessible-name mismatch | 1–2 | Shared styles and component labels | Normal text reaches 4.5:1 contrast; targeted axe rules pass in My Place and Sectors. Complete manual keyboard verification. |
| AI ambiguity, forecast provenance | 2–4 | Structured place/source/time fields | Re-run ten adversarial inputs; no local hazard answer without a resolved location and source time. Report uncertainty and timeouts. |

## P2 — workflow and operational improvement

| Improvement | Estimated engineer-days | Definition of done |
|---|---:|---|
| Restore task after refresh; responsive panels | 2–4 | Restore permitted last view and keep map/tool controls usable at 390 × 844 and 768 × 1024. |
| Dataset and evaluation guardrails | 2–4 | Show exact split counts, reject unusable test sets before freezing, and clearly identify scored prediction coverage. |
| Simulation observability and calibration | 3–6 | Expose queue/progress, stale status, retry and assumed traffic inputs; verify a complete run. Calibration work depends on measured data availability. |
| Monitoring and deployment gates | 3–6 | Publish browser-shell health, pre-auth request counts, data freshness, Web Vitals and job progress. Alert on agreed service-level thresholds. |

Sequence B-00 and the B-01 auth gate first. These remove the most disruptive entry failures and reduce unnecessary map traffic. Timestamp validation and modal/accessibility repairs can progress in parallel. Re-run the public GitHub Actions suite after fixes, followed by authorized signed-in checks and performance comparison against the original evidence. Conduct a small internal verification cycle before release.
