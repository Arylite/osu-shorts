# osu-shorts

CLI that turns an osu! replay (a local `.osr` file) into a vertical
video (1080x1920): gameplay rendered via danser-go, composited with a
themeable stats overlay (combo counter, accuracy graph, judgement
popups, info card, optional watermark) rendered via Remotion, muxed
into a final video with ffmpeg.

## Requirements

- Node >= 22
- pnpm
- danser-go and ffmpeg available on PATH, or pointed to via
  `DANSER_BIN_PATH` / `FFMPEG_BIN_PATH`. This project never
  downloads or vendors either binary (see [Limitations](#limitations)).
- ffmpeg must have the `libvpx-vp9` decoder (the overlay is a WebM
  VP9-alpha video; ffmpeg's default decoder silently drops the alpha
  channel - most full ffmpeg builds have this, some minimal/stripped
  builds don't).

## Install

```sh
pnpm install
cp .env.example .env
```

Fill in `.env`:

| Variable | Required | Meaning |
| --- | --- | --- |
| `OSU_API_CLIENT_ID` | yes | osu! OAuth client id (client credentials grant) |
| `OSU_API_CLIENT_SECRET` | yes | osu! OAuth client secret |
| `OUTPUT_DIR` | yes | Scratch/output root - job workspaces, lock files |
| `DANSER_BIN_PATH` | no | Override if danser-go isn't on PATH |
| `FFMPEG_BIN_PATH` | no | Override if ffmpeg isn't on PATH |
| `ENABLE_OVERLAY_FALLBACK` | no | `true` to ship a gameplay-only video instead of failing the job when the overlay couldn't be produced (default: off - fail loudly) |
| `RENDER_GAMEPLAY_MAX_CONCURRENT` | no | Cap on concurrent danser renders across parallel CLI invocations (default: `2`) |
| `LOG_LEVEL` | no | pino log level (default: `info`) |

## Usage

```sh
pnpm dev <path-to-replay.osr> <output.mp4> [--theme <name-or-path>]
```

or after `pnpm build`:

```sh
node dist/cli.js <path-to-replay.osr> <output.mp4> [--theme <name-or-path>]
```

Examples:

```sh
# Default theme (minimal)
pnpm dev ./replay.osr ./short.mp4

# A built-in preset (overlay/theme/presets/competitive.json)
pnpm dev ./replay.osr ./short.mp4 --theme competitive

# A custom theme file
pnpm dev ./replay.osr ./short.mp4 --theme ./my-theme.json
```

`--theme` accepts a built-in preset name (`minimal`, `competitive`,
`streamer` - see `src/overlay/theme/presets/`) or a path to a custom
theme JSON matching the schema in `src/overlay/theme/schema.ts`.
Bad theme JSON fails fast with the exact field and reason.

Rendering from a bare score id (fetching the replay itself, rather
than reading a local `.osr`) isn't supported yet - pass a downloaded
`.osr` file. See [Limitations](#limitations).

## Pipeline architecture

One job = one CLI invocation = one workspace directory
(`OUTPUT_DIR/tmp/<uuid>`), cleaned up in a `finally` regardless of
success or failure. Stages, run in order:

```
parse            .osr bytes -> Replay (header + input frames)
fetch-stats      score id (if present in the replay) -> beatmap/score/
                 user stats via the osu! API; non-fatal on failure
render-gameplay  danser-go renders the replay to a raw 1080x1920 mp4
                 (concurrency-limited across parallel CLI runs)
build-timeline   replay frames + beatmap hit objects -> per-hit
                 judgement timeline (degrades to a linear combo
                 estimate if the beatmap or stats aren't available)
render-overlay   Remotion renders the theme + timeline into a
                 transparent WebM (VP9 alpha)
composite        ffmpeg overlays the WebM onto the raw gameplay mp4
                 (or copies the gameplay mp4 through as-is if
                 ENABLE_OVERLAY_FALLBACK=true and no overlay exists)
cleanup          removes the job's workspace directory
```

Every stage failure is a typed `PipelineStageError` carrying a
`ERR_PIPELINE_*` code and the stage name; every log line for a job
carries the same `jobId` correlation id (pino, see
`src/lib/logging/logger.ts`).

## Limitations

This is v1: CLI only, single machine.

- No HTTP API - this is a CLI tool, not a service.
- No distributed job queue - `RENDER_GAMEPLAY_MAX_CONCURRENT` is a
  local, filesystem-based semaphore across CLI processes on the same
  machine, not a cross-machine scheduler.
- No Docker packaging.
- No rendering from a bare score id - you need the `.osr` file
  locally; there's no replay-download fetcher yet.
- Overlay fonts are whitelisted against whatever is bundled in
  `overlay/assets/fonts/`; anything else silently falls back with a
  warning rather than failing the render.
- `@voxary/osr-parse` (pre-1.0, alpha) rejects any replay frame whose
  key-state byte falls outside 0-255
  (`ERR_OSR_FRAME_INVALID_FIELD`). Some osu!lazer-exported `.osr`
  files hit this, since lazer's key-flag encoding is wider than
  stable's classic bitmask. This is a limitation of that parser
  dependency, not of osu-shorts itself; the job fails fast with a
  clear `[parse] (ERR_PIPELINE_PARSE_FAILED)` error rather than
  crashing or producing a corrupt video.

## Commands

- `pnpm build` - compile TypeScript to `dist/`
- `pnpm dev` - run the CLI from source
- `pnpm lint` - run ESLint
- `pnpm test` - run unit tests
- `pnpm test:e2e` - run the end-to-end suite (real danser/ffmpeg if
  present on the machine, explicit skip otherwise)
- `pnpm typecheck` - type-check without emitting

See [GETTING_STARTED.md](./GETTING_STARTED.md) for a walkthrough and
[CHANGELOG.md](./CHANGELOG.md) for release history.
