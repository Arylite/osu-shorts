import type { CSSProperties } from 'react';
import type { OverlayTheme } from '../theme/schema.ts';

export const WATERMARK_BASE_FONT_SIZE = 28;
export const WATERMARK_BASE_IMAGE_HEIGHT = 64;
export const WATERMARK_MARGIN_PX = 32;
export const WATERMARK_OPACITY = 0.8;

export function getWatermarkBaseStyle(theme: OverlayTheme): CSSProperties {
  return {
    position: 'absolute',
    bottom: WATERMARK_MARGIN_PX,
    right: WATERMARK_MARGIN_PX,
    color: theme.colors.text,
    fontFamily: theme.fonts.family,
    opacity: WATERMARK_OPACITY,
  };
}
