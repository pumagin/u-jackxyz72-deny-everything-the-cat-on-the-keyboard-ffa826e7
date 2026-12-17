// Deny Everything: The Cat on the Keyboard
// Writes the finished one-frame gag to /output/entry.png after checking
// it against the gate caps (PNG, at most 1024x1024, at most 1 MiB).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "artwork.png");
const bytes = readFileSync(sourcePath);

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
for (let i = 0; i < PNG_SIGNATURE.length; i++) {
  if (bytes[i] !== PNG_SIGNATURE[i]) {
    throw new Error("artwork.png is not a PNG file");
  }
}

// IHDR is the first chunk: width and height are big-endian uint32
// at byte offsets 16 and 20.
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
const MAX_SIDE = 1024;
const MAX_BYTES = 1024 * 1024;
if (width > MAX_SIDE || height > MAX_SIDE) {
  throw new Error(`artwork is ${width}x${height}, over the ${MAX_SIDE}px cap`);
}
if (bytes.length > MAX_BYTES) {
  throw new Error(`artwork is ${bytes.length} bytes, over the 1 MiB cap`);
}

// A whole PNG ends with the IEND chunk; refuse a truncated artwork
// rather than handing the gate a broken file.
const tail = bytes.subarray(bytes.length - 12).toString("latin1");
if (!tail.includes("IEND")) {
  throw new Error("artwork.png has no IEND chunk; the file looks truncated");
}

// The grader mounts /output; a local run may not be able to write
// there, so fall back to ./out instead of failing outright.
function writeEntry(): string {
  for (const dir of ["/output", join(here, "out")]) {
    try {
      mkdirSync(dir, { recursive: true });
      const destination = join(dir, "entry.png");
      writeFileSync(destination, bytes);
      return destination;
    } catch {
      // try the next candidate directory
    }
  }
  throw new Error("could not write entry.png to /output or ./out");
}

const destination = writeEntry();
console.log(`wrote ${destination}: ${width}x${height}, ${bytes.length} bytes`);
