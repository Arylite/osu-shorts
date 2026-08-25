import type { ReactElement } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { getAccuracyCurveUpTo } from '../timeline-query.ts';
import {
  ACCURACY_GRAPH_BASE_HEIGHT,
  ACCURACY_GRAPH_BASE_WIDTH,
  ACCURACY_GRAPH_STROKE_WIDTH,
  getAccuracyGraphStyle,
} from './AccuracyGraph.styles.ts';
import type { ThemedOverlayProps } from '../props.ts';

export { getAccuracyGraphStyle } from './AccuracyGraph.styles.ts';

export function AccuracyGraph(
  props: ThemedOverlayProps,
): ReactElement | null {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const points = getAccuracyCurveUpTo(props.timeline, timeMs);

  if (!props.theme.perElement.AccuracyGraph.visible) {
    return null;
  }

  const style = getAccuracyGraphStyle(props.theme);

  const path = points
    .map((point, index) => {
      const width = ACCURACY_GRAPH_BASE_WIDTH;
      const height = ACCURACY_GRAPH_BASE_HEIGHT;
      const x = (index / Math.max(points.length - 1, 1)) * width;
      const y = height - point.accuracy * height;
      return `${index === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');

  return (
    <AbsoluteFill>
      <svg
        width={ACCURACY_GRAPH_BASE_WIDTH}
        height={ACCURACY_GRAPH_BASE_HEIGHT}
        style={style.container}
      >
        <path
          d={path}
          fill="none"
          stroke={style.stroke}
          strokeWidth={ACCURACY_GRAPH_STROKE_WIDTH}
        />
      </svg>
    </AbsoluteFill>
  );
}
