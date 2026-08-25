import type { ReactElement } from 'react';
import { z } from 'zod';
import { Composition, registerRoot } from 'remotion';
import { InfoCard } from './compositions/InfoCard.tsx';
import { ComboCounter } from './compositions/ComboCounter.tsx';
import { AccuracyGraph } from './compositions/AccuracyGraph.tsx';
import { JudgementPopup } from './compositions/JudgementPopup.tsx';
import { Watermark } from './compositions/Watermark.tsx';
import type { WatermarkProps } from './compositions/Watermark.tsx';
import { OverlayScene } from './OverlayScene.tsx';
import { EMPTY_OVERLAY_PROPS } from './props.ts';
import type { ThemedOverlayProps } from './props.ts';
import { DEFAULT_THEME } from './theme/default-theme.ts';
import { OVERLAY_FPS, OVERLAY_HEIGHT, OVERLAY_WIDTH } from './constants.ts';

const PREVIEW_DURATION_IN_FRAMES = OVERLAY_FPS * 10;

const DEFAULT_THEMED_PROPS: ThemedOverlayProps = {
  ...EMPTY_OVERLAY_PROPS,
  theme: DEFAULT_THEME,
};

// Composition needs a zod schema to satisfy its generic constraint;
// the real shape (ThemedOverlayProps) is enforced via the explicit
// <.., Props> type argument below, not by this schema - props are
// supplied at render time, not authored/validated here.
const EMPTY_SCHEMA = z.object({}).passthrough();

function timelineEndMs(props: ThemedOverlayProps): number {
  if (props.timeline.mode === 'degraded') {
    return props.timeline.combo.at(-1)?.time ?? 0;
  }
  return props.timeline.hits.at(-1)?.time ?? 0;
}

function calculateOverlayMetadata({ props }: { props: ThemedOverlayProps }): {
  durationInFrames: number;
} {
  const durationInFrames = Math.max(
    1,
    Math.ceil((timelineEndMs(props) / 1000) * OVERLAY_FPS),
  );
  return { durationInFrames };
}

function Root(): ReactElement {
  return (
    <>
      <Composition<typeof EMPTY_SCHEMA, ThemedOverlayProps>
        id="Overlay"
        component={OverlayScene}
        width={OVERLAY_WIDTH}
        height={OVERLAY_HEIGHT}
        fps={OVERLAY_FPS}
        schema={EMPTY_SCHEMA}
        defaultProps={DEFAULT_THEMED_PROPS}
        calculateMetadata={calculateOverlayMetadata}
      />
      <Composition<typeof EMPTY_SCHEMA, ThemedOverlayProps>
        id="InfoCard"
        component={InfoCard}
        width={OVERLAY_WIDTH}
        height={OVERLAY_HEIGHT}
        fps={OVERLAY_FPS}
        durationInFrames={PREVIEW_DURATION_IN_FRAMES}
        schema={EMPTY_SCHEMA}
        defaultProps={DEFAULT_THEMED_PROPS}
      />
      <Composition<typeof EMPTY_SCHEMA, ThemedOverlayProps>
        id="ComboCounter"
        component={ComboCounter}
        width={OVERLAY_WIDTH}
        height={OVERLAY_HEIGHT}
        fps={OVERLAY_FPS}
        durationInFrames={PREVIEW_DURATION_IN_FRAMES}
        schema={EMPTY_SCHEMA}
        defaultProps={DEFAULT_THEMED_PROPS}
      />
      <Composition<typeof EMPTY_SCHEMA, ThemedOverlayProps>
        id="AccuracyGraph"
        component={AccuracyGraph}
        width={OVERLAY_WIDTH}
        height={OVERLAY_HEIGHT}
        fps={OVERLAY_FPS}
        durationInFrames={PREVIEW_DURATION_IN_FRAMES}
        schema={EMPTY_SCHEMA}
        defaultProps={DEFAULT_THEMED_PROPS}
      />
      <Composition<typeof EMPTY_SCHEMA, ThemedOverlayProps>
        id="JudgementPopup"
        component={JudgementPopup}
        width={OVERLAY_WIDTH}
        height={OVERLAY_HEIGHT}
        fps={OVERLAY_FPS}
        durationInFrames={PREVIEW_DURATION_IN_FRAMES}
        schema={EMPTY_SCHEMA}
        defaultProps={DEFAULT_THEMED_PROPS}
      />
      <Composition<typeof EMPTY_SCHEMA, WatermarkProps>
        id="Watermark"
        component={Watermark}
        width={OVERLAY_WIDTH}
        height={OVERLAY_HEIGHT}
        fps={OVERLAY_FPS}
        durationInFrames={PREVIEW_DURATION_IN_FRAMES}
        schema={EMPTY_SCHEMA}
        defaultProps={{ theme: DEFAULT_THEME }}
      />
    </>
  );
}

registerRoot(Root);
