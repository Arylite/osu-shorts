import type { OverlayTheme } from './schema.ts';

// Plain data, no filesystem access - this needs to be importable
// from Root.tsx, which webpack bundles for execution inside a
// headless browser (node:fs is not available there). Real themes are
// resolved on the Node side by load-theme.ts and passed in as
// inputProps; this is only the Composition registration placeholder.
export const DEFAULT_THEME: OverlayTheme = {
  colors: {
    primary: '#FFFFFF',
    secondary: '#CCCCCC',
    background: '#000000',
    text: '#FFFFFF',
    accent: '#4A90D9',
  },
  fonts: { family: 'Outfit' },
  perElement: {
    InfoCard: { anchor: 'top-left', x: 0, y: 0, scale: 1, visible: true },
    ComboCounter: {
      anchor: 'bottom-left',
      x: 0,
      y: 0,
      scale: 1,
      visible: true,
    },
    AccuracyGraph: {
      anchor: 'bottom-right',
      x: 0,
      y: 0,
      scale: 1,
      visible: true,
    },
    JudgementPopup: {
      anchor: 'top-right',
      x: 0,
      y: 0,
      scale: 1,
      visible: true,
    },
  },
  animationSpeedMultiplier: 1,
};
