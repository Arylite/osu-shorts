import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getWatermarkBaseStyle } from './Watermark.styles.ts';
import { buildTestTheme } from '../theme/theme-fixture.ts';

test('getWatermarkBaseStyle reflects theme color and font', () => {
  const minimal = buildTestTheme({
    colors: {
      primary: '#FFFFFF',
      secondary: '#CCCCCC',
      background: '#000000',
      text: '#111111',
      accent: '#4A90D9',
    },
    fonts: { family: 'Outfit' },
  });
  const streamer = buildTestTheme({
    colors: {
      primary: '#9146FF',
      secondary: '#FFFFFF',
      background: '#0E0E10',
      text: '#EEEEEE',
      accent: '#FF61E6',
    },
    fonts: { family: 'RobotoMono' },
  });

  const minimalStyle = getWatermarkBaseStyle(minimal);
  const streamerStyle = getWatermarkBaseStyle(streamer);

  assert.notDeepEqual(minimalStyle, streamerStyle);
  assert.equal(minimalStyle.color, '#111111');
  assert.equal(streamerStyle.color, '#EEEEEE');
  assert.equal(minimalStyle.fontFamily, 'Outfit');
  assert.equal(streamerStyle.fontFamily, 'RobotoMono');
});
