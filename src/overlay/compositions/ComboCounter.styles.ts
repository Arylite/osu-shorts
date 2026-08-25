import type { CSSProperties } from 'react';
import { getElementStyle } from '../theme/element-style.ts';
import type { OverlayTheme } from '../theme/schema.ts';

export const COMBO_COUNTER_BASE_FONT_SIZE = 64;

export function getComboCounterStyle(theme: OverlayTheme): CSSProperties {
  return {
    ...getElementStyle(theme.perElement.ComboCounter),
    fontSize: COMBO_COUNTER_BASE_FONT_SIZE,
    fontWeight: 700,
    color: theme.colors.primary,
    fontFamily: theme.fonts.family,
    textShadow: `0 2px 8px ${theme.colors.background}`,
  };
}
