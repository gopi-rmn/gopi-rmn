import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';

import { getDb } from './db';

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface ProofCaptureResult {
  ok: boolean;
  uri?: string;
  reason?: string;
}

/** Captures a delivery proof photo, resizes/compresses it, saves it to app
 * storage, and queues a ProofUpload row. Matches Build Bible Chapter 05 §5 —
 * capture works fully offline; only the actual network upload (Chapter 04
 * Storage) waits on a configured Supabase project. */
export async function captureProofPhoto(routeId: string, stopId: string): Promise<ProofCaptureResult> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (perm.status !== 'granted') {
    return { ok: false, reason: 'Camera access is off. Enable it in system settings to capture proof photos.' };
  }

  const shot = await ImagePicker.launchCameraAsync({ quality: 0.6, exif: false });
  if (shot.canceled || !shot.assets?.[0]) return { ok: false };

  const manipulated = await ImageManipulator.manipulateAsync(
    shot.assets[0].uri,
    [{ resize: { width: 1600 } }],
    { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
  );

  if (!FileSystem.documentDirectory) return { ok: false, reason: 'Local storage is unavailable on this device.' };
  const dir = `${FileSystem.documentDirectory}proofs/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const fileName = `${stopId}-${Date.now()}.jpg`;
  const dest = `${dir}${fileName}`;
  await FileSystem.copyAsync({ from: manipulated.uri, to: dest });

  const info = await FileSystem.getInfoAsync(dest);
  const sizeKb = info.exists && 'size' in info ? Math.round((info.size ?? 0) / 1024) : 0;

  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(`UPDATE stops SET proofPhoto = ?, clientUpdatedAt = ? WHERE id = ? AND routeId = ?`, [dest, now, stopId, routeId]);
  await db.runAsync(
    `INSERT INTO proof_uploads (id, routeId, stopId, kind, fileName, sizeKb, createdAt, status, progress) VALUES (?, ?, ?, 'photo', ?, ?, ?, 'queued', 0)`,
    [newId('proof'), routeId, stopId, fileName, sizeKb, now]
  );

  return { ok: true, uri: dest };
}
