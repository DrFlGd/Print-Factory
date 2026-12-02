/** The 3D model panel. */
import type { ModuleUI } from '@pf/core';
import { meshInput } from '@pf/mesh/ui';

export function ui(api: ModuleUI): () => void {
  return meshInput(api, { hint: 'An STL, 3MF or OBJ: a figure, a trophy topper, a miniature. Until you choose one, a pawn stands in.' });
}
