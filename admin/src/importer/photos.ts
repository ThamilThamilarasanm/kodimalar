// Prepares photos in the browser. Rules are in section 5.5 of the plan.
import type { Issue } from './csv.ts';

export type PreparedPhoto = {
  file_name: string;
  hash: string; // of the original file; the uploaded files are named after it
  width: number;
  height: number;
  thumb: Blob;
  large: Blob;
};

const maxFiles = 200;
const maxFileBytes = 20 * 1024 * 1024;
const maxPreparedBytes = 2 * 1024 * 1024; // the photo store refuses more

/** Pairs the selected files with the photo names in the CSV. Names are compared in lower case. */
export function choosePhotos(files: File[], mentioned: ReadonlySet<string>) {
  const chosen = new Map<string, File>();
  const issues: Issue[] = [];
  const add = (level: Issue['level'], message: string) =>
    void issues.push({ level, row: null, column: 'images', message });

  if (files.length > maxFiles) {
    add('error', `You selected ${files.length} photos; the limit is ${maxFiles}. Upload the products in smaller groups.`);
    return { chosen, issues };
  }
  const unused: string[] = [];
  for (const file of files) {
    const name = file.name.toLowerCase();
    if (!mentioned.has(name)) {
      unused.push(file.name);
    } else if (chosen.has(name)) {
      add('error', `Two selected photos are called ${name}. Rename one of them, and use the new name in the file.`);
    } else if (file.size > maxFileBytes) {
      add('error', `${file.name} is larger than 20 MB. Save a smaller copy and select that.`);
    } else {
      chosen.set(name, file);
    }
  }
  if (unused.length > 3) { // most likely the wrong CSV file, so ask once instead of listing every photo
    add('warning', `${unused.length} of the ${files.length} selected photos are not used by any product in this file, so they will not be uploaded. Did you choose the right CSV file?`);
  } else {
    for (const name of unused) add('warning', `${name} is not used by any product in the file, so it will not be uploaded.`);
  }
  return { chosen, issues };
}

/**
 * Prepare one photo at a time to limit memory use. Errors carry a message for the user.
 * Drawing on a canvas also drops hidden data such as the place where the photo was taken.
 */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!window.isSecureContext) {
    throw new Error('Photos can only be prepared on a secure page. Open this page on the PC itself.');
  }
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name} is not a photo this browser can open. Save it as JPG and select it again.`);
  }
  try {
    const thumb = await toWebp(bitmap, 480, file.name);
    const large = await toWebp(bitmap, 1200, file.name);
    return {
      file_name: file.name.toLowerCase(), hash,
      width: large.width, height: large.height, thumb: thumb.blob, large: large.blob,
    };
  } finally {
    bitmap.close();
  }
}

async function toWebp(bitmap: ImageBitmap, maxWidth: number, name: string) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(maxWidth, bitmap.width);
  canvas.height = Math.max(1, Math.round((bitmap.height * canvas.width) / bitmap.width));
  const context = canvas.getContext('2d');
  if (context) {
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  const { width, height } = canvas;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
  canvas.width = 0; // frees the memory now
  if (!blob) throw new Error(`${name} could not be prepared. Crop it or save a smaller copy.`);
  if (blob.type !== 'image/webp') {
    throw new Error('This browser cannot prepare photos. Use the current Chrome or Edge.');
  }
  if (blob.size > maxPreparedBytes) {
    throw new Error(`${name} is too large even after shrinking. Crop it and select it again.`);
  }
  return { blob, width, height };
}
