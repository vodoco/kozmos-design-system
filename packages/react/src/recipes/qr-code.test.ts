import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import fixtures from "./qr-code.fixtures.json";
import {
  encodeQR,
  qrPath,
  type QRErrorCorrection,
  type QRMatrix,
} from "./qr-code";

interface Code {
  text: string;
  times?: number;
  level: string;
  size: number;
  sha256: string;
  rows?: string[];
}
const codes = fixtures.codes as Code[];

function rowsOf({ size, modules }: QRMatrix): string[] {
  return Array.from({ length: size }, (_, y) =>
    modules.slice(y * size, (y + 1) * size).join(""),
  );
}

describe("encodeQR", () => {
  it("draws what Core Image draws, square for square", () => {
    const wrong = codes.filter((code) => {
      const matrix = encodeQR(
        code.text.repeat(code.times ?? 1),
        code.level as QRErrorCorrection,
      );
      const sha256 = createHash("sha256")
        .update(rowsOf(matrix).join("\n"))
        .digest("hex");
      return matrix.size !== code.size || sha256 !== code.sha256;
    });
    expect(
      wrong.map(({ text, level, size }) => ({ text, level, size })),
    ).toEqual([]);
    // Every version, 21 to 177 squares wide, at every level.
    expect(
      new Set(codes.map((code) => `${code.level} ${code.size}`)).size,
    ).toBe(160);
  });

  it("shows where a square is wrong", () => {
    const [{ text, level, rows }] = codes;
    expect(rowsOf(encodeQR(text, level as QRErrorCorrection))).toEqual(rows);
  });

  it("corrects about 15 % unless told", () => {
    expect(encodeQR("a")).toEqual(encodeQR("a", "medium"));
  });

  it("says so when no code can hold the text", () => {
    expect(encodeQR("x".repeat(2331)).size).toBe(177);
    expect(() => encodeQR("x".repeat(2332))).toThrow(
      'A QR code can\'t hold this text: 2332 characters at "medium" error correction.',
    );
  });

  it("has a code for no text", () => {
    expect(encodeQR("").size).toBe(21);
  });
});

describe("qrPath", () => {
  it("draws a run of dark squares as one, past the quiet room", () => {
    const matrix = {
      size: 3,
      modules: Uint8Array.from([1, 1, 0, 0, 0, 0, 1, 0, 1]),
    };
    expect(qrPath(matrix)).toBe("M4 4h2v1h-2zM4 6h1v1h-1zM6 6h1v1h-1z");
    expect(qrPath(matrix, 0)).toBe("M0 0h2v1h-2zM0 2h1v1h-1zM2 2h1v1h-1z");
  });
});
