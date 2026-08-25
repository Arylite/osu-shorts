import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getInfoCardStyle } from './InfoCard.styles.ts';
import { buildTestTheme } from '../theme/theme-fixture.ts';

test('getInfoCardStyle reflects theme color, font and position', () => {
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
  const competitive = buildTestTheme({
    colors: {
      primary: '#00FF66',
      secondary: '#FFCC00',
      background: '#000000',
      text: '#EEEEEE',
      accent: '#FF3333',
    },
    fonts: { family: 'RobotoMono' },
    perElement: {
      ...minimal.perElement,
      InfoCard: {
        anchor: 'bottom-right',
        x: 0,
        y: 0,
        scale: 1.5,
        visible: true,
      },
    },
  });

  const minimalStyle = getInfoCardStyle(minimal);
  const competitiveStyle = getInfoCardStyle(competitive);

  assert.notDeepEqual(minimalStyle, competitiveStyle);
  assert.equal(minimalStyle.color, '#111111');
  assert.equal(competitiveStyle.color, '#EEEEEE');
  assert.equal(minimalStyle.fontFamily, 'Outfit');
  assert.equal(competitiveStyle.fontFamily, 'RobotoMono');
  assert.equal(competitiveStyle.transform, 'scale(1.5)');
  assert.notEqual(minimalStyle.top, competitiveStyle.top);
});
