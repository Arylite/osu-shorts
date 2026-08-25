# Getting started

A walkthrough from a clean checkout to your first rendered video.

## 1. Install

```sh
git clone https://github.com/Arylite/osu-shorts.git
cd osu-shorts
pnpm install
```

## 2. Configure

```sh
cp .env.example .env
```

Open `.env` and fill in at least the required fields:

```env
OSU_API_CLIENT_ID=your-client-id
OSU_API_CLIENT_SECRET=your-client-secret
OUTPUT_DIR=./.osu-shorts
```

Get an OAuth client id/secret at
https://osu.ppy.sh/home/account/edit under "OAuth". You only need
the client credentials grant - no redirect URI required.

If `danser-go` and `ffmpeg` aren't already on your `PATH`, also set:

```env
DANSER_BIN_PATH=C:\path\to\danser-cli.exe
FFMPEG_BIN_PATH=C:\path\to\ffmpeg.exe
```

`ffmpeg` needs the `libvpx-vp9` decoder (check with
`ffmpeg -decoders | grep libvpx-vp9`). Some minimal/stripped ffmpeg
builds (danser-go's own bundled one, for example) don't have it and
will produce a video with the overlay silently invisible instead of
an error - use a full ffmpeg build if that happens to you.

## 3. Get a replay

You need a local `.osr` file. osu!(stable)'s own replay folder is
typically `%LOCALAPPDATA%\osu!\Replays` on Windows. Pick any replay
file from there, or export one from in-game.

## 4. Render your first video

```sh
pnpm dev ./path/to/replay.osr ./my-first-short.mp4
```

This uses the `minimal` theme by default. Watch the stage-by-stage
progress print to your terminal:

```
-> Parsing replay...
   done: Parsing replay
-> Fetching stats...
   done: Fetching stats
-> Rendering gameplay...
   done: Rendering gameplay
-> Building timeline...
   done: Building timeline
-> Rendering overlay...
   done: Rendering overlay
-> Compositing video...
   done: Compositing video
-> Cleaning up...
   done: Cleaning up
Done: C:\...\my-first-short.mp4
```

Open `my-first-short.mp4` - you should see your gameplay with a
stats overlay in the top-left corner.

## 5. Try a different look

```sh
# All elements visible, high-contrast colors, bottom-center graph
pnpm dev ./replay.osr ./competitive.mp4 --theme competitive

# Bigger overlay, watermark, top-right info card
pnpm dev ./replay.osr ./streamer.mp4 --theme streamer
```

Or write your own theme JSON (see `src/overlay/theme/schema.ts` for
the full shape, and `src/overlay/theme/presets/*.json` for complete
examples to copy from) and point `--theme` at its path:

```sh
pnpm dev ./replay.osr ./custom.mp4 --theme ./my-theme.json
```

## 6. When something goes wrong

Errors print as `[stage] (ERR_PIPELINE_CODE) reason`, for example:

```
[render-overlay] (ERR_PIPELINE_RENDER_OVERLAY_FAILED) Remotion failed to render composition "Overlay"
```

The stage name tells you which part of the pipeline failed (see the
architecture table in [README.md](./README.md#pipeline-architecture)).
If you want the job to ship a gameplay-only video instead of failing
outright when the overlay can't be produced, set
`ENABLE_OVERLAY_FALLBACK=true` in `.env`.

## Next steps

- Full CLI reference and environment variables: [README.md](./README.md)
- Release history: [CHANGELOG.md](./CHANGELOG.md)
- Run the test suite: `pnpm test` (unit) / `pnpm test:e2e` (real
  binaries, skips explicitly if you don't have them configured)
