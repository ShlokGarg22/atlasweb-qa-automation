# Recorded demonstration

## Full narrated audit walkthrough

[Watch the 2:46 audit walkthrough](https://shlokgarg22.github.io/atlasweb-qa-automation/walkthrough.html) · [Download the 1080p MP4](atlasweb-audit-walkthrough.mp4). It combines the actual browser recordings, screenshot evidence, controlled experiments, working WebGL recovery prototype, and verified regression results. The narration is synchronized by chapter and optional English captions are included.


These two Playwright video recordings show actual unauthenticated AtlasWeb sessions, with no account data. Both used a 1440 × 900 browser viewport and six-second observation window. Playwright encoded them at 768 × 480.

1. [Normal browser control (WebM)](normal-public.webm) — the public sign-in screen renders.
2. [WebGL disabled (WebM)](webgl-disabled.webm) — the isolated browser reproduces the black viewport.

Download the recordings to view them locally if GitHub displays the files as downloads rather than inline video. Reproduce with `npm run demo` after `npx playwright install ffmpeg`. See [the regression run](../latest-run.md) for test outcomes.


