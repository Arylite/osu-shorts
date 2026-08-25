import type { ReactElement } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { getLatestJudgementAt } from '../timeline-query.ts';
import {
  JUDGEMENT_LABEL,
  JUDGEMENT_POPUP_BASE_VISIBLE_FOR_MS,
  getJudgementPopupStyle,
} from './JudgementPopup.styles.ts';
import type { ThemedOverlayProps } from '../props.ts';

export { getJudgementPopupStyle } from './JudgementPopup.styles.ts';

export function JudgementPopup(
  props: ThemedOverlayProps,
): ReactElement | null {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  // Faster overall animation speed shows each judgement for less time.
  const speed = props.theme.animationSpeedMultiplier;
  const visibleForMs = JUDGEMENT_POPUP_BASE_VISIBLE_FOR_MS / speed;
  const judgement = getLatestJudgementAt(props.timeline, timeMs, visibleForMs);
  const config = props.theme.perElement.JudgementPopup;

  if (!config.visible || judgement === undefined) {
    return null;
  }

  return (
    <AbsoluteFill>
      <div style={getJudgementPopupStyle(props.theme)}>
        {JUDGEMENT_LABEL[judgement]}
      </div>
    </AbsoluteFill>
  );
}
