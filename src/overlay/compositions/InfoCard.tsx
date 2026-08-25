import type { ReactElement } from 'react';
import { AbsoluteFill } from 'remotion';
import { getInfoCardStyle } from './InfoCard.styles.ts';
import type { ThemedOverlayProps } from '../props.ts';

export { getInfoCardStyle } from './InfoCard.styles.ts';

export function InfoCard(props: ThemedOverlayProps): ReactElement | null {
  if (!props.theme.perElement.InfoCard.visible) {
    return null;
  }

  return (
    <AbsoluteFill>
      <div style={getInfoCardStyle(props.theme)}>
        <div>{props.playerName}</div>
        <div>{props.beatmapVersion}</div>
        <div>{props.mods.join(', ')}</div>
      </div>
    </AbsoluteFill>
  );
}
