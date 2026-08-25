import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import {
  renderMedia,
  renderStill,
  selectComposition,
} from '@remotion/renderer';
import { findProjectRoot } from '../lib/system/project-root.ts';
import type { OverlayProps } from './props.ts';
import type { OverlayTheme } from './theme/schema.ts';
import { DEFAULT_THEME } from './theme/default-theme.ts';

const PROJECT_ROOT = findProjectRoot(dirname(fileURLToPath(import.meta.url)));
const ROOT_ENTRY = join(PROJECT_ROOT, 'src', 'overlay', 'Root.tsx');

// Bundling is expensive (webpack) and the output only depends on the
// compositions' source, not on render inputs - so it's memoized for
// the lifetime of the process instead of redone per render call.
let bundlePromise: Promise<string> | undefined;

function getServeUrl(): Promise<string> {
  bundlePromise ??= bundle({ entryPoint: ROOT_ENTRY });
  return bundlePromise;
}

export class OverlayRenderError extends Error {
  readonly compositionId: string;

  constructor(compositionId: string, cause: unknown) {
    super(`Remotion failed to render composition "${compositionId}"`);
    this.name = 'OverlayRenderError';
    this.compositionId = compositionId;
    this.cause = cause;
  }
}

export interface RenderOverlayInput {
  readonly outputPath: string;
  readonly props: OverlayProps;
  readonly theme?: OverlayTheme;
}

export async function renderOverlay(input: RenderOverlayInput): Promise<void> {
  const compositionId = 'Overlay';
  const inputProps = { ...input.props, theme: input.theme ?? DEFAULT_THEME };

  try {
    const serveUrl = await getServeUrl();
    const composition = await selectComposition({
      serveUrl,
      id: compositionId,
      inputProps,
    });

    await renderMedia({
      composition,
      serveUrl,
      codec: 'vp9',
      pixelFormat: 'yuva420p',
      // Alpha output requires PNG frame capture; the default image
      // format doesn't carry a channel to encode transparency from.
      imageFormat: 'png',
      outputLocation: input.outputPath,
      inputProps,
    });
  } catch (error) {
    throw new OverlayRenderError(compositionId, error);
  }
}

export interface RenderCompositionFrameInput {
  readonly compositionId: string;
  readonly frame: number;
  readonly props: OverlayProps;
  readonly theme?: OverlayTheme;
}

// Renders a single frame in-memory (no file written) - used to prove
// a composition renders correctly at a given timestamp without
// producing a full video.
export async function renderCompositionFrame(
  input: RenderCompositionFrameInput,
): Promise<Buffer> {
  const inputProps = { ...input.props, theme: input.theme ?? DEFAULT_THEME };

  try {
    const serveUrl = await getServeUrl();
    const composition = await selectComposition({
      serveUrl,
      id: input.compositionId,
      inputProps,
    });

    const { buffer } = await renderStill({
      composition,
      serveUrl,
      output: null,
      frame: input.frame,
      imageFormat: 'png',
      inputProps,
    });

    if (buffer === null) {
      throw new Error('renderStill returned no image buffer');
    }

    return buffer;
  } catch (error) {
    throw new OverlayRenderError(input.compositionId, error);
  }
}
