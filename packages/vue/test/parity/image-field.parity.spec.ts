// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { h, nextTick, shallowRef } from "vue";
import * as ReactStories from "../../../react/src/dashboard/ImageField/ImageField.stories";
import {
  KozmosImageField,
  type KozmosImageFieldImage,
} from "../../src/dashboard/index";
import * as VueStories from "../../src/dashboard/ImageField/ImageField.stories";
import {
  all,
  describedBy,
  inBoth,
  input,
  keyboard,
  nameOf,
  one,
  storyIn,
  storyNames,
  withText,
  type Page,
  type Pair,
  type Stories,
} from "./dashboard";
import { typeInto } from "./mounted-both";
import {
  mountReact,
  mountVue,
  press,
  serverBoth,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * ImageField's stories drawn in both, on the server and mounted, and React's
 * own tests (ImageField.test.tsx), run on both: an image picked, dropped or
 * added by its address, what is refused and in whose words, the crop, the
 * preview, Remove and where the focus goes, and each object URL the field
 * made given back once its image has gone.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.ImageField,
  vue: KozmosImageField,
  // The key of an image the field adds: its own id, and the image's number.
  read: (html) =>
    html.replace(/(data-image-id=")[^"]*(-image-\d+")/g, "$1made$2"),
};
type Image = KozmosImageFieldImage;

const jpeg = (name = "lobby.jpg", size = 10) =>
  new File(["x".repeat(size)], name, { type: "image/jpeg" });
const MB = 1024 * 1024;
const WIDE = 16 / 9;
const IMAGES = { label: "Images", max: 7 };
const STORED: Image[] = [
  { id: "a", src: "https://cdn.example/a.jpg", alt: "Main entrance" },
  { id: "b", src: "https://cdn.example/b.jpg", alt: "" },
];

const created: string[] = [];
const revoked: string[] = [];

const picker = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!;
const thumb = () =>
  document.querySelector<HTMLImageElement>(".kozmos-image-field-thumb-image")!;
const upload = (name = "Upload an image") => one("button", name);
/** Files picked, as the browser's picker hands them over. */
const pick = (...files: File[]) => {
  Object.defineProperty(picker(), "files", {
    configurable: true,
    value: files,
  });
  picker().dispatchEvent(new Event("change", { bubbles: true }));
};
const drop = (...files: File[]) => {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files } });
  upload().dispatchEvent(event);
};
const click = (name: string | RegExp, within?: ParentNode) =>
  press(one("button", name, within));
const dialog = () => one("dialog");
const said = () => one("status", undefined, dialog()).textContent;

/** The open cropper, its image loaded: 1600 × 1200. */
async function loaded(page: Page, name = "Image frame") {
  const cropper = one("application", name, dialog());
  await page.step(() =>
    cropper.querySelector("img")!.dispatchEvent(new Event("load")),
  );
  return cropper;
}

describe("KozmosImageField draws what React's ImageField draws", () => {
  useOverlayPage();
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => {
      created.push(`blob:image-${created.length + 1}`);
      return created.at(-1)!;
    });
    URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
    for (const [name, size] of [
      ["naturalWidth", 1600],
      ["naturalHeight", 1200],
    ] as const)
      Object.defineProperty(HTMLImageElement.prototype, name, {
        configurable: true,
        get: () => size,
      });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    for (const name of ["naturalWidth", "naturalHeight"])
      delete (HTMLImageElement.prototype as unknown as Record<string, unknown>)[
        name
      ];
  });
  /** A run on each, its object URLs counted from the first. */
  const inEach = (test: (page: Page) => Promise<void>) =>
    inBoth(PAIR, (page) => {
      created.length = 0;
      revoked.length = 0;
      return test(page);
    });

  for (const name of storyNames(ReactStories as unknown as Stories))
    it(`${name}: with React's args, on the server and mounted`, async () => {
      const story = storyIn(
        PAIR,
        ReactStories as unknown as Stories,
        VueStories as unknown as Stories,
        name,
      );
      const { onChange, ...args } = story.args.react;
      expect(onChange).toBeTypeOf("function");
      // Each word that is made is made alike.
      const plain = (value: unknown) =>
        JSON.stringify(value, (_key, part) =>
          typeof part === "function" ? part(2, 7) : part,
        );
      expect(plain(story.args.vue)).toBe(plain(args));
      const server = await serverBoth(story.react(), story.vue);
      expect(server.react).toContain("kozmos-image-field-header");
      expect(server.vue).toBe(server.react);
      const drawn = await mountReact(story.react);
      expect(await mountVue(story.vue)).toBe(drawn);
    });

  it("is a named group with a live count of max", () =>
    inEach(async (page) => {
      await page.mount(IMAGES);
      const group = one("group", "Images");
      const count = withText("0 of 7 images")[0];
      expect(count.getAttribute("aria-live")).toBe("polite");
      expect(describedBy(group)).toBe("0 of 7 images");
      await page.step(() => pick(jpeg()));
      expect(withText("1 of 7 images")).toEqual([count]);
    }));

  it("limits the picker to the allowed types and hands the product the file", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, onChange });
      expect(picker().accept).toBe("image/jpeg,image/png");
      expect(picker().multiple).toBe(true);
      const file = jpeg();
      await page.step(() => pick(file));
      expect(onChange.mock.calls).toEqual([
        [[{ id: expect.any(String), src: "blob:image-1", alt: "", file }]],
      ]);
      // No alt text yet, so the thumbnail is not an image to a reader.
      expect(thumb().getAttribute("src")).toBe("blob:image-1");
      expect(thumb().getAttribute("alt")).toBe("");
      // No ratio, so no cropper opens.
      expect(all("dialog")).toEqual([]);
    }));

  it("takes a drop as a pick, several at once, each an image of its own", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, aspectRatio: WIDE, onChange });
      await page.step(() => drop(jpeg("1.jpg"), jpeg("2.jpg")));
      expect(onChange).toHaveBeenCalledTimes(1);
      const [images] = onChange.mock.calls[0] as [Image[]];
      expect(images.map((image) => [image.src, image.file!.name])).toEqual([
        ["blob:image-1", "1.jpg"],
        ["blob:image-2", "2.jpg"],
      ]);
      expect(new Set(images.map((image) => image.id)).size).toBe(2);
      // Two were added: neither is framed for the person.
      expect(all("dialog")).toEqual([]);
      // A drop of nothing (text, a link) is no change.
      await page.step(() => drop());
      expect(onChange).toHaveBeenCalledTimes(1);
    }));

  it("checks the type again after a pick or a drop, with an error", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, onChange });
      const plan = new File(["%PDF"], "plan.pdf", { type: "application/pdf" });
      for (const take of [pick, drop]) {
        await page.step(() => take(plan));
        expect(onChange).not.toHaveBeenCalled();
        expect(withText("plan.pdf is not one of JPG, PNG.")).toHaveLength(1);
        expect(upload().getAttribute("aria-invalid")).toBe("true");
        // And the error goes with the next one taken.
        await page.step(() => take(jpeg()));
        expect(withText(/is not one of/)).toEqual([]);
        expect(upload().getAttribute("aria-invalid")).not.toBe("true");
        onChange.mockClear();
      }
    }));

  it("refuses a file over maxSize, saying the limit", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, maxSize: 2 * MB, onChange });
      await page.step(() => pick(jpeg("huge.jpg", 2 * MB + 1)));
      expect(onChange).not.toHaveBeenCalled();
      expect(withText("huge.jpg is larger than 2 MB.")).toHaveLength(1);
      await page.step(() => pick(jpeg("just.jpg", 2 * MB)));
      expect(onChange).toHaveBeenCalledTimes(1);
    }));

  it("refuses more files than it has room for, in the product's words", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      const held = { label: "Images", defaultValue: STORED, onChange };
      await page.mount({ ...held, max: 4 });
      // Two left: the picker takes several, and three are too many.
      expect(picker().multiple).toBe(true);
      const three = [jpeg("1.jpg"), jpeg("2.jpg"), jpeg("3.jpg")];
      await page.step(() => drop(...three));
      expect(onChange).not.toHaveBeenCalled();
      expect(withText("Add 2 more images at most.")).toHaveLength(1);
      // One left: the picker takes one file, and the field's own check still
      // runs, never FileUpload's English "Select up to 1 file.".
      const labels = { tooMany: (left: number) => `Room for ${left}` };
      await page.set({ ...held, max: 3, labels });
      expect(picker().multiple).toBe(false);
      await page.step(() => drop(...three.slice(1)));
      expect(onChange).not.toHaveBeenCalled();
      expect(withText("Room for 1")).toHaveLength(1);
      expect(withText(/Select up to/)).toEqual([]);
      await page.step(() => drop(three[0]));
      expect(onChange).toHaveBeenCalledTimes(1);
    }));

  it("says the types, the size limit and the ratio under the drop zone", () =>
    inEach(async (page) => {
      await page.mount({ ...IMAGES, maxSize: 2 * MB, aspectRatio: WIDE });
      expect(withText("JPG, PNG · Max 2 MB · 16:9")).toHaveLength(1);
      await page.set({ ...IMAGES, accept: "image/*,.webp" });
      expect(withText("image, WEBP")).toHaveLength(1);
      await page.set({ ...IMAGES, labels: { hint: "A photo" } });
      expect(withText("A photo")).toHaveLength(1);
    }));

  it(
    "adds an image by URL, by button or Enter, and checks the address",
    () =>
      inEach(async (page) => {
        const onChange = vi.fn();
        await page.mount({ ...IMAGES, onChange });
        const field = input("Image URL");
        const wrong =
          "Enter a web address that starts with https:// or http://.";
        await page.step(() => typeInto(field, "not a url"));
        await page.step(() => click("Add"));
        expect(onChange).not.toHaveBeenCalled();
        expect(describedBy(field)).toBe(wrong);
        // The error goes as soon as the address is written again.
        await page.step(() => typeInto(field, "javascript:alert(1)"));
        expect(describedBy(field)).toBe("");
        field.focus();
        let enter!: KeyboardEvent;
        await page.step(() => void (enter = keyboard("Enter")));
        // Enter never sends the form the field is in.
        expect(enter.defaultPrevented).toBe(true);
        expect(onChange).not.toHaveBeenCalled();
        expect(describedBy(field)).toBe(wrong);
        await page.step(() =>
          typeInto(field, " https://cdn.example/hall.png "),
        );
        await page.step(() => keyboard("Enter"));
        expect(onChange.mock.calls).toEqual([
          [
            [
              {
                id: expect.any(String),
                src: "https://cdn.example/hall.png",
                alt: "",
              },
            ],
          ],
        ]);
        expect(field.value).toBe("");
        expect(describedBy(field)).toBe("");
      }),
    STEPS_TIMEOUT,
  );

  it("stops taking images at max", () =>
    inEach(async (page) => {
      await page.mount({ label: "Logo", max: 2, defaultValue: STORED });
      expect(withText("2 of 2 images")).toHaveLength(1);
      expect((upload() as HTMLButtonElement).disabled).toBe(true);
      expect(input("Image URL").disabled).toBe(true);
      expect((one("button", "Add") as HTMLButtonElement).disabled).toBe(true);
      // Room again once one goes: the picked image replaces the removed.
      await page.step(() => click("Remove image 2"));
      expect((upload() as HTMLButtonElement).disabled).toBe(false);
      await page.step(() => pick(jpeg()));
      expect(withText("2 of 2 images")).toHaveLength(1);
      expect((upload() as HTMLButtonElement).disabled).toBe(true);
    }));

  it("removes an image by a named button, focus moving to the next", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, defaultValue: STORED, onChange });
      await page.step(() => click("Remove image 1"));
      expect(onChange).toHaveBeenLastCalledWith([STORED[1]]);
      // What was image 2 is image 1 now, and its Remove has the focus.
      expect(document.activeElement).toBe(one("button", "Remove image 1"));
      await page.step(() => keyboard("Enter"));
      expect(onChange).toHaveBeenLastCalledWith([]);
      expect(document.activeElement).toBe(input("Image URL"));
    }));

  it("moves the focus on from the middle, and to the one before when the last is removed", () =>
    inEach(async (page) => {
      const third = { id: "c", src: "https://cdn.example/c.jpg", alt: "Café" };
      await page.mount({ ...IMAGES, defaultValue: [...STORED, third] });
      await page.step(() => click("Remove image 2"));
      // The third image, the second now.
      expect(input("Alt text, image 2").value).toBe("Café");
      expect(document.activeElement).toBe(one("button", "Remove image 2"));
      await page.step(() => keyboard("Enter"));
      expect(document.activeElement).toBe(one("button", "Remove image 1"));
    }));

  it("moves the focus only once the image has left: not after a removal the product refused, nor over a field the visitor went on to (GAP-591)", () =>
    inEach(async (page) => {
      let asked: Image[] = [];
      // The product decides later, or never.
      const props = (value: Image[], max = 7) => ({
        label: "Images",
        max,
        value,
        onChange: (next: Image[]) => void (asked = next),
      });
      const remove = (n: number) => one("button", `Remove image ${n}`);
      await page.mount(props(STORED));
      // Refused: the image stays, so the focus stays on what was pressed, and
      // on whatever the visitor presses next, however often the page redraws.
      await page.step(() => press(remove(1)));
      expect(asked).toEqual([STORED[1]]);
      await page.set(props(STORED, 6));
      expect(document.activeElement).toBe(remove(1));
      await page.step(() => press(one("button", "Preview image 2")));
      await page.step(() => keyboard("Escape"));
      await page.set(props(STORED, 5));
      expect(document.activeElement).toBe(one("button", "Preview image 2"));
      // Taken a moment later, with the visitor on another field by then: it
      // keeps the focus.
      await page.step(() => press(remove(1)));
      await page.step(() => input("Image URL").focus());
      await page.set(props(asked));
      expect(all("listitem")).toHaveLength(1);
      expect(document.activeElement).toBe(input("Image URL"));
      // Taken a moment later, the focus still on the Remove that goes: it
      // moves on, here to the URL field, the last image gone.
      await page.step(() => press(remove(1)));
      expect(document.activeElement).toBe(remove(1));
      await page.set(props(asked));
      expect(all("listitem")).toEqual([]);
      expect(document.activeElement).toBe(input("Image URL"));
    }));

  it("takes a refusal away with the image that is removed for room", () =>
    inEach(async (page) => {
      await page.mount({ ...IMAGES, max: 3, defaultValue: STORED });
      await page.step(() => drop(jpeg("1.jpg"), jpeg("2.jpg")));
      expect(withText("Add one more image at most.")).toHaveLength(1);
      await page.step(() => click("Remove image 1"));
      expect(withText("Add one more image at most.")).toEqual([]);
    }));

  it("revokes the object URL it made when that image is removed", () =>
    inEach(async (page) => {
      await page.mount({ ...IMAGES, defaultValue: STORED });
      await page.step(() => pick(jpeg()));
      expect(created).toEqual(["blob:image-1"]);
      expect(revoked).toEqual([]);
      // Not the product's own address: it made none of it.
      await page.step(() => click("Remove image 1"));
      expect(revoked).toEqual([]);
      await page.step(() => click("Remove image 2"));
      expect(revoked).toEqual(["blob:image-1"]);
    }));

  it("keeps a picked image's object URL while the product keeps the image, and gives it back once when it goes (GAP-577)", () =>
    inEach(async (page) => {
      let next: Image[] = [];
      const props = (value: Image[]) => ({
        label: "Images",
        max: 3,
        value,
        onChange: (images: Image[]) => void (next = images),
      });
      await page.mount(props([]));
      await page.step(() => pick(jpeg()));
      await page.set(props(next));
      await page.step(() => click("Remove image 1"));
      // Refused: the image is still drawn, from a URL that still works.
      expect(next).toEqual([]);
      expect(thumb().getAttribute("src")).toBe("blob:image-1");
      expect(revoked).toEqual([]);
      // Taken: drawn no more, and given back, once.
      await page.step(() => click("Remove image 1"));
      await page.set(props(next));
      expect(all("listitem")).toEqual([]);
      expect(revoked).toEqual(["blob:image-1"]);
      page.unmount();
      expect(revoked).toEqual(["blob:image-1"]);
    }));

  it("revokes the object URLs it made when it unmounts", () =>
    inEach(async (page) => {
      await page.mount(IMAGES);
      await page.step(() => pick(jpeg("1.jpg"), jpeg("2.jpg")));
      expect(created).toEqual(["blob:image-1", "blob:image-2"]);
      expect(revoked).toEqual([]);
      page.unmount();
      expect(revoked.sort()).toEqual(["blob:image-1", "blob:image-2"]);
    }));

  it("revokes an object URL once the product swaps in its uploaded URL, not before it draws the image", () =>
    inEach(async (page) => {
      let next: Image[] = [];
      const props = (value: Image[]) => ({
        label: "Images",
        max: 3,
        value,
        onChange: (images: Image[]) => void (next = images),
      });
      await page.mount(props([]));
      await page.step(() => pick(jpeg()));
      // The product has not committed it: nothing is drawn, or revoked.
      expect(all("listitem")).toEqual([]);
      await page.set({ ...props([]), max: 2 });
      expect(revoked).toEqual([]);
      await page.set(props(next));
      expect(thumb().getAttribute("src")).toBe("blob:image-1");
      expect(revoked).toEqual([]);
      const uploaded = "https://cdn.example/up.jpg";
      await page.set(props([{ id: next[0].id, src: uploaded, alt: "" }]));
      expect(thumb().getAttribute("src")).toBe(uploaded);
      expect(revoked).toEqual(["blob:image-1"]);
    }));

  it("takes the same file again after it was removed", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, onChange });
      const lobby = jpeg();
      await page.step(() => pick(lobby));
      // The input keeps no pick, so the same file again is a change.
      expect(picker().value).toBe("");
      await page.step(() => click("Remove image 1"));
      await page.step(() => pick(lobby));
      expect(onChange).toHaveBeenCalledTimes(3);
      expect(onChange).toHaveBeenLastCalledWith([
        expect.objectContaining({ file: lobby }),
      ]);
    }));

  it("edits each image's alt text", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, defaultValue: STORED, onChange });
      await page.step(() => typeInto(input("Alt text, image 2"), "Café"));
      expect(onChange.mock.calls).toEqual([
        [[STORED[0], { ...STORED[1], alt: "Café" }]],
      ]);
      expect(document.querySelectorAll("li img")[1].getAttribute("alt")).toBe(
        "Café",
      );
    }));

  it("previews an image in a dialog with its alt text; Escape closes and focus returns", () =>
    inEach(async (page) => {
      await page.mount({ ...IMAGES, defaultValue: STORED });
      await page.step(() => click("Preview image 1"));
      expect(nameOf(dialog())).toBe("Image 1");
      expect(describedBy(dialog())).toBe("Main entrance");
      const image = dialog().querySelector("img")!;
      expect(image.getAttribute("src")).toBe(STORED[0].src);
      expect(image.getAttribute("alt")).toBe("Main entrance");
      // Dialog's own full size (decision 202), with no class of its own.
      expect(dialog().dataset.size).toBe("full");
      await page.step(() => keyboard("Escape"));
      expect(all("dialog")).toEqual([]);
      expect(document.activeElement).toBe(one("button", "Preview image 1"));
      // One without alt text says so.
      await page.step(() => click("Preview image 2"));
      expect(describedBy(dialog())).toBe("No alt text yet.");
      await page.step(() => click("Close", dialog()));
      expect(document.activeElement).toBe(one("button", "Preview image 2"));
    }));

  it("has no cropper without an aspect ratio", () =>
    inEach(async (page) => {
      await page.mount({ ...IMAGES, defaultValue: STORED });
      expect(all("button", /^Frame image/)).toEqual([]);
      await page.set({ ...IMAGES, defaultValue: STORED, aspectRatio: 1 });
      expect(all("button", /^Frame image/)).toHaveLength(2);
    }));

  it(
    "opens the cropper when one image is added, and frames it by keyboard",
    () =>
      inEach(async (page) => {
        const onChange = vi.fn();
        await page.mount({ ...IMAGES, aspectRatio: WIDE, onChange });
        // From its button, which has the focus as the picker closes.
        await page.step(() => upload().focus());
        await page.step(() => pick(jpeg()));
        const apply = () => one<HTMLButtonElement>("button", "Apply", dialog());
        // No frame to take until the image has loaded.
        expect(apply().disabled).toBe(true);
        const cropper = await loaded(page);
        expect(apply().disabled).toBe(false);
        expect(nameOf(dialog())).toBe("Frame the image");
        expect(cropper.tabIndex).toBe(0);
        expect(describedBy(cropper)).toBe(
          "Drag the image, or use the arrow keys to move the frame and plus and minus to zoom.",
        );
        expect(said()).toBe("");
        // 1600 × 1200 at 16:9: the whole width and 3/4 of the height,
        // starting in the middle, 1/8 down.
        cropper.focus();
        await page.step(() => keyboard("ArrowDown"));
        expect(said()).toBe(
          "Frame 0% from the left, 20% from the top, zoom 100%.",
        );
        // At the left edge already: it stays there.
        await page.step(() => keyboard("ArrowLeft"));
        expect(said()).toContain("Frame 0% from the left");
        await page.step(() => keyboard("+"));
        expect(said()).toContain("zoom 125%");
        for (const key of ["ArrowRight", "-", "+"])
          await page.step(() => keyboard(key));
        // Nothing is handed over before Apply: the image alone was.
        expect(onChange).toHaveBeenCalledTimes(1);
        await page.step(() => click("Apply", dialog()));
        expect(onChange).toHaveBeenCalledTimes(2);
        const crop = (onChange.mock.calls[1][0] as Image[])[0].crop!;
        expect(crop.width).toBeCloseTo(0.8);
        expect(crop.height).toBeCloseTo(0.6);
        expect(crop.x).toBeCloseTo(0.1);
        expect(crop.y).toBeCloseTo(0.275);
        expect(all("dialog")).toEqual([]);
        // The focus lands on the new image's Frame button.
        expect(document.activeElement).toBe(one("button", "Frame image 1"));
      }),
    STEPS_TIMEOUT,
  );

  it("applies the frame it drew when nothing is moved, and hands it over once", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({
        ...IMAGES,
        aspectRatio: WIDE,
        defaultValue: STORED,
        onChange,
      });
      await page.step(() => click("Frame image 2"));
      await loaded(page);
      await page.step(() => click("Apply", dialog()));
      expect(onChange.mock.calls).toEqual([
        [
          [
            STORED[0],
            { ...STORED[1], crop: { x: 0, y: 0.125, width: 1, height: 0.75 } },
          ],
        ],
      ]);
      expect(document.activeElement).toBe(one("button", "Frame image 2"));
    }));

  it("reframes to a new ratio while the cropper is open, and applies that frame (decision 287)", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      const props = { ...IMAGES, defaultValue: STORED, onChange };
      await page.mount({ ...props, aspectRatio: WIDE });
      await page.step(() => click("Frame image 1"));
      await loaded(page);
      await page.set({ ...props, aspectRatio: 1 });
      await page.step(() => click("Apply", dialog()));
      expect(onChange).toHaveBeenCalledTimes(1);
      const crop = (onChange.mock.calls[0][0] as Image[])[0].crop!;
      // A square of the image's 1600 × 1200, whatever its middle.
      expect((crop.width * 1600) / (crop.height * 1200)).toBeCloseTo(1);
    }));

  it("frames with Core's ImageCropper, in the field's words", () =>
    inEach(async (page) => {
      await page.mount({
        ...IMAGES,
        aspectRatio: 1,
        labels: {
          cropRegion: "Logo frame",
          cropHelp: "Drag the logo.",
          zoom: "Logo zoom",
          zoomIn: "Bigger",
          zoomOut: "Smaller",
          cropStatus: ({ zoom }: { zoom: number }) => `At ${zoom}.`,
        },
      });
      await page.step(() => pick(jpeg()));
      const frame = await loaded(page, "Logo frame");
      // GAP-273's part, not a copy of it.
      const part = dialog().querySelector('[data-slot="image-cropper"]')!;
      expect(part.contains(frame)).toBe(true);
      expect(describedBy(frame)).toBe("Drag the logo.");
      expect(all("slider", "Logo zoom", dialog())).toHaveLength(1);
      expect(all("button", "Smaller", dialog())).toHaveLength(1);
      await page.step(() => click("Bigger", dialog()));
      expect(said()).toBe("At 125.");
    }));

  it(
    "zooms with buttons, between 1 and 4, the focus staying in the dialog",
    () =>
      inEach(async (page) => {
        await page.mount({
          ...IMAGES,
          aspectRatio: WIDE,
          defaultValue: STORED,
        });
        await page.step(() => click("Frame image 1"));
        await loaded(page);
        const zoomOut = one("button", "Zoom out", dialog());
        const zoomIn = one("button", "Zoom in", dialog());
        expect(zoomOut.getAttribute("aria-disabled")).toBe("true");
        await page.step(async () => {
          for (let i = 0; i < 7; i += 1) {
            await press(zoomIn);
            await nextTick();
          }
        });
        // At the limit it is unavailable, not disabled: the focus stays.
        expect(zoomIn.getAttribute("aria-disabled")).toBe("true");
        expect((zoomIn as HTMLButtonElement).disabled).toBe(false);
        expect(document.activeElement).toBe(zoomIn);
        expect(said()).toContain("zoom 400%");
        await page.step(() => keyboard("Enter"));
        expect(said()).toContain("zoom 400%");
      }),
    STEPS_TIMEOUT,
  );

  it("moves the frame when the image is dragged", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({
        ...IMAGES,
        aspectRatio: WIDE,
        defaultValue: STORED,
        onChange,
      });
      await page.step(() => click("Frame image 1"));
      const cropper = await loaded(page);
      vi.spyOn(cropper, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 320, 180),
      );
      const at = (type: string, clientY: number) =>
        cropper.dispatchEvent(
          new PointerEvent(type, {
            pointerId: 1,
            button: 0,
            clientX: 100,
            clientY,
            bubbles: true,
          }),
        );
      // Up by a tenth of the box shows more of the image's bottom: the frame
      // moves down by a tenth of its own height, 0.075.
      await page.step(() => at("pointerdown", 100));
      await page.step(() => at("pointermove", 82));
      await page.step(() => at("pointerup", 82));
      expect(said()).toContain("Frame 0% from the left, 20% from the top");
      await page.step(() => click("Apply", dialog()));
      const [images] = onChange.mock.calls.at(-1) as [Image[]];
      expect(images[0].crop!.y).toBeCloseTo(0.2);
    }));

  it("opens on the frame an image already has, and Cancel or Escape keeps it", () =>
    inEach(async (page) => {
      const onChange = vi.fn();
      const crop = { x: 0.1, y: 0.2, width: 0.5, height: 0.375 };
      await page.mount({
        ...IMAGES,
        aspectRatio: WIDE,
        defaultValue: [{ ...STORED[0], crop }],
        onChange,
      });
      for (const leave of [
        () => click("Cancel", dialog()),
        () => keyboard("Escape"),
      ]) {
        await page.step(() => click("Frame image 1"));
        const cropper = await loaded(page);
        cropper.focus();
        await page.step(() => keyboard("ArrowUp"));
        // 0.2 less a tenth of 0.375: from the image's own frame each time.
        expect(said()).toBe(
          "Frame 10% from the left, 16% from the top, zoom 200%.",
        );
        await page.step(leave);
        expect(all("dialog")).toEqual([]);
        expect(onChange).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(one("button", "Frame image 1"));
      }
    }));

  it("draws a framed thumbnail at the ratio", () =>
    inEach(async (page) => {
      const crop = { x: 0.25, y: 0.5, width: 0.5, height: 0.25 };
      const props = { ...IMAGES, defaultValue: [{ ...STORED[0], crop }] };
      await page.mount({ ...props, aspectRatio: WIDE });
      const { width, height, left, top } = thumb().style;
      expect({ width, height, left, top }).toEqual({
        width: "200%",
        height: "400%",
        left: "-50%",
        top: "-200%",
      });
      expect(parseFloat(thumb().parentElement!.style.aspectRatio)).toBe(WIDE);
      // Drawn whole without a ratio, whatever its frame was.
      await page.mount(props);
      expect(thumb().hasAttribute("data-framed")).toBe(false);
      expect(thumb().style.width).toBe("");
    }));

  it("moves the frame left on ArrowLeft right to left too: an image does not mirror", () =>
    inEach(async (page) => {
      await page.mount({
        ...IMAGES,
        dir: "rtl",
        aspectRatio: 1,
        defaultValue: STORED,
      });
      await page.step(() => click("Frame image 1"));
      const cropper = await loaded(page);
      cropper.focus();
      // A square of 1200 in 1600: 0.75 wide, starting 0.125 in.
      await page.step(() => keyboard("ArrowLeft"));
      expect(said()).toContain("Frame 5% from the left");
    }));

  it("keeps a web address left to right, and lets alt text take its own direction", () =>
    inEach(async (page) => {
      await page.mount({ ...IMAGES, dir: "rtl", defaultValue: STORED });
      expect(one("group", "Images").dir).toBe("rtl");
      expect(input("Image URL").dir).toBe("ltr");
      expect(input("Image URL").inputMode).toBe("url");
      expect(input("Alt text, image 1").dir).toBe("auto");
    }));

  it("takes the product's words", () =>
    inEach(async (page) => {
      await page.mount({
        label: "Görseller",
        max: 7,
        defaultValue: STORED,
        labels: {
          count: (n: number, max: number) => `${n}/${max} görsel`,
          remove: (n: number) => `Görsel ${n} kaldır`,
          upload: "Görsel yükle",
        },
      });
      expect(withText("2/7 görsel")).toHaveLength(1);
      expect(all("button", "Görsel yükle")).toHaveLength(1);
      // A word left out is the English one.
      expect(all("button", "Preview image 1")).toHaveLength(1);
      await page.step(() => click("Görsel 1 kaldır"));
      expect(withText("1/7 görsel")).toHaveLength(1);
    }));

  it("disabled, takes nothing and removes nothing, but still previews", () =>
    inEach(async (page) => {
      await page.mount({
        ...IMAGES,
        aspectRatio: 1,
        defaultValue: STORED,
        disabled: true,
      });
      expect(one("group", "Images").getAttribute("aria-disabled")).toBe("true");
      for (const name of [
        "Upload an image",
        "Add",
        "Frame image 1",
        "Remove image 1",
      ])
        expect((one("button", name) as HTMLButtonElement).disabled).toBe(true);
      expect(input("Image URL").disabled).toBe(true);
      expect(input("Alt text, image 1").disabled).toBe(true);
      await page.step(() => click("Preview image 1"));
      expect(nameOf(dialog())).toBe("Image 1");
    }));

  it("is controlled when given a value", async () => {
    await inEach(async (page) => {
      const onChange = vi.fn();
      await page.mount({ ...IMAGES, value: STORED, onChange });
      await page.step(() => click("Remove image 1"));
      expect(onChange.mock.calls).toEqual([[[STORED[1]]]]);
      // The product has not changed its value: both are still drawn.
      expect(all("listitem")).toHaveLength(2);
    });
    // As an app writes it, `v-model`.
    const images = shallowRef(STORED);
    await mountVue(() =>
      h(KozmosImageField, {
        ...IMAGES,
        modelValue: images.value,
        "onUpdate:modelValue": (next) => void (images.value = next),
      }),
    );
    await click("Remove image 1");
    await nextTick();
    expect(images.value).toEqual([STORED[1]]);
    expect(all("listitem")).toHaveLength(1);
  });

  it("takes React's children and draws none of them", () =>
    inEach(async (page) => {
      await page.mount(IMAGES, { react: () => "Extra", vue: () => "Extra" });
      expect(document.body.textContent).not.toContain("Extra");
    }));
});
