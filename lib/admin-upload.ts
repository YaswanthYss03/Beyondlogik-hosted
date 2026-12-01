'use client';
/** Image upload from the admin panel: a one-time signature from our server, then straight to Cloudinary. */
import { api } from './firebase-client';

export interface Uploaded { url: string; width: number; height: number }
const MAX = 10 * 1024 * 1024; // Cloudinary's free-plan limit per image

export async function uploadImage(file: File, module = 'insights', onProgress?: (p: number) => void): Promise<Uploaded> {
  if (!/^image\/(jpeg|png|webp|gif|avif|svg\+xml)$/.test(file.type)) throw new Error('Use a JPG, PNG, WebP, GIF, AVIF or SVG image');
  if (file.size > MAX) throw new Error('Images can be up to 10 MB');
  const sig = await api<{ cloudName: string; apiKey: string; folder: string; timestamp: number; signature: string }>('/api/admin/media', { body: { module } });
  const fd = new FormData();
  fd.append('file', file);
  fd.append('api_key', sig.apiKey);
  fd.append('timestamp', String(sig.timestamp));
  fd.append('folder', sig.folder);
  fd.append('signature', sig.signature);
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => {
      try {
        const j = JSON.parse(x.responseText);
        if (x.status >= 300) return reject(new Error(j.error?.message || 'upload failed'));
        resolve({ url: j.secure_url, width: j.width, height: j.height });
      } catch { reject(new Error('upload failed')); }
    };
    x.onerror = () => reject(new Error('upload failed: check your connection'));
    x.send(fd);
  });
}
