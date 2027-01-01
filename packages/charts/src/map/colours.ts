import type { MapChartColours } from ".";

const RAMP = [100, 300, 400, 600, 800].map(
  (step) => `--primitives-colors-theme-${step}`,
);

const hex = (bytes: ArrayLike<number>) =>
  `#${[0, 1, 2].map((at) => bytes[at].toString(16).padStart(2, "0")).join("")}`;

/**
 * Kozmos's colours for a chart on a map, as they are inside an element of the
 * page: its theme, light or dark, and the client's own. A map keeps the
 * colours it is given, so read them again, and draw the chart again, when the
 * theme changes.
 */
export function pageColours(inside: Element): MapChartColours {
  const probe = inside.ownerDocument.createElement("span");
  probe.style.display = "none";
  inside.append(probe);
  const pen = inside.ownerDocument.createElement("canvas").getContext("2d", {
    willReadFrequently: true,
  });
  const read = (token: string) => {
    probe.style.color = `var(${token})`;
    const colour = getComputedStyle(probe).color;
    const plain = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(colour);
    if (plain) return hex(plain.slice(1).map(Number));
    // A client's colour may be mixed, or in a space of its own.
    if (!pen) throw new Error(`Cannot read ${token}: ${colour}`);
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1, 1);
    return hex(pen.getImageData(0, 0, 1, 1).data);
  };
  try {
    return {
      ramp: RAMP.map(read),
      mark: read("--primitives-colors-theme-600"),
      surface: read("--primitives-colors-background-0"),
      empty: read("--primitives-colors-background-100"),
    };
  } finally {
    probe.remove();
  }
}
