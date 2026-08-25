# Changelog

All notable changes to this project are documented in this file.

## [1.0.0] - 2026-08-25

First real-usage release.

### Added

- CLI: `<path-to-replay.osr> <output.mp4> [--theme <name-or-path>]`.
- Full pipeline: parse `.osr` -> fetch osu! API stats -> render
  gameplay via danser-go -> build a per-hit judgement timeline ->
  render a themed overlay via Remotion (WebM, VP9 alpha) -> composite
  with ffmpeg -> cleanup.
- Themeable overlay: `InfoCard`, `ComboCounter`, `AccuracyGraph`,
  `JudgementPopup`, `Watermark`, driven entirely by a zod-validated
  `OverlayTheme` (colors, font, per-element anchor/position/scale/
  visibility, animation speed, optional text/image watermark). Three
  built-in presets (`minimal`, `competitive`, `streamer`) plus custom
  theme files.
- `ENABLE_OVERLAY_FALLBACK`: explicit opt-in to ship a gameplay-only
  video instead of failing the job when the overlay can't be
  produced.
- Structured logging (pino) with a per-job correlation id
  (`jobId`) propagated across every stage's log lines.
- `ERR_PIPELINE_*` typed error codes on every stage failure, in the
  same taxonomy style as `@voxary/osr-parse`'s `ERR_OSR_*`.
- Basic cross-process concurrency guard
  (`RENDER_GAMEPLAY_MAX_CONCURRENT`) so multiple parallel CLI
  invocations don't all launch danser at once.
- Startup sweep that detects and removes workspace directories left
  behind by a crashed previous run.
- Real-binary-gated e2e suite (`pnpm test:e2e`) and unit suite
  (`pnpm test`).

### Known limitations

- No HTTP API, no distributed job queue, no Docker packaging (see
  README).
- No rendering from a bare score id yet - a local `.osr` file is
  required.
