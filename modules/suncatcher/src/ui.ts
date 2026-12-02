/** The Picture panel, for designs traced from a picture. */
import type { ModuleUI } from '@pf/core';
import { imageInput } from '@pf/shell';

export function ui(api: ModuleUI): () => void {
  return imageInput(api, {
    panelTitle: 'Picture',
    sample: { id: 'suncatcher', emoji: 'noto-color:1f98b' },
    title: 'Prepare the picture',
    maxColors: 6,
    hint: 'For the Picture design. PNG, JPG, WebP or SVG: bold shapes in a few flat colours work best, like a colouring book.',
  });
}
