import { z } from 'zod';

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const hexColor = z
  .string()
  .regex(HEX_COLOR_REGEX, 'must be a hex color like #RRGGBB');

export const colorsSchema = z.object({
  primary: hexColor,
  secondary: hexColor,
  background: hexColor,
  text: hexColor,
  accent: hexColor,
});

// Font whitelisting (is `family` actually bundled) and fallback
// substitution both happen at load time in load-theme.ts, not here -
// an unrecognized family name is not a schema violation, just
// something load-theme.ts warns about and substitutes.
export const fontsSchema = z.object({
  family: z.string().min(1),
});

export const THEME_ANCHORS = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
  'bottom-center',
  'custom',
] as const;

export const themeAnchorSchema = z.enum(THEME_ANCHORS);

// x/y are only meaningful when anchor is "custom"; they're still
// always present (defaulted to 0) to keep the shape uniform rather
// than making them conditionally required.
export const elementConfigSchema = z.object({
  anchor: themeAnchorSchema,
  x: z.number().default(0),
  y: z.number().default(0),
  scale: z.number().positive().default(1),
  visible: z.boolean().default(true),
});

export const COMPOSITION_NAMES = [
  'InfoCard',
  'ComboCounter',
  'AccuracyGraph',
  'JudgementPopup',
] as const;

export const perElementSchema = z.object({
  InfoCard: elementConfigSchema,
  ComboCounter: elementConfigSchema,
  AccuracyGraph: elementConfigSchema,
  JudgementPopup: elementConfigSchema,
});

export const watermarkSchema = z
  .object({
    text: z.string().min(1).optional(),
    imagePath: z.string().min(1).optional(),
  })
  .refine(
    (value) => (value.text !== undefined) !== (value.imagePath !== undefined),
    { message: 'watermark requires exactly one of text or imagePath' },
  )
  .optional();

export const overlayThemeSchema = z.object({
  colors: colorsSchema,
  fonts: fontsSchema,
  perElement: perElementSchema,
  animationSpeedMultiplier: z.number().positive().default(1),
  watermark: watermarkSchema,
});

export type OverlayTheme = z.infer<typeof overlayThemeSchema>;
export type ThemeElementConfig = z.infer<typeof elementConfigSchema>;
export type ThemeAnchor = (typeof THEME_ANCHORS)[number];
export type CompositionName = (typeof COMPOSITION_NAMES)[number];
export type ThemeWatermark = NonNullable<OverlayTheme['watermark']>;
