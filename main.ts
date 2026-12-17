const fs = require('node:fs');
const path = require('node:path');

// Byte lookup table:
// 0..9   -> ASCII digits '0'..'9'
// 10..35 -> ASCII letters 'A'..'Z' and 'a'..'z' (uppercase code = val + 55)
// -2     -> ASCII space U+0020 (ignored during normalization)
// -3     -> LF '\n'
// -4     -> CR '\r'
// -1     -> all other bytes (invalid)
const VAL = new Int8Array(256);
VAL.fill(-1);
VAL[32] = -2;
VAL[10] = -3;
VAL[13] = -4;
for (let c = 48; c <= 57; c++) VAL[c] = c - 48;
for (let c = 65; c <= 90; c++) VAL[c] = c - 55;
for (let c = 97; c <= 122; c++) VAL[c] = c - 87;

function validateBuffer(buf) {
  const len = buf.length;
  if (len === 0) {
    return Buffer.alloc(0);
  }

  let outCap = len > 4096 ? len : 4096;
  let outBuf = Buffer.allocUnsafe(outCap);
  let outPos = 0;
  let pos = 0;

  while (pos < len) {
    let i = pos;
    let count = 0;
    let v0 = 0;
    let v1 = 0;
    let c0 = 88; // 'X'
    let c1 = 88; // 'X'
    let d2 = 0;
    let d3 = 0;
    let valid = true;
    let eol = false;

    // Parse first 4 normalized characters: [A-Z]{2}[0-9]{2}
    while (i < len) {
      const v = VAL[buf[i]];
      if (v === -2) {
        i++;
        continue;
      }
      if (v === -3) {
        i++;
        eol = true;
        break;
      }
      if (v === -4 && i + 1 < len && buf[i + 1] === 10) {
        i += 2;
        eol = true;
        break;
      }

      if (count === 0) {
        if (v >= 10) {
          v0 = v;
          c0 = v + 55;
          count = 1;
          i++;
        } else {
          valid = false;
          break;
        }
      } else if (count === 1) {
        if (v >= 10) {
          v1 = v;
          c1 = v + 55;
          count = 2;
          i++;
        } else {
          c0 = 88;
          valid = false;
          break;
        }
      } else if (count === 2) {
        if (v >= 0 && v <= 9) {
          d2 = v;
          count = 3;
          i++;
        } else {
          valid = false;
          break;
        }
      } else {
        if (v >= 0 && v <= 9) {
          d3 = v;
          count = 4;
          i++;
          break;
        } else {
          valid = false;
          break;
        }
      }
    }

    let rem = 0;
    if (valid && !eol && count === 4) {
      // Hot loop: validate remaining [A-Z0-9]+ up to total length 34 with deferred mod 97
      while (i < len) {
        const v = VAL[buf[i]];
        if (v >= 0) {
          count++;
          if (count > 34) {
            valid = false;
            break;
          }
          rem = v >= 10 ? rem * 100 + v : rem * 10 + v;
          if (rem >= 10000000) {
            rem %= 97;
          }
          i++;
        } else if (v === -2) {
          i++;
        } else if (v === -3) {
          i++;
          eol = true;
          break;
        } else if (v === -4 && i + 1 < len && buf[i + 1] === 10) {
          i += 2;
          eol = true;
          break;
        } else {
          valid = false;
          break;
        }
      }
    }

    if (eol) {
      pos = i;
    } else {
      while (i < len && buf[i] !== 10) {
        i++;
      }
      pos = i < len ? i + 1 : len;
    }

    if (count < 2) {
      c0 = 88;
      c1 = 88;
    }

    let isValid = false;
    if (valid && count >= 15) {
      if (rem >= 97) {
        rem %= 97;
      }
      isValid = ((((rem * 100 + v0) * 100 + v1) * 100 + d2 * 10 + d3) % 97) === 1;
    }

    if (outPos + 11 > outCap) {
      outCap *= 2;
      const next = Buffer.allocUnsafe(outCap);
      outBuf.copy(next, 0, 0, outPos);
      outBuf = next;
    }

    outBuf[outPos] = c0;
    outBuf[outPos + 1] = c1;
    outBuf[outPos + 2] = 32; // ' '
    if (isValid) {
      outBuf[outPos + 3] = 86; // 'V'
      outBuf[outPos + 4] = 65; // 'A'
      outBuf[outPos + 5] = 76; // 'L'
      outBuf[outPos + 6] = 73; // 'I'
      outBuf[outPos + 7] = 68; // 'D'
      outBuf[outPos + 8] = 10; // '\n'
      outPos += 9;
    } else {
      outBuf[outPos + 3] = 73; // 'I'
      outBuf[outPos + 4] = 78; // 'N'
      outBuf[outPos + 5] = 86; // 'V'
      outBuf[outPos + 6] = 65; // 'A'
      outBuf[outPos + 7] = 76; // 'L'
      outBuf[outPos + 8] = 73; // 'I'
      outBuf[outPos + 9] = 68; // 'D'
      outBuf[outPos + 10] = 10; // '\n'
      outPos += 11;
    }
  }

  return outBuf.subarray(0, outPos);
}

function findGraderInput() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  try {
    const entries = fs.readdirSync(inputDir);
    const files = entries.filter((name) => name.endsWith('.in')).sort();
    if (files.length > 0) {
      return { inputDir, files };
    }
  } catch {
    // Fallback to local stdin/stdout mode
  }
  return null;
}

function main() {
  const grader = findGraderInput();
  if (grader) {
    const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
    fs.mkdirSync(outputDir, { recursive: true });
    for (const file of grader.files) {
      const inPath = path.join(grader.inputDir, file);
      const outName = file.slice(0, -3) + '.out';
      const outPath = path.join(outputDir, outName);
      const inputBuf = fs.readFileSync(inPath);
      const result = validateBuffer(inputBuf);
      fs.writeFileSync(outPath, result);
    }
    return;
  }

  const inputBuf = fs.readFileSync(0);
  const result = validateBuffer(inputBuf);
  if (result.length > 0) {
    process.stdout.write(result);
  }
}

main();
