/**
 * Opens the emoji picker. The picker and the emoji lists load on first use, so pages that
 * never open it do not pay for the 3,500 bundled emoji files.
 */
import type { EmojiStyle } from '@pf/symbols/emoji';
import type { PickedEmoji } from './emoji-picker';

export type { PickedEmoji };

export async function pickEmoji(initial?: EmojiStyle): Promise<PickedEmoji | null> {
  const { openEmojiPicker } = await import('./emoji-picker');
  return openEmojiPicker(initial);
}
