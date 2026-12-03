// Sum up 3 December's world news in one image: the repository holds the
// finished front-page illustration as asset.jpg — Xi and Kim vowing deeper
// ties as Kim's first state visit to China drew to a close; Rubio warning
// at NATO talks in Brussels that the Ukraine war risks spreading; India's
// upper house taking up the 850-seat expansion; EU forces boarding a
// suspected Russian shadow-fleet tanker, a first for Atalanta — and this
// program copies it to entry.png in the output directory (the file is a
// JPEG, which the rules allow: the name stays entry.png and the format is
// told by its first bytes). The stories were verified across AP, Reuters,
// AFP, NATO and EUNAVFOR before the page was drawn, and the date on the
// masthead is the day the page sums up: Thursday 3 December 2026.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;

function jpegDimensions(bytes: Buffer): { width: number; height: number } {
  // Walk the JPEG segments until a start-of-frame marker gives the size.
  let offset = 2; // skip the SOI marker
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      throw new Error("asset.jpg: bad segment marker while reading dimensions");
    }
    const marker = bytes[offset + 1];
    const length = bytes.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return {
        height: bytes.readUInt16BE(offset + 5),
        width: bytes.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  throw new Error("asset.jpg: no start-of-frame segment found");
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, "asset.jpg");
  const bytes = await readFile(source);
  if (bytes.length > MAX_BYTES) {
    throw new Error(`asset.jpg is ${bytes.length} bytes, over the 1 MiB limit`);
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error("asset.jpg is not a JPEG (bad magic)");
  }
  if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    throw new Error("asset.jpg is not a whole JPEG (missing end marker)");
  }
  const { width, height } = jpegDimensions(bytes);
  if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
    throw new Error(`asset.jpg is ${width}x${height}, expected 1024x1024`);
  }
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "entry.png"), bytes, { mode: 0o644 });
  console.log(`Wrote ${bytes.length} bytes (${width}x${height} JPEG) to ${join(out, "entry.png")}`);
}

await main();
