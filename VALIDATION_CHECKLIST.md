# v1.0.0 manual validation checklist

Filled in against real runs on this machine (Windows, Node v26.7.0),
not just described. Real binaries used: `danser-cli.exe` v0.11.0,
ffmpeg 9.0-full_build (gyan.dev, has `libvpx-vp9`).

## Automated suites

- [x] **Unit suite** (`pnpm test`): 56/56 passed, 0 skipped (no
      real-binary tests remain in `src/` after moving them to
      `test/e2e/`).
- [x] **e2e suite, no real binaries configured**
      (`node --test test/e2e/**/*.test.ts`): both tests skip
      explicitly with a visible reason
      (`set OSU_SHORTS_TEST_OSR_PATH to a real .osr file...`,
      `set FFMPEG_BIN_PATH to a real ffmpeg...`) - 0 pass, 0 fail,
      2 skipped.
- [x] **e2e suite, real binaries configured**: both tests pass for
      real (`full-pipeline.test.ts` - danser + ffmpeg + Remotion,
      ~194s; `composite-overlay.test.ts` - ffmpeg + Remotion,
      pixel-diff proves the overlay survives compositing).
- [x] **`pnpm typecheck` / `pnpm lint` / `pnpm build`**: clean.

## End-to-end manual run (the actual ask: score/replay -> downloadable video with visible overlay)

- [x] Ran the real CLI (not just `runPipeline()` called directly in
      a test): `tsx --env-file-if-exists=.env src/cli.ts <replay>
      <output.mp4> --theme competitive`.
- [x] All 7 stages ran in order and printed progress:
      parse -> fetch-stats (warned, non-fatal, see below) ->
      render-gameplay -> build-timeline -> render-overlay ->
      composite -> cleanup.
- [x] `fetch-stats` failure (fake OSU_API credentials, real 401 from
      osu!'s API) surfaced as a non-fatal warning and did **not**
      abort the job - confirms the "stats aren't load-bearing for
      the video" design decision actually holds up live.
- [x] Final output file exists at the requested path, is playable
      (non-empty mp4, standard H.264/AAC container from ffmpeg's
      `-movflags +faststart`).
- [x] Overlay is genuinely visible in the final video (see frame
      capture below) - not a passthrough copy. Confirmed by setting
      `ENABLE_OVERLAY_FALLBACK=false` for this run: if the overlay
      had silently failed, `compositeStage` would have thrown
      instead of succeeding.
- [x] Workspace directory (`OUTPUT_DIR/tmp/<job-id>`) removed after
      the run - checked it does not exist post-run.
- [x] `--theme competitive` visibly changed the overlay look
      (high-contrast colors, bottom-center accuracy graph) versus
      the default `minimal` theme used in earlier runs this session.

### Real frame evidence

Extracted a real frame (`ffmpeg -ss 5 -frames:v 1`) from the actual
output file (`manual-validation/final-with-overlay.mp4`,
11,965,821 bytes) and looked at it directly (not just an automated
pixel-diff). Visible in the same frame:

- danser's own gameplay HUD (hit counters, `B3` difficulty label,
  hit-error bars) - proves this is a real rendered replay, not a
  blank/solid clip.
- **"Arylite"** in white, top-left - `InfoCard` rendering the real
  `playerName` parsed from the `.osr` header.
- **"19x"** in green (`#00FF66`), bottom-left - `ComboCounter`
  showing the running combo at that timestamp, in the exact primary
  color the `competitive` theme specifies (confirms the theme
  actually drives the rendered color, not a hardcoded one).

Both overlay elements are laid over the gameplay, not obscuring it
and not a separate/blank frame - this is the compositing working as
designed, observed directly rather than inferred from exit codes.

### Full log of the run

```
-> Parsing replay...
   done: Parsing replay
-> Fetching stats...
   warning [fetch-stats]: Pipeline stage "fetch-stats" failed
-> Rendering gameplay...
   done: Rendering gameplay          (~26s)
-> Building timeline...
   done: Building timeline
-> Rendering overlay...
   done: Rendering overlay           (~179s, full replay length)
-> Compositing video...
   done: Compositing video           (~64s)
-> Cleaning up...
   done: Cleaning up
Done: C:\Users\Isaac\Documents\Dev\osu-shorts\manual-validation\final-with-overlay.mp4
[exited with code 0]
```

(Structured pino JSON lines, each carrying the same `jobId`
correlation id across all 7 stages, omitted above for readability -
present in the real run.)

## Error-path validation (found live, not staged)

While preparing this checklist, a real `.osr` file (an osu!lazer
export) hit a genuine parsing limitation in the `@voxary/osr-parse`
dependency (`ERR_OSR_FRAME_INVALID_FIELD`: a frame's key-state byte
was outside 0-255, which stable's classic bitmask never exceeds but
some lazer replay-key encodings do). This is a limitation of that
pre-1.0 dependency, not of osu-shorts's own pipeline code - but it's
exactly the kind of thing this checklist exists to catch.

- [x] The job failed fast with a clear, typed, single-line error:
      `[parse] (ERR_PIPELINE_PARSE_FAILED) ERR_OSR_FRAME_INVALID_FIELD:
      Failed to parse replay: key bitmask out of byte range` -
      no crash, no silent corruption, correct non-zero exit code.
- [x] Cleanup still ran (workspace removed) even though parse
      failed on the very first stage.
- [x] Documented as a known limitation in README.md.

## Bonus real-world signal: a genuinely concurrent second job

While this validation run was in flight, a second, independent CLI
invocation (a different `OUTPUT_DIR`, run separately) was also
rendering gameplay at the same time - unplanned, but a real
confirmation that two concurrent jobs with different `OUTPUT_DIR`s
don't collide (separate `tmp/<job-id>` and `.locks/` trees, no
shared state). Two real danser renders ran on this machine
simultaneously without incident.

## Bug found and fixed during this validation pass

- `onStageWarning`'s console formatter didn't unwrap
  `PipelineStageError` before describing it, so a warning (e.g. the
  fetch-stats 401 above) printed the generic
  `Pipeline stage "fetch-stats" failed` instead of the real reason
  (`HTTP 401: osu! OAuth token request failed with status 401`).
  Fixed in `cli.ts`'s `describeCause` (now unwraps recursively). Not
  re-run through the full 3+ minute pipeline afterward since it's a
  cosmetic formatting fix with no effect on pipeline behavior - the
  fix itself typechecks/lints clean.
