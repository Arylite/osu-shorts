import type { Timeline } from '../pipeline/stages/build-timeline.ts';
import type { OverlayTheme } from './theme/schema.ts';

// Shared shape every overlay composition receives. Each composition
// picks the subset it needs; none of them compute judgements - that
// data already comes fully classified from build-timeline.ts.
export interface OverlayProps {
  // Remotion's Composition<Schema, Props> requires Props to satisfy
  // Record<string, unknown>, which a plain interface only does with
  // an explicit index signature.
  readonly [key: string]: unknown;
  readonly timeline: Timeline;
  readonly playerName: string;
  readonly mods: readonly string[];
  readonly beatmapVersion: string;
}

// Presentation layer on top of the data props above (Feat 11 theming
// layer): compositions that need visual config accept this instead
// of the bare OverlayProps, without OverlayProps itself changing.
export interface ThemedOverlayProps extends OverlayProps {
  readonly theme: OverlayTheme;
}

export const EMPTY_OVERLAY_PROPS: OverlayProps = {
  timeline: { mode: 'degraded', reason: 'beatmap-unavailable', combo: [] },
  playerName: '',
  mods: [],
  beatmapVersion: '',
};
