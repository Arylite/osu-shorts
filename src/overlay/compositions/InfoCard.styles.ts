import type { CSSProperties } from 'react';
import { getElementStyle } from '../theme/element-style.ts';
import type { OverlayTheme } from '../theme/schema.ts';

export const INFO_CARD_BASE_FONT_SIZE = 32;

export function getInfoCardStyle(theme: OverlayTheme): CSSProperties {
  return {
    ...getElementStyle(theme.perElement.InfoCard),
    color: theme.colors.text,
    fontFamily: theme.fonts.family,
    fontSize: INFO_CARD_BASE_FONT_SIZE,
  };
}
