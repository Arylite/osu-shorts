import type { CSSProperties } from 'react';
import { getElementStyle } from '../theme/element-style.ts';
import type { OverlayTheme } from '../theme/schema.ts';

export const JUDGEMENT_POPUP_BASE_VISIBLE_FOR_MS = 500;
export const JUDGEMENT_POPUP_BASE_FONT_SIZE = 72;

export const JUDGEMENT_LABEL: Record<string, string> = {
  '300': 'Great',
  '100': 'Good',
  '50': 'Meh',
  miss: 'Miss',
};

export function getJudgementPopupStyle(theme: OverlayTheme): CSSProperties {
  return {
    ...getElementStyle(theme.perElement.JudgementPopup),
    fontSize: JUDGEMENT_POPUP_BASE_FONT_SIZE,
    fontWeight: 700,
    color: theme.colors.secondary,
    fontFamily: theme.fonts.family,
  };
}
