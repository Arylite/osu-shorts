import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderCompositionFrame } from './render.ts';
import { buildTestTheme } from './theme/theme-fixture.ts';
import type { OverlayProps } from './props.ts';
import type { OverlayTheme } from './theme/schema.ts';

const COMPOSITION_IDS = [
  'InfoCard',
  'ComboCounter',
  'AccuracyGraph',
  'JudgementPopup',
];

const SAMPLE_PROPS: OverlayProps = {
  timeline: {
    mode: 'full',
    hits: [
      { time: 0, hitTime: 0, judgement: '300', combo: 1 },
      { time: 500, hitTime: 520, judgement: '100', combo: 2 },
    ],
  },
  playerName: 'tester',
  mods: ['HD', 'DT'],
  beatmapVersion: 'Insane',
};

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const VISIBLE_THEME = buildTestTheme({});
const HIDDEN_THEME = buildTestTheme({
  perElement: {
    InfoCard: { ...VISIBLE_THEME.perElement.InfoCard, visible: false },
    ComboCounter: {
      ...VISIBLE_THEME.perElement.ComboCounter,
      visible: false,
    },
    AccuracyGraph: {
      ...VISIBLE_THEME.perElement.AccuracyGraph,
      visible: false,
    },
    JudgementPopup: {
      ...VISIBLE_THEME.perElement.JudgementPopup,
      visible: false,
    },
  },
});

for (const compositionId of COMPOSITION_IDS) {
  test(
    `renders a frame for ${compositionId} at a given timestamp`,
    { timeout: 120_000 },
    async () => {
      const buffer = await renderCompositionFrame({
        compositionId,
        frame: 30,
        props: SAMPLE_PROPS,
        theme: VISIBLE_THEME,
      });

      assert.ok(buffer.length > 0);
      assert.deepEqual(buffer.subarray(0, 8), PNG_SIGNATURE);
    },
  );

  test(
    `${compositionId} renders nothing when theme visible is false`,
    { timeout: 120_000 },
    async () => {
      // Frame 45 (750ms) is past both sample hits (0ms, 520ms), so
      // AccuracyGraph has 2+ points to draw a real line - at frame 30
      // it only has 1 point, which draws nothing regardless of
      // visibility and would make this assertion meaningless.
      const frame = 45;
      const visibleBuffer = await renderCompositionFrame({
        compositionId,
        frame,
        props: SAMPLE_PROPS,
        theme: VISIBLE_THEME,
      });
      const hiddenBuffer = await renderCompositionFrame({
        compositionId,
        frame,
        props: SAMPLE_PROPS,
        theme: HIDDEN_THEME,
      });

      // A frame with nothing drawn (fully transparent) PNG-compresses
      // dramatically smaller than one with real content - a cheap,
      // reliable proxy for "rendered nothing" without a PNG decoder.
      assert.ok(hiddenBuffer.length < visibleBuffer.length);
    },
  );
}

const WATERMARK_TEXT_THEME: OverlayTheme = buildTestTheme({
  watermark: { text: 'watch live on twitch.tv/example' },
});
const WATERMARK_IMAGE_THEME: OverlayTheme = buildTestTheme({
  watermark: { imagePath: 'https://example.com/watermark.png' },
});
const WATERMARK_NONE_THEME: OverlayTheme = buildTestTheme({});

test(
  'Watermark renders text mode',
  { timeout: 120_000 },
  async () => {
    const buffer = await renderCompositionFrame({
      compositionId: 'Watermark',
      frame: 0,
      props: SAMPLE_PROPS,
      theme: WATERMARK_TEXT_THEME,
    });

    assert.ok(buffer.length > 0);
    assert.deepEqual(buffer.subarray(0, 8), PNG_SIGNATURE);
  },
);

test(
  'Watermark renders image mode without crashing',
  { timeout: 120_000 },
  async () => {
    const buffer = await renderCompositionFrame({
      compositionId: 'Watermark',
      frame: 0,
      props: SAMPLE_PROPS,
      theme: WATERMARK_IMAGE_THEME,
    });

    assert.ok(buffer.length > 0);
    assert.deepEqual(buffer.subarray(0, 8), PNG_SIGNATURE);
  },
);

test(
  'Watermark renders nothing when omitted entirely',
  { timeout: 120_000 },
  async () => {
    const withText = await renderCompositionFrame({
      compositionId: 'Watermark',
      frame: 0,
      props: SAMPLE_PROPS,
      theme: WATERMARK_TEXT_THEME,
    });
    const withNone = await renderCompositionFrame({
      compositionId: 'Watermark',
      frame: 0,
      props: SAMPLE_PROPS,
      theme: WATERMARK_NONE_THEME,
    });

    assert.ok(withNone.length < withText.length);
  },
);
