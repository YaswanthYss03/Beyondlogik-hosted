// Re-encodes the pictures embedded in the Lottie animations (public/outcrowd/lottie/*.json) as WebP. File names and the
// animation itself stay the same. Only pictures that get at least 10 % smaller are replaced, so it is safe to re-run.
//   node tools/optimize-lottie.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public/outcrowd/lottie');
let before = 0, after = 0;

// how close a re-encoded picture is to the original, as it appears on screen (colour weighted by opacity); dB, higher is closer
async function likeness(a, b) {
  const [x, y] = await Promise.all([a, b].map((buf) => sharp(buf).ensureAlpha().raw().toBuffer()));
  let error = 0;
  for (let i = 0; i < x.length; i += 4) {
    for (let c = 0; c < 3; c++) error += ((x[i + c] * x[i + 3] - y[i + c] * y[i + 3]) / 255) ** 2;
    error += (x[i + 3] - y[i + 3]) ** 2;
  }
  return error ? 10 * Math.log10((255 ** 2 * x.length) / error) : Infinity;
}
for (const name of fs.readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
  const file = path.join(DIR, name), text = fs.readFileSync(file, 'utf8'), data = JSON.parse(text);
  let changed = 0;
  for (const asset of data.assets || []) {
    const m = /^data:image\/(png|jpe?g);base64,(.+)$/s.exec(asset.p || '');
    if (!m) continue;
    const input = Buffer.from(m[2], 'base64');
    // flat-colour PNGs are usually smaller lossless, photographic frames lossy: take whichever wins. Lossy is only
    // accepted when the difference can't be seen (small icons tend to fail this and stay lossless or as they were)
    const lossy = await sharp(input).webp({ quality: 86, alphaQuality: 95, effort: 6, smartSubsample: true }).toBuffer();
    const tries = (await likeness(input, lossy)) >= 35 ? [lossy] : [];
    if (m[1] === 'png') tries.push(await sharp(input).webp({ lossless: true, effort: 6 }).toBuffer());
    const output = tries.sort((x, y) => x.length - y.length)[0];
    if (!output || output.length > input.length * 0.9) continue;
    asset.p = 'data:image/webp;base64,' + output.toString('base64');
    changed++;
  }
  if (!changed) continue;
  const out = JSON.stringify(data);
  fs.writeFileSync(file, out);
  before += text.length; after += out.length;
  console.log(`${name.padEnd(42)} ${changed.toString().padStart(3)} pictures  ${(text.length / 1024).toFixed(0).padStart(6)} KB → ${(out.length / 1024).toFixed(0).padStart(6)} KB`);
}
console.log(`total ${(before / 1048576).toFixed(1)} MB → ${(after / 1048576).toFixed(1)} MB`);
