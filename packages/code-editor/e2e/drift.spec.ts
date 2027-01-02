import { expect, test, type Page } from "@playwright/test";
import {
  drawn,
  editor,
  FRAMEWORKS,
  isLinuxWebKit,
  open,
  pixels,
  textSize,
  type Clip,
} from "./open";

const SCALE = 4;
test.use({ deviceScaleFactor: SCALE });

/** Everything in black, and the caret away. */
const BLACK = `
  * { caret-color: transparent !important }
  ::highlight(kozmos-code-key), ::highlight(kozmos-code-string),
  ::highlight(kozmos-code-number), ::highlight(kozmos-code-literal),
  ::highlight(kozmos-code-invalid), [data-inks], [data-inks] span,
  .kozmos-code-editor-lines { color: #000 !important }`;
/** The field's own text in the place of the one drawn over it. */
const TYPED = `
  .kozmos-code-editor-sheet > .kozmos-code-editor-lines { visibility: hidden }
  .kozmos-code-editor-field {
    color: #000 !important; -webkit-text-fill-color: #000 !important }`;

/** Where the ink in a picture starts and ends, across and down. */
async function ink(page: Page, clip: Clip) {
  const { width, data } = await pixels(page, clip);
  const edges = [Infinity, -1, Infinity, -1];
  for (let at = 0; at < data.length; at += 4) {
    if (data[at] + data[at + 1] + data[at + 2] > 330) continue;
    const x = (at / 4) % width;
    const y = Math.floor(at / 4 / width);
    edges[0] = Math.min(edges[0], x);
    edges[1] = Math.max(edges[1], x);
    edges[2] = Math.min(edges[2], y);
    edges[3] = Math.max(edges[3], y);
  }
  return edges.map((edge) => edge / SCALE);
}

for (const framework of FRAMEWORKS)
  for (const size of ["100%", "110%", "200%"])
    for (const text of ["long", "wide"])
      test(`${framework}: a ${text} text at ${size} is drawn where it is typed`, async ({
        page,
        browserName,
      }) => {
        await textSize(page, size);
        await open(page, framework, { only: "plain", text });
        const { room, field } = editor(page, "plain");
        await page.addStyleTag({ content: BLACK });
        for (const end of [false, true]) {
          const clip = await room.evaluate((one, end) => {
            one.scrollTo(end ? 1e6 : 0, end ? 1e6 : 0);
            const box = one.getBoundingClientRect();
            const numbers = one.querySelector<HTMLElement>(
              ".kozmos-code-editor-numbers",
            )!.offsetWidth;
            return {
              x: box.x + numbers + 1,
              y: box.y,
              width: one.clientWidth - numbers - 1,
              height: one.clientHeight,
            };
          }, end);
          await drawn(page);
          const over = await ink(page, clip);
          const swap = await page.addStyleTag({ content: TYPED });
          await drawn(page);
          const under = await ink(page, clip);
          await swap.evaluate((one) => (one as HTMLElement).remove());
          expect(over[1], "there is text to see").toBeGreaterThan(10);
          // Its rounding: a pixel and a half at the end of 4,000 letters.
          const apart = isLinuxWebKit(browserName)
            ? Math.max(
                0.5,
                (await room.evaluate((one) => one.scrollWidth)) / 2e4,
              )
            : 0.5;
          over.forEach((edge, side) =>
            expect(
              Math.abs(edge - under[side]),
              `${end ? "the end" : "the start"}, ${["left", "right", "top", "bottom"][side]}`,
            ).toBeLessThanOrEqual(apart),
          );
        }
        // The field is as large as its text: it has nowhere to scroll by itself.
        expect(
          await field.evaluate((one) => [
            one.scrollWidth - one.clientWidth,
            one.scrollHeight - one.clientHeight,
          ]),
        ).toEqual([0, 0]);
      });
