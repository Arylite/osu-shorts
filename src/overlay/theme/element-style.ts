import type { CSSProperties } from 'react';
import type { ThemeElementConfig } from './schema.ts';

const EDGE_MARGIN_PX = 48;

// Pure anchor/offset/scale -> CSS resolution, shared by every
// composition and directly unit-testable without going through a
// Remotion render.
export function getElementStyle(config: ThemeElementConfig): CSSProperties {
  const scale = `scale(${config.scale})`;

  switch (config.anchor) {
    case 'top-left':
      return {
        position: 'absolute',
        top: EDGE_MARGIN_PX,
        left: EDGE_MARGIN_PX,
        transform: scale,
        transformOrigin: 'top left',
      };
    case 'top-right':
      return {
        position: 'absolute',
        top: EDGE_MARGIN_PX,
        right: EDGE_MARGIN_PX,
        transform: scale,
        transformOrigin: 'top right',
      };
    case 'bottom-left':
      return {
        position: 'absolute',
        bottom: EDGE_MARGIN_PX,
        left: EDGE_MARGIN_PX,
        transform: scale,
        transformOrigin: 'bottom left',
      };
    case 'bottom-right':
      return {
        position: 'absolute',
        bottom: EDGE_MARGIN_PX,
        right: EDGE_MARGIN_PX,
        transform: scale,
        transformOrigin: 'bottom right',
      };
    case 'bottom-center':
      return {
        position: 'absolute',
        bottom: EDGE_MARGIN_PX,
        left: '50%',
        transform: `translateX(-50%) ${scale}`,
        transformOrigin: 'bottom center',
      };
    case 'custom':
      return {
        position: 'absolute',
        top: config.y,
        left: config.x,
        transform: scale,
        transformOrigin: 'top left',
      };
  }
}
