import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ThemeValidationError, loadTheme } from './load-theme.ts';

const VALID_THEME = {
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

test('loadTheme resolves a built-in preset by name', async () => {
  const theme = await loadTheme('minimal');

  assert.equal(theme.fonts.family, 'Outfit');
  assert.equal(theme.perElement.InfoCard.visible, true);
  assert.equal(theme.perElement.ComboCounter.visible, false);
});

test('loadTheme resolves a custom filesystem path', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'osu-shorts-theme-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const filePath = join(dir, 'custom-theme.json');
  await writeFile(filePath, JSON.stringify(VALID_THEME));

  const theme = await loadTheme(filePath);

  assert.equal(theme.colors.primary, '#FFFFFF');
  assert.equal(theme.animationSpeedMultiplier, 1);
});

test('loadTheme rejects a schema violation with field detail', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'osu-shorts-theme-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const filePath = join(dir, 'bad-theme.json');
  await writeFile(
    filePath,
    JSON.stringify({
      ...VALID_THEME,
      colors: { ...VALID_THEME.colors, primary: 'not-a-hex-color' },
    }),
  );

  await assert.rejects(
    loadTheme(filePath),
    (error: unknown) => {
      assert.ok(error instanceof ThemeValidationError);
      assert.equal(error.issues.length, 1);
      assert.equal(error.issues[0]?.path, 'colors.primary');
      assert.match(error.issues[0]?.message ?? '', /hex color/);
      assert.match(error.message, /colors\.primary/);
      return true;
    },
  );
});

test('loadTheme falls back to the default font and warns', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'osu-shorts-theme-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const filePath = join(dir, 'unbundled-font-theme.json');
  await writeFile(
    filePath,
    JSON.stringify({
      ...VALID_THEME,
      fonts: { family: 'ThisFontDoesNotExist' },
    }),
  );

  const warnings: string[] = [];
  const theme = await loadTheme(filePath, {
    warn: (message) => warnings.push(message),
  });

  assert.equal(theme.fonts.family, 'Outfit');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0] ?? '', /ThisFontDoesNotExist/);
});
