/** The Photo panel: the tools, traced as one silhouette. */
import type { ModuleUI } from '@pf/core';
import { imageInput } from '@pf/shell';

export function ui(api: ModuleUI): () => void {
  return imageInput(api, {
    panelTitle: 'Photo',
    title: 'Trace the tools',
    monochrome: true,
    resolution: 1000,
    hint: 'A photo from straight above, the tools on a sheet of plain paper, cropped to the paper. Even light, no flash, and space between the tools.',
  });
}
