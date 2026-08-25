import type { OverlayTheme } from './schema.ts';

// Test-only fixture builder, reused by every composition's style
// tests (not a *.test.ts file itself since it exports a helper, not
// tests, but it never ships anything runtime code depends on).
export function buildTestTheme(overrides: Partial<OverlayTheme>): OverlayTheme {
  return {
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
    ...overrides,
  };
}
