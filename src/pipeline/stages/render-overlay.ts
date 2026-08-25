import { resolve } from 'node:path';
import { renderOverlay as renderOverlayDefault } from '../../overlay/render.ts';
import type { OverlayProps } from '../../overlay/props.ts';
import type { OverlayTheme } from '../../overlay/theme/schema.ts';

const OUTPUT_FILENAME = 'overlay.webm';

export interface RenderOverlayStageInput {
  readonly workspaceDir: string;
  readonly props: OverlayProps;
  readonly theme: OverlayTheme;
}

export interface RenderOverlayStageDeps {
  readonly renderOverlay: (input: {
    outputPath: string;
    props: OverlayProps;
    theme: OverlayTheme;
  }) => Promise<void>;
}

const defaultDeps: RenderOverlayStageDeps = {
  renderOverlay: renderOverlayDefault,
};

export async function renderOverlayStage(
  input: RenderOverlayStageInput,
  deps: RenderOverlayStageDeps = defaultDeps,
): Promise<string> {
  const outputPath = resolve(input.workspaceDir, OUTPUT_FILENAME);

  await deps.renderOverlay({
    outputPath,
    props: input.props,
    theme: input.theme,
  });

  return outputPath;
}
