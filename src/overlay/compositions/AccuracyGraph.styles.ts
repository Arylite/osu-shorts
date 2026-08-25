import type { CSSProperties } from 'react';
import { getElementStyle } from '../theme/element-style.ts';
import type { OverlayTheme } from '../theme/schema.ts';

export const ACCURACY_GRAPH_BASE_WIDTH = 400;
export const ACCURACY_GRAPH_BASE_HEIGHT = 120;
export const ACCURACY_GRAPH_STROKE_WIDTH = 4;

export interface AccuracyGraphStyle {
  readonly container: CSSProperties;
  readonly stroke: string;
}

export function getAccuracyGraphStyle(
  theme: OverlayTheme,
): AccuracyGraphStyle {
  return {
    container: getElementStyle(theme.perElement.AccuracyGraph),
    stroke: theme.colors.accent,
  };
}
