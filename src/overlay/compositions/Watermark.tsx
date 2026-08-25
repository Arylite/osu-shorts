import type { ReactElement } from 'react';
import { AbsoluteFill } from 'remotion';
import type { OverlayTheme } from '../theme/schema.ts';
import {
  WATERMARK_BASE_FONT_SIZE,
  WATERMARK_BASE_IMAGE_HEIGHT,
  getWatermarkBaseStyle,
} from './Watermark.styles.ts';

export { getWatermarkBaseStyle } from './Watermark.styles.ts';

export interface WatermarkProps {
  // See OverlayProps in ../props.ts for why this index signature is
  // required (Remotion's Composition<Schema, Props> generic bound).
  readonly [key: string]: unknown;
  readonly theme: OverlayTheme;
}

export function Watermark(props: WatermarkProps): ReactElement | null {
  const watermark = props.theme.watermark;
  const style = getWatermarkBaseStyle(props.theme);

  if (watermark?.imagePath !== undefined) {
    return (
      <AbsoluteFill>
        <img
          src={watermark.imagePath}
          alt=""
          style={{ ...style, height: WATERMARK_BASE_IMAGE_HEIGHT }}
        />
      </AbsoluteFill>
    );
  }

  if (watermark?.text !== undefined) {
    return (
      <AbsoluteFill>
        <div style={{ ...style, fontSize: WATERMARK_BASE_FONT_SIZE }}>
          {watermark.text}
        </div>
      </AbsoluteFill>
    );
  }

  return null;
}
