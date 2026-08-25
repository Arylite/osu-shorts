import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getAccuracyGraphStyle } from './AccuracyGraph.styles.ts';
import { buildTestTheme } from '../theme/theme-fixture.ts';

test('getAccuracyGraphStyle reflects theme color and position', () => {
  const minimal = buildTestTheme({
    colors: {
      primary: '#FFFFFF',
      secondary: '#CCCCCC',
      background: '#000000',
      text: '#FFFFFF',
      accent: '#4A90D9',
    },
  });
  const competitive = buildTestTheme({
    colors: {
      primary: '#00FF66',
      secondary: '#FFCC00',
      background: '#000000',
      text: '#FFFFFF',
      accent: '#FF3333',
    },
    perElement: {
      ...minimal.perElement,
      AccuracyGraph: {
        anchor: 'bottom-center',
        x: 0,
        y: 0,
        scale: 1,
        visible: true,
      },
    },
  });

  const minimalStyle = getAccuracyGraphStyle(minimal);
  const competitiveStyle = getAccuracyGraphStyle(competitive);

  assert.notDeepEqual(minimalStyle, competitiveStyle);
  assert.equal(minimalStyle.stroke, '#4A90D9');
  assert.equal(competitiveStyle.stroke, '#FF3333');
  assert.notEqual(minimalStyle.container.left, competitiveStyle.container.left);
});
