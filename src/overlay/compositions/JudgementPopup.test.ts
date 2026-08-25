import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getJudgementPopupStyle } from './JudgementPopup.styles.ts';
import { buildTestTheme } from '../theme/theme-fixture.ts';

test('getJudgementPopupStyle reflects theme color, font, position', () => {
  const minimal = buildTestTheme({
    colors: {
      primary: '#FFFFFF',
      secondary: '#111111',
      background: '#000000',
      text: '#FFFFFF',
      accent: '#4A90D9',
    },
    fonts: { family: 'Outfit' },
  });
  const competitive = buildTestTheme({
    colors: {
      primary: '#00FF66',
      secondary: '#FFCC00',
      background: '#000000',
      text: '#FFFFFF',
      accent: '#FF3333',
    },
    fonts: { family: 'RobotoMono' },
    perElement: {
      ...minimal.perElement,
      JudgementPopup: {
        anchor: 'bottom-left',
        x: 0,
        y: 0,
        scale: 1.1,
        visible: true,
      },
    },
  });

  const minimalStyle = getJudgementPopupStyle(minimal);
  const competitiveStyle = getJudgementPopupStyle(competitive);

  assert.notDeepEqual(minimalStyle, competitiveStyle);
  assert.equal(minimalStyle.color, '#111111');
  assert.equal(competitiveStyle.color, '#FFCC00');
  assert.equal(minimalStyle.fontFamily, 'Outfit');
  assert.equal(competitiveStyle.fontFamily, 'RobotoMono');
  assert.equal(competitiveStyle.transform, 'scale(1.1)');
});
