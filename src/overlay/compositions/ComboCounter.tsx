import type { ReactElement } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { getComboAt } from '../timeline-query.ts';
import { getComboCounterStyle } from './ComboCounter.styles.ts';
import type { ThemedOverlayProps } from '../props.ts';

export { getComboCounterStyle } from './ComboCounter.styles.ts';

export function ComboCounter(
  props: ThemedOverlayProps,
): ReactElement | null {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const combo = getComboAt(props.timeline, timeMs);

  if (!props.theme.perElement.ComboCounter.visible) {
    return null;
  }

  return (
    <AbsoluteFill>
      <div style={getComboCounterStyle(props.theme)}>{combo}x</div>
    </AbsoluteFill>
  );
}
