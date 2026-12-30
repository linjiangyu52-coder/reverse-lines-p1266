// Upside-Down Ledger: read a file's lines bottom-up.
//
// Lines are separated by LF (0x0A) only. Every other byte -- CR, BOM,
// NUL, any UTF-8 sequence -- belongs to its line and is copied exactly,
// because the program works on raw bytes and never decodes the text.
// A trailing LF terminates the last line; it does not add an empty one.
// Output is the lines in reverse order, each followed by one LF, so an
// input with no final LF gains one and an empty input stays empty.
//
// Grader mode (no argument): read the only file in /input, write
// /output/<same id>.out. Brief mode (path argument): write to stdout.
//
// Cost is linear: one pass to index the line starts into a typed array
// sized by a first count, then one pass copying each line's byte span
// into a single preallocated output buffer, last line first. Nothing is
// built per line, so a million lines cost a million small copies into
// memory that already exists -- no quadratic list surgery, no per-line
// writes, and the answer is on disk (writeFileSync) before exit.

const fs = require("node:fs");
const path = require("node:path");

const LF = 0x0a;

function reverseLines(buf) {
  const n = buf.length;
  if (n === 0) return buf;
  const endsWithLf = buf[n - 1] === LF;

  // First count the lines so the index can be one exact typed array:
  // every LF ends a line, and bytes after the last LF are one more.
  let lines = 0;
  for (let at = buf.indexOf(LF); at !== -1; at = buf.indexOf(LF, at + 1)) {
    lines++;
  }
  if (!endsWithLf) lines++;

  const starts = new Uint32Array(lines);
  let slot = 0;
  starts[slot++] = 0;
  for (let at = buf.indexOf(LF); at !== -1; at = buf.indexOf(LF, at + 1)) {
    if (at + 1 < n) starts[slot++] = at + 1;
  }

  // The answer is the input's bytes with the same number of LFs, plus
  // one final LF when the input lacked it.
  const out = Buffer.allocUnsafe(n + (endsWithLf ? 0 : 1));
  let write = 0;
  for (let i = lines - 1; i >= 0; i--) {
    const start = starts[i];
    let end;
    if (i + 1 < lines) {
      end = starts[i + 1] - 1; // drop this line's own LF; re-added below
    } else {
      end = endsWithLf ? n - 1 : n;
    }
    if (end > start) {
      buf.copy(out, write, start, end);
      write += end - start;
    }
    out[write++] = LF;
  }
  return out;
}

function main() {
  const arg = process.argv[2];
  if (arg) {
    process.stdout.write(reverseLines(fs.readFileSync(arg)));
    return;
  }
  const names = fs.readdirSync("/input").filter((name) => name.endsWith(".in"));
  if (names.length !== 1) {
    throw new Error(
      "expected exactly one .in file in /input, got " + names.length,
    );
  }
  const id = names[0].slice(0, -".in".length);
  const answer = reverseLines(fs.readFileSync(path.join("/input", names[0])));
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync(path.join("/output", id + ".out"), answer);
}

main();
