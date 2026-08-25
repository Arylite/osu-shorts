import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findProjectRoot } from '../../lib/system/project-root.ts';
import { overlayThemeSchema } from './schema.ts';
import type { OverlayTheme } from './schema.ts';

const PROJECT_ROOT = findProjectRoot(dirname(fileURLToPath(import.meta.url)));
const PRESETS_DIR = join(PROJECT_ROOT, 'src', 'overlay', 'theme', 'presets');
const FONTS_DIR = join(PROJECT_ROOT, 'src', 'overlay', 'assets', 'fonts');
const FONT_EXTENSION = '.ttf';
const DEFAULT_FONT_FAMILY = 'Outfit';

export interface ThemeValidationIssue {
  readonly path: string;
  readonly message: string;
}

export class ThemeValidationError extends Error {
  readonly source: string;
  readonly issues: readonly ThemeValidationIssue[];

  constructor(source: string, issues: readonly ThemeValidationIssue[]) {
    const details = issues
      .map((issue) => `${issue.path || '(root)'}: ${issue.message}`)
      .join('; ');
    super(`Invalid theme "${source}": ${details}`);
    this.name = 'ThemeValidationError';
    this.source = source;
    this.issues = issues;
  }
}

export interface LoadThemeDeps {
  readonly warn: (message: string) => void;
}

const defaultDeps: LoadThemeDeps = {
  warn: (message) => console.warn(message),
};

function listBundledFontFamilies(): string[] {
  return readdirSync(FONTS_DIR)
    .filter((file) => extname(file) === FONT_EXTENSION)
    .map((file) => file.slice(0, -FONT_EXTENSION.length));
}

function resolveThemeFilePath(nameOrPath: string): string {
  const presetPath = join(PRESETS_DIR, `${nameOrPath}.json`);
  return existsSync(presetPath) ? presetPath : nameOrPath;
}

function applyFontFallback(
  theme: OverlayTheme,
  source: string,
  deps: LoadThemeDeps,
): OverlayTheme {
  const bundledFonts = listBundledFontFamilies();
  if (bundledFonts.includes(theme.fonts.family)) {
    return theme;
  }

  deps.warn(
    `Theme "${source}" requests font "${theme.fonts.family}", which ` +
      `is not bundled in overlay/assets/fonts/; falling back to ` +
      `"${DEFAULT_FONT_FAMILY}".`,
  );

  return { ...theme, fonts: { ...theme.fonts, family: DEFAULT_FONT_FAMILY } };
}

export async function loadTheme(
  nameOrPath: string,
  deps: LoadThemeDeps = defaultDeps,
): Promise<OverlayTheme> {
  const filePath = resolveThemeFilePath(nameOrPath);
  const raw = await readFile(filePath, 'utf8');
  const json: unknown = JSON.parse(raw);

  const result = overlayThemeSchema.safeParse(json);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    throw new ThemeValidationError(nameOrPath, issues);
  }

  return applyFontFallback(result.data, nameOrPath, deps);
}
