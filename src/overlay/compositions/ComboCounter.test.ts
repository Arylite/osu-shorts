import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getComboCounterStyle } from './ComboCounter.styles.ts';
import { buildTestTheme } from '../theme/theme-fixture.ts';

test('getComboCounterStyle reflects theme color, font and position', () => {
  const minimal = buildTestTheme({
    colors: {
      primary: '#111111',
      secondary: '#CCCCCC',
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
      background: '#111111',
      text: '#FFFFFF',
      accent: '#FF3333',
    },
    fonts: { family: 'RobotoMono' },
    perElement: {
      ...minimal.perElement,
      ComboCounter: {
        anchor: 'top-right',
        x: 0,
        y: 0,
        scale: 1.2,
        visible: true,
      },
    },
  });

  const minimalStyle = getComboCounterStyle(minimal);
  const competitiveStyle = getComboCounterStyle(competitive);

  assert.notDeepEqual(minimalStyle, competitiveStyle);
  assert.equal(minimalStyle.color, '#111111');
  assert.equal(competitiveStyle.color, '#00FF66');
  assert.equal(minimalStyle.fontFamily, 'Outfit');
  assert.equal(competitiveStyle.fontFamily, 'RobotoMono');
  assert.equal(competitiveStyle.transform, 'scale(1.2)');
  assert.match(String(minimalStyle.textShadow), /#000000/);
  assert.match(String(competitiveStyle.textShadow), /#111111/);
});
