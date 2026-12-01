// Share a picture as a real photo. Builds from 1.0.2 (second build) include a tiny native
// module (modules/share-image) that hands iOS an image, so the share sheet offers
// "Save Image" and WhatsApp, Instagram and Messages get a photo. Older builds don't have
// it, so they fall back to sharing the file (works with recent contacts, shows "Save to Files").

import { requireOptionalNativeModule } from 'expo';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

type ShareImageModule = {
  shareAsync(path: string): Promise<{ completed: boolean; activityType: string }>;
};

const native = Platform.OS === 'ios' ? requireOptionalNativeModule<ShareImageModule>('ShareImage') : null;

/** Whether this build can share as a real image. */
export const canShareAsImage = !!native;

/** Opens the share sheet. Resolves when the sheet closes, with where it went (if known). */
export async function shareImage(fileUri: string): Promise<{ completed: boolean; target: string }> {
  if (native) {
    const r = await native.shareAsync(fileUri);
    return { completed: r.completed, target: r.activityType || 'unknown' };
  }
  await Sharing.shareAsync(fileUri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share' });
  return { completed: true, target: 'file' };
}
