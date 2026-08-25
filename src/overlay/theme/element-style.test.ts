import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getElementStyle } from './element-style.ts';

test('getElementStyle differs between anchors', () => {
  const topLeft = getElementStyle({
    anchor: 'top-left',
    x: 0,
    y: 0,
    scale: 1,
    visible: true,
  });
  const bottomRight = getElementStyle({
    anchor: 'bottom-right',
    x: 0,
    y: 0,
    scale: 1,
    visible: true,
  });

  assert.notDeepEqual(topLeft, bottomRight);
  assert.ok('top' in topLeft);
  assert.ok('left' in topLeft);
  assert.ok('bottom' in bottomRight);
  assert.ok('right' in bottomRight);
});

test('getElementStyle scale changes the transform', () => {
  const small = getElementStyle({
    anchor: 'top-left',
    x: 0,
    y: 0,
    scale: 1,
    visible: true,
  });
  const large = getElementStyle({
    anchor: 'top-left',
    x: 0,
    y: 0,
    scale: 2,
    visible: true,
  });

  assert.notEqual(small.transform, large.transform);
  assert.equal(large.transform, 'scale(2)');
});

test('getElementStyle custom anchor uses x/y offsets', () => {
  const style = getElementStyle({
    anchor: 'custom',
    x: 123,
    y: 456,
    scale: 1,
    visible: true,
  });

  assert.equal(style.top, 456);
  assert.equal(style.left, 123);
});

test('getElementStyle bottom-center centers via transform', () => {
  const style = getElementStyle({
    anchor: 'bottom-center',
    x: 0,
    y: 0,
    scale: 1,
    visible: true,
  });

  assert.equal(style.left, '50%');
  assert.match(String(style.transform), /translateX\(-50%\)/);
});
