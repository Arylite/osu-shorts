import type { ReactElement } from 'react';
import { AbsoluteFill } from 'remotion';
import { InfoCard } from './compositions/InfoCard.tsx';
import { ComboCounter } from './compositions/ComboCounter.tsx';
import { AccuracyGraph } from './compositions/AccuracyGraph.tsx';
import { JudgementPopup } from './compositions/JudgementPopup.tsx';
import { Watermark } from './compositions/Watermark.tsx';
import type { ThemedOverlayProps } from './props.ts';

export function OverlayScene(props: ThemedOverlayProps): ReactElement {
  return (
    <AbsoluteFill>
      <InfoCard {...props} />
      <ComboCounter {...props} />
      <AccuracyGraph {...props} />
      <JudgementPopup {...props} />
      <Watermark theme={props.theme} />
    </AbsoluteFill>
  );
}
