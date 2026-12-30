// Runs in real Chrome, because simulated browsers cannot process images.
import { expect, test } from 'vitest';
import { choosePhotos, preparePhoto } from './photos.ts';

/** A photo whose left half is red and right half is blue. */
async function photo(name: string, width: number, height: number): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = 'red';
  context.fillRect(0, 0, width / 2, height);
  context.fillStyle = 'blue';
  context.fillRect(width / 2, 0, width / 2, height);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg'));
  return new File([blob], name, { type: 'image/jpeg' });
}

const place = 'SECRET-HOME-LOCATION';

/** Adds what a phone writes for a sideways photo: "turn me clockwise", plus private text. */
async function sideways(file: File): Promise<File> {
  const jpeg = new Uint8Array(await file.arrayBuffer());
  const exif = [
    ...new TextEncoder().encode('Exif\0\0MM'), 0, 42, 0, 0, 0, 8, // big-endian; the list starts at 8
    0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0, // one entry: orientation = 6
    ...new TextEncoder().encode(place),
  ];
  const length = exif.length + 2;
  const segment = [0xff, 0xe1, length >> 8, length & 255, ...exif];
  return new File([jpeg.slice(0, 2), Uint8Array.from(segment), jpeg.slice(2)], file.name);
}

const text = async (blob: Blob) => new TextDecoder('latin1').decode(await blob.arrayBuffer());

async function sizeAndColours(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d')!;
  context.drawImage(bitmap, 0, 0);
  const colour = (x: number, y: number) => {
    const [red, , blue] = context.getImageData(x, y, 1, 1).data;
    return red > blue ? 'red' : 'blue';
  };
  const middle = Math.floor(bitmap.width / 2);
  return {
    size: [bitmap.width, bitmap.height],
    top: colour(middle, 5),
    bottom: colour(middle, bitmap.height - 5),
  };
}

test('makes two WebP files of the right width', async () => {
  const file = await photo('SAR-001-1.JPG', 2400, 3200);
  const prepared = await preparePhoto(file);
  expect(prepared).toMatchObject({ file_name: 'sar-001-1.jpg', width: 1200, height: 1600 });
  expect(prepared.hash).toMatch(/^[0-9a-f]{64}$/);
  expect((await preparePhoto(file)).hash).toBe(prepared.hash);
  expect((await sizeAndColours(prepared.thumb)).size).toEqual([480, 640]);
  expect((await sizeAndColours(prepared.large)).size).toEqual([1200, 1600]);
  expect([prepared.thumb.type, prepared.large.type]).toEqual(['image/webp', 'image/webp']);
});

test('turns a sideways photo upright and removes the location', async () => {
  const file = await sideways(await photo('a.jpg', 1000, 600));
  expect(await text(file)).toContain(place);
  const prepared = await preparePhoto(file);
  expect(await sizeAndColours(prepared.large)).toEqual({ size: [600, 1000], top: 'red', bottom: 'blue' });
  for (const blob of [prepared.thumb, prepared.large]) {
    expect(await text(blob)).not.toContain(place);
    expect(await text(blob)).not.toContain('Exif');
  }
});

test('does not enlarge a small photo', async () => {
  const prepared = await preparePhoto(await photo('small.png', 300, 400));
  expect(prepared).toMatchObject({ width: 300, height: 400 });
  expect((await sizeAndColours(prepared.thumb)).size).toEqual([300, 400]);
});

test('refuses a text file named .jpg', async () => {
  await expect(preparePhoto(new File(['hello'], 'fake.jpg'))).rejects.toThrow(/fake.jpg is not a photo/);
});

test('pairs files with the names in the CSV', () => {
  const file = (name: string) => new File(['x'], name);
  const mentioned = new Set(['a.jpg', 'b.jpg']);
  const { chosen, issues } = choosePhotos([file('A.jpg'), file('a.JPG'), file('other.jpg')], mentioned);
  expect([...chosen.keys()]).toEqual(['a.jpg']);
  expect(issues.map((issue) => issue.level)).toEqual(['error', 'warning']);
  expect(issues[0].message).toMatch(/Two selected photos/);

  // Many unused photos usually mean the wrong CSV file: one question, not a long list.
  const wrongCsv = choosePhotos(['c', 'd', 'e', 'f'].map((n) => file(`${n}.jpg`)), mentioned).issues;
  expect(wrongCsv).toHaveLength(1);
  expect(wrongCsv[0]).toMatchObject({ level: 'warning', message: expect.stringMatching(/^4 of the 4 .*right CSV file\?$/) });
  const many = Array.from({ length: 201 }, (_, i) => file(`${i}.jpg`));
  expect(choosePhotos(many, mentioned).issues).toMatchObject([{ level: 'error' }]);
  const big = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'b.jpg');
  expect(choosePhotos([big], mentioned).issues[0].message).toMatch(/20 MB/);
});

test('50 phone photos keep the page responsive', async () => {
  const file = await photo('phone.jpg', 3000, 4000);
  let longest = 0;
  let last = performance.now();
  const timer = setInterval(() => {
    longest = Math.max(longest, performance.now() - last);
    last = performance.now();
  }, 20);
  const started = performance.now();
  for (let i = 0; i < 50; i += 1) await preparePhoto(file);
  clearInterval(timer);
  console.log(`50 photos: ${Math.round(performance.now() - started)} ms; longest pause ${Math.round(longest)} ms`);
  expect(longest).toBeLessThan(1500);
}, 90_000);
