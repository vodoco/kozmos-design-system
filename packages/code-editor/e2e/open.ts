import type { Locator, Page } from "@playwright/test";

export const FRAMEWORKS = ["react", "vue"] as const;
export type Framework = (typeof FRAMEWORKS)[number];

/** Opens the page of editors, drawn and coloured. */
export async function open(
  page: Page,
  framework: Framework,
  asked: Record<string, string> = {},
) {
  await page.goto(`/?${new URLSearchParams({ framework, ...asked })}`);
  await page.getByRole("textbox").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await drawn(page);
}

/** Two frames on: what was done is drawn. */
export const drawn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );

/** Text twice as large, from before the page is drawn. */
export const textSize = (page: Page, size: string) =>
  page.addInitScript((size) => {
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.fontSize = size;
    });
  }, size);

export function editor(page: Page, id: string) {
  const card = page.getByTestId(id);
  return {
    card,
    field: card.getByRole("textbox"),
    box: card.locator(".kozmos-code-editor-box"),
    room: card.locator(".kozmos-code-editor-room"),
    format: card.getByRole("button", { name: "Format" }),
    copy: card.getByRole("button", { name: /^Cop(y|ied)$/ }),
    /** What is said under the editor. */
    wrong: card.locator(".kozmos-code-editor-wrong"),
    /** The line in red, and its number. */
    marks: card.locator(".kozmos-code-editor-mark > div"),
  };
}

/**
 * WebKit as Linux has it, and no Safari: it rounds each coloured word's width,
 * undoes one step at a time, and selects nothing by key in a read only field.
 */
export const isLinuxWebKit = (browserName: string) =>
  browserName === "webkit" && process.platform === "linux";

/** What the editors told the app, by editor and by name. */
export const told = (page: Page, id: string, name: string) =>
  page.evaluate(
    ([id, name]) =>
      (window as unknown as { told: [string, string, unknown][] }).told
        .filter((one) => one[0] === id && one[1] === name)
        .map((one) => one[2]),
    [id, name] as const,
  );

export const putCaret = (field: Locator, at: number, to = at) =>
  field.evaluate(
    (one, [at, to]) => {
      one.focus();
      (one as HTMLTextAreaElement).setSelectionRange(at, to);
    },
    [at, to],
  );

/** To the text's start or its end, as this computer's keyboard has it. */
export const toEdge = (page: Page, edge: "start" | "end") =>
  page.keyboard.press(
    process.platform === "darwin"
      ? edge === "end"
        ? "Meta+ArrowDown"
        : "Meta+ArrowUp"
      : edge === "end"
        ? "Control+End"
        : "Control+Home",
  );

export interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A picture's pixels, read in the page: [red, green, blue, alpha, …] and its width. */
export async function pixels(page: Page, clip: Clip) {
  const png = (await page.screenshot({ clip })).toString("base64");
  const [width, data] = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let text = "";
    for (let at = 0; at < data.length; at += 8192)
      text += String.fromCharCode(...data.subarray(at, at + 8192));
    return [image.width, btoa(text)] as const;
  }, png);
  return { width, data: Buffer.from(data, "base64") };
}
