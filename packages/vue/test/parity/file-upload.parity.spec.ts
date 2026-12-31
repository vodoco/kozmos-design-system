// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, ref, type App } from "vue";
import {
  KozmosAnalyticsProvider,
  KozmosFileUpload,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import { choose } from "../react-bridge-harness";
import { normalizeHtml } from "./normalize-html";
import { STEPS_TIMEOUT } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * FileUpload's stories, drawn by hand in React's (each in a w-96 box),
 * drawn in both: Default, Multiple, HeldFiles, Error, ImagePreview and
 * ImagePreviewEmpty. Then the edges React's tests cover
 * (FileUpload.test.tsx), as rendered: the button trigger, its words and
 * the caller's names, descriptions and status, disabled, the drop area's
 * hint, a held list and a controlled value. Then mounted in both, in an
 * analytics provider: a pick emits `filesChange` and `fileSelect` with
 * what React's callbacks are given and reports `files_selected`; a removal
 * `filesChange` and `file_removed`; too many, too large and not an image
 * are refused in React's words, or the caller's; a drop is a pick; the
 * input is emptied after each pick and handed to `input-ref`; the image
 * preview's object URL is made once mounted and revoked as it goes; and
 * focus follows a pick to Change and a removal back to the drop area.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (tree: Drawn) => renderBoth(inTheme(tree));
const upload = (props: Record<string, unknown>): Drawn => {
  const { className, ...rest } = props;
  return {
    react: KozmosReact.FileUpload,
    vue: KozmosFileUpload,
    props,
    vueProps: className === undefined ? rest : { ...rest, class: className },
  };
};
const inBox = (props: Record<string, unknown>) =>
  element("div", { className: "w-96" }, [upload(props)]);

const logo = new File(
  ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"/>'],
  "acme-logo.svg",
  { type: "image/svg+xml" },
);
const plan = new File(["%PDF"], "plan.pdf", { type: "application/pdf" });
const notes = new File(["notes"], "notes.txt", { type: "text/plain" });

describe("KozmosFileUpload draws what React's FileUpload draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox({
        accept: ".jpg,.png,.pdf",
        helperText: "Images and PDFs up to 8 MB.",
        label: "Attachment",
        maxSize: 8 * 1024 * 1024,
      }),
    );
    expect(react).toContain(".jpg,.png,.pdf · Max 8.0 MB");
    expect(vue).toBe(react);
  });

  it("Multiple: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox({
        multiple: true,
        maxFiles: 3,
        label: "Documents",
        emptyDescription: "Drop up to three files.",
      }),
    );
    expect(react).toContain("multiple");
    expect(vue).toBe(react);
  });

  it("HeldFiles: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox({
        multiple: true,
        maxFiles: 3,
        label: "Floor plans",
        helperText: "PDF, up to 10 MB each.",
        accept: ".pdf",
        defaultFiles: [
          new File([new Uint8Array(248_000)], "ground-floor.pdf"),
          new File([new Uint8Array(1_640_000)], "level-2-as-built.pdf"),
        ],
      }),
    );
    expect(react).toContain("ground-floor.pdf");
    expect(react).toContain("1.6 MB");
    expect(vue).toBe(react);
  });

  it("Error: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox({ label: "Evidence", error: "Upload at least one document." }),
    );
    expect(react).toContain('role="alert"');
    expect(vue).toBe(react);
  });

  it("ImagePreview: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox({
        preview: "image",
        label: "Logo",
        previewAlt: "Acme logo",
        helperText: "PNG, JPG or SVG, up to 2 MB.",
        maxSize: 2 * 1024 * 1024,
        defaultFiles: [logo],
      }),
    );
    expect(react).toContain('data-kozmos-file-preview="image"');
    expect(vue).toBe(react);
  });

  it("ImagePreviewEmpty: draws what React's story draws", async () => {
    const { react, vue } = await both(
      inBox({
        preview: "image",
        label: "Logo",
        helperText: "PNG, JPG or SVG, up to 2 MB.",
        maxSize: 2 * 1024 * 1024,
      }),
    );
    expect(react).toContain('accept="image/*"');
    expect(vue).toBe(react);
  });

  it.each([
    ["by default", {}],
    ["named by its label", { label: "Floor plan" }],
    ["named by the caller", { label: "A", "aria-label": "Plans" }],
    ["labelled elsewhere", { "aria-labelledby": "heading" }],
    [
      "described by the caller too",
      { helperText: "PDF", "aria-describedby": "external" },
    ],
    ["its own id", { id: "plans", label: "Plans" }],
    ["its own words", { browseLabel: "Choose", dropLabel: "or drop it here" }],
    ["a hint from accept alone", { accept: "application/pdf" }],
    ["a hint from max-size alone", { maxSize: 1536 }],
    ["an error with no words", { error: true, helperText: "PDF" }],
    ["warning", { status: "warning", helperText: "Large" }],
    ["success", { status: "success" }],
    ["disabled", { disabled: true, label: "Plans" }],
    ["the button trigger", { variant: "button", label: "Logo" }],
    [
      "the button trigger's words",
      { variant: "button", browseLabel: "Add logo" },
    ],
    ["the button trigger, in error", { variant: "button", error: "Required" }],
    ["the button trigger, disabled", { variant: "button", disabled: true }],
    ["more files than one, by max-files", { maxFiles: 4 }],
    ["one file, though max-files says more", { maxFiles: 4, multiple: false }],
    ["files held", { defaultFiles: [plan, notes], multiple: true }],
    ["files the app holds", { value: [plan], removeLabel: "Entfernen" }],
    [
      "an image held, its words",
      { preview: "image", value: [logo], changeLabel: "Ändern" },
    ],
    [
      "an image held, in error",
      { preview: "image", value: [logo], error: "Too big" },
    ],
    [
      "the button trigger, an image held",
      { preview: "image", variant: "button", value: [logo] },
    ],
    ["an app's classes", { className: "max-w-sm", wrapperClassName: "mt-2" }],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both(upload(props as Record<string, unknown>));
    expect(vue).toBe(react);
  });

  it("a max-size of 0 draws no hint and no 0 (GAP-306)", async () => {
    const { react, vue } = await both(upload({ maxSize: 0 }));
    // The drop area ends with its words: no hint, no bare "0".
    expect(react).toMatch(/" or drag and drop"\s*$/);
    expect(react).not.toMatch(/^\s*"0"$/m);
    expect(vue).toBe(react);
  });

  it("its list's name and its size's words, in the product's language (GAP-307)", async () => {
    const { react, vue } = await both(
      upload({
        accept: ".pdf",
        maxSize: 2 * 1024 * 1024,
        defaultFiles: [plan],
        listLabel: "Seçilen dosyalar",
        maxSizeLabel: (size: string) => `En çok ${size}`,
      }),
    );
    expect(react).toContain('aria-label="Seçilen dosyalar"');
    expect(react).toContain('".pdf · En çok 2.0 MB"');
    expect(vue).toBe(react);
  });

  // The line inside the drop area is its description, before the helper.
  it.each([
    ["the limit", { maxSize: 2 * 1024 * 1024 }, "Max 2.0 MB"],
    ["the line in its place", { emptyDescription: "One each" }, "One each"],
  ])("%s describes the drop area (GAP-579)", async (_name, props, words) => {
    const { react, vue } = await both(
      upload({ label: "Plans", helperText: "Added at once", ...props }),
    );
    for (const html of [vue, react]) {
      const said = html
        .match(/<button[^>]* aria-describedby="([^"]+)"/)![1]
        .split(" ")
        .map(
          (id) => html.match(new RegExp(`id="${id}"[^>]*>\\s*"([^"]*)"`))?.[1],
        );
      expect(said).toEqual([words, "Added at once"]);
    }
    expect(vue).toBe(react);
  });

  it("without the line, the drop area is described by nothing more (GAP-579)", async () => {
    const { react, vue } = await both(upload({ label: "Plans" }));
    expect(vue).not.toContain("aria-describedby");
    expect(vue).toBe(react);
  });

  it("a description under its label, describing the control", async () => {
    const { react, vue } = await both({
      react: () =>
        React.createElement(KozmosReact.FileUpload, {
          label: "Plans",
          description: "One per floor.",
        }),
      vue: () =>
        h(
          KozmosFileUpload,
          { label: "Plans" },
          {
            description: () => "One per floor.",
          },
        ),
    });
    expect(react).toContain("One per floor.");
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosFileUpload, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    let reactRoot: Root | undefined;
    let vueApp: App | undefined;
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    const original = {
      create: URL.createObjectURL,
      revoke: URL.revokeObjectURL,
    };
    let made: string[] = [];
    let revoked: string[] = [];
    beforeEach(() => {
      made = [];
      revoked = [];
      // One URL to a file, so each framework's image is drawn alike.
      URL.createObjectURL = vi.fn((file: Blob) => {
        const url = `blob:kozmos/${(file as File).name}`;
        made.push(url);
        return url;
      });
      URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
    });
    afterEach(() => {
      act(() => reactRoot?.unmount());
      vueApp?.unmount();
      reactRoot = undefined;
      vueApp = undefined;
      document.body.replaceChildren();
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
    });
    const read = (events: KozmosAnalyticsEvent[]) =>
      events.map(({ timestamp: _timestamp, ...event }) => event);
    const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
    const snapshot = (root: HTMLElement) => normalizeHtml(root.innerHTML);
    type Heard = {
      files: unknown[][];
      selected: unknown[][];
      events: KozmosAnalyticsEvent[];
    };
    const fresh = (): Heard => ({ files: [], selected: [], events: [] });

    /**
     * Both, uncontrolled unless `controlled`, when each holds its files as an
     * app would: React's in state, Vue's in a ref given as `value`.
     */
    async function drawBoth(
      props: Record<string, unknown>,
      { controlled = false, start = [] as File[] } = {},
    ) {
      const heard = { react: fresh(), vue: fresh() };
      function Owner() {
        const [files, setFiles] = React.useState<File[]>(start);
        return React.createElement(KozmosReact.FileUpload, {
          ...props,
          ...(controlled ? { value: files } : {}),
          onFilesChange: (...args: unknown[]) => {
            heard.react.files.push(args);
            if (controlled) setFiles(args[0] as File[]);
          },
          onFileSelect: (...args: unknown[]) => heard.react.selected.push(args),
        });
      }
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () =>
        reactRoot!.render(
          React.createElement(
            KozmosReact.AnalyticsProvider,
            {
              batchDelayMs: 0,
              onDispatch: (events) => heard.react.events.push(...events),
            },
            React.createElement(Owner),
          ),
        ),
      );
      const files = ref<File[]>(start);
      const vueHost = document.body.appendChild(document.createElement("div"));
      vueApp = createApp({
        render: () =>
          h(
            KozmosAnalyticsProvider,
            {
              batchDelayMs: 0,
              onDispatch: (events: KozmosAnalyticsEvent[]) =>
                heard.vue.events.push(...events),
            },
            () => [
              h(KozmosFileUpload, {
                ...props,
                ...(controlled ? { value: files.value } : {}),
                onFilesChange: (...args: unknown[]) => {
                  heard.vue.files.push(args);
                  if (controlled) files.value = args[0] as File[];
                },
                onFileSelect: (...args: unknown[]) =>
                  heard.vue.selected.push(args),
              }),
            ],
          ),
      });
      vueApp.mount(vueHost);
      await nextTick();
      return { heard, reactHost, vueHost };
    }
    const inBoth = async (
      hosts: { reactHost: HTMLElement; vueHost: HTMLElement },
      fn: (root: HTMLElement) => void,
    ) => {
      await act(async () => fn(hosts.reactHost));
      await act(async () => fn(hosts.vueHost));
      await nextTick();
    };
    const input = (root: HTMLElement) =>
      root.querySelector<HTMLInputElement>("input[type=file]")!;
    const pick = (files: File[]) => (root: HTMLElement) =>
      choose(input(root), files);
    const button = (root: HTMLElement, label: RegExp) =>
      [...root.querySelectorAll<HTMLButtonElement>("button")].find((b) =>
        label.test(b.getAttribute("aria-label") ?? ""),
      )!;
    const alike = (drawn: { reactHost: HTMLElement; vueHost: HTMLElement }) =>
      expect(snapshot(drawn.vueHost)).toBe(snapshot(drawn.reactHost));

    it("a pick and a removal are heard and reported as React's", async () => {
      const drawn = await drawBoth({ multiple: true, label: "Plans" });
      await inBoth(drawn, pick([plan, notes]));
      expect(input(drawn.vueHost).value).toBe("");
      alike(drawn);
      await inBoth(drawn, (root) => button(root, /^Remove file: plan/).click());
      await settle();
      expect(drawn.heard.react.files).toEqual([[[plan, notes]], [[notes]]]);
      expect(drawn.heard.vue.files).toEqual(drawn.heard.react.files);
      expect(drawn.heard.react.selected).toEqual([[plan], [notes]]);
      expect(drawn.heard.vue.selected).toEqual(drawn.heard.react.selected);
      expect(read(drawn.heard.react.events)).toEqual([
        {
          component: "FileUpload",
          eventName: "files_selected",
          properties: { count: 2, names: ["plan.pdf", "notes.txt"] },
        },
        {
          component: "FileUpload",
          eventName: "file_removed",
          properties: { name: "plan.pdf" },
        },
      ]);
      expect(read(drawn.heard.vue.events)).toEqual(
        read(drawn.heard.react.events),
      );
      alike(drawn);
    });

    it("focus goes to the next held file as one is removed, and to the drop area after the last (GAP-629)", async () => {
      const drawn = await drawBoth({ multiple: true, label: "Plans" });
      const held = ["a.pdf", "b.pdf", "c.pdf"].map(
        (name) => new File(["x"], name),
      );
      await inBoth(drawn, pick(held));
      for (const root of [drawn.reactHost, drawn.vueHost]) {
        const press = async (name: RegExp) => {
          const at = button(root, name);
          at.focus();
          await act(async () => at.click());
          await settle();
          return document.activeElement?.getAttribute("aria-label");
        };
        expect(await press(/b\.pdf$/)).toBe("Remove file: c.pdf");
        // The last in the list gives it to the one before.
        expect(await press(/c\.pdf$/)).toBe("Remove file: a.pdf");
        expect(await press(/a\.pdf$/)).toMatch(/Plans$/);
        expect(root.contains(document.activeElement)).toBe(true);
      }
      alike(drawn);
    });

    it("v-model:value hears exactly what onFilesChange hears, as it is heard", async () => {
      // React's value and onFilesChange are a controlled pair (PORTING.md
      // §4): Vue's v-model:value is that pair, and @files-change is still
      // heard beside it, with the same files at the same moment.
      const heard = {
        react: [] as unknown[][],
        model: [] as unknown[][],
        event: [] as unknown[][],
        order: [] as string[],
      };
      function Owner() {
        const [files, setFiles] = React.useState<File[]>([]);
        return React.createElement(KozmosReact.FileUpload, {
          multiple: true,
          value: files,
          onFilesChange: (...args: unknown[]) => {
            heard.react.push(args);
            setFiles(args[0] as File[]);
          },
        });
      }
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () => reactRoot!.render(React.createElement(Owner)));
      const files = ref<File[]>([]);
      const vueHost = document.body.appendChild(document.createElement("div"));
      vueApp = createApp({
        render: () =>
          h(KozmosFileUpload, {
            multiple: true,
            value: files.value,
            "onUpdate:value": (...args: unknown[]) => {
              heard.model.push(args);
              heard.order.push("update:value");
              files.value = args[0] as File[];
            },
            onFilesChange: (...args: unknown[]) => {
              heard.event.push(args);
              heard.order.push("filesChange");
            },
          }),
      });
      vueApp.mount(vueHost);
      await nextTick();
      const drawn = { reactHost, vueHost };
      await inBoth(drawn, pick([plan, notes]));
      alike(drawn);
      await inBoth(drawn, (root) =>
        button(root, /^Remove file: notes/).click(),
      );
      alike(drawn);
      expect(heard.react).toEqual([[[plan, notes]], [[plan]]]);
      expect(heard.model).toEqual(heard.react);
      expect(heard.event).toEqual(heard.react);
      // Each change is one moment: the model, then the event.
      expect(heard.order).toEqual([
        "update:value",
        "filesChange",
        "update:value",
        "filesChange",
      ]);
      expect(files.value).toEqual([plan]);
    });

    it("holds the files the app holds", async () => {
      const drawn = await drawBoth({}, { controlled: true, start: [notes] });
      alike(drawn);
      await inBoth(drawn, pick([plan]));
      alike(drawn);
      expect(drawn.vueHost.textContent).toContain("plan.pdf");
      await inBoth(drawn, (root) => button(root, /^Remove file/).click());
      expect(drawn.heard.vue.files).toEqual(drawn.heard.react.files);
      expect(drawn.vueHost.querySelector("ul")).toBeNull();
      alike(drawn);
    });

    it.each([
      ["too many", { maxFiles: 1 }, [plan, notes]],
      ["too large", { maxSize: 2 }, [notes]],
      ["not an image", { preview: "image" }, [plan]],
      [
        "too many, in the caller's words",
        {
          maxFiles: 2,
          multiple: true,
          tooManyFilesLabel: (n: number) => `Höchstens ${n}.`,
        },
        [plan, notes, logo],
      ],
      [
        "too large, in the caller's words",
        {
          maxSize: 2,
          tooLargeLabel: (name: string, max: string) => `${name} > ${max}`,
        },
        [notes],
      ],
      [
        "not an image, in the caller's words",
        {
          preview: "image",
          notImageLabel: (name: string) => `${name}: kein Bild`,
        },
        [plan],
      ],
    ] as const)("refuses a pick: %s", async (_name, props, files) => {
      const drawn = await drawBoth(props as Record<string, unknown>);
      await inBoth(drawn, pick([...files]));
      const alert = drawn.reactHost.querySelector('[role="alert"]');
      expect(alert?.textContent).toBeTruthy();
      expect(drawn.heard.react.files).toEqual([]);
      expect(drawn.heard.vue.files).toEqual([]);
      alike(drawn);
      // A pick it takes clears the refusal.
      await inBoth(drawn, pick([logo]));
      alike(drawn);
    });

    it("a drop is a pick, and a drag marks the drop area", async () => {
      const drawn = await drawBoth({ label: "Plans" });
      const drag =
        (type: string, files: File[] = []) =>
        (root: HTMLElement) => {
          const event = new Event(type, { bubbles: true, cancelable: true });
          Object.defineProperty(event, "dataTransfer", { value: { files } });
          button(root, /Click to upload/).dispatchEvent(event);
        };
      await inBoth(drawn, drag("dragenter"));
      expect(button(drawn.vueHost, /Click to upload/).className).toContain(
        "border-primary",
      );
      alike(drawn);
      await inBoth(drawn, drag("dragleave"));
      alike(drawn);
      await inBoth(drawn, drag("drop", [plan]));
      expect(drawn.heard.vue.files).toEqual([[[plan]]]);
      expect(drawn.heard.vue.files).toEqual(drawn.heard.react.files);
      alike(drawn);
    });

    it("the drop area opens the picker, and a disabled one does not", async () => {
      for (const disabled of [false, true]) {
        const drawn = await drawBoth({ disabled });
        const opened = { react: 0, vue: 0 };
        input(drawn.reactHost).addEventListener("click", () => opened.react++);
        input(drawn.vueHost).addEventListener("click", () => opened.vue++);
        await inBoth(drawn, (root) =>
          root.querySelector<HTMLButtonElement>("button")!.click(),
        );
        expect(opened.react).toBe(disabled ? 0 : 1);
        expect(opened.vue).toBe(opened.react);
        act(() => reactRoot?.unmount());
        vueApp?.unmount();
        document.body.replaceChildren();
      }
    });

    it("hands its input to input-ref: a function, a { current } object, a Vue ref", async () => {
      const handed: unknown[] = [];
      const current = { current: null as HTMLInputElement | null };
      const vueRef = ref<HTMLInputElement | null>(null);
      vueApp = createApp({
        render: () => [
          h(KozmosFileUpload, { inputRef: (el: unknown) => handed.push(el) }),
          h(KozmosFileUpload, { inputRef: current }),
          h(KozmosFileUpload, { inputRef: vueRef }),
        ],
      });
      const host = document.body.appendChild(document.createElement("div"));
      vueApp.mount(host);
      await nextTick();
      const inputs = host.querySelectorAll("input[type=file]");
      expect(handed).toEqual([inputs[0]]);
      expect(current.current).toBe(inputs[1]);
      expect(vueRef.value).toBe(inputs[2]);
      const reactHanded: unknown[] = [];
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () =>
        reactRoot!.render(
          React.createElement(KozmosReact.FileUpload, {
            inputRef: (el: unknown) => void reactHanded.push(el),
          }),
        ),
      );
      expect(reactHanded).toEqual([
        reactHost.querySelector("input[type=file]"),
      ]);
    });

    it("previews an image once mounted, focus going to Change, and back to the drop area as it is removed", async () => {
      const drawn = await drawBoth({
        preview: "image",
        label: "Logo",
        previewAlt: "Acme logo",
      });
      expect(input(drawn.vueHost).getAttribute("accept")).toBe("image/*");
      await inBoth(drawn, pick([logo]));
      await settle();
      const image = drawn.vueHost.querySelector("img")!;
      expect(image.getAttribute("alt")).toBe("Acme logo");
      // One each, React's and Vue's.
      expect(made).toEqual([
        "blob:kozmos/acme-logo.svg",
        "blob:kozmos/acme-logo.svg",
      ]);
      expect(image.getAttribute("src")).toBe("blob:kozmos/acme-logo.svg");
      // jsdom's focus is one document's: each is read right after its own.
      expect(
        [...drawn.vueHost.querySelectorAll("button")].map((b) =>
          b.getAttribute("aria-label"),
        ),
      ).toEqual(["Change: acme-logo.svg", "Remove file: acme-logo.svg"]);
      alike(drawn);
      // The press redraws the drop area in the place of the preview, so the
      // focus on Remove is lost with it: each gives it to the drop area.
      for (const root of [drawn.reactHost, drawn.vueHost]) {
        const press = button(root, /^Remove file/);
        press.focus();
        await act(async () => {
          press.click();
        });
        await nextTick();
        await settle();
        expect(document.activeElement?.getAttribute("aria-label")).toBe(
          "Click to upload: Logo",
        );
        expect(root.contains(document.activeElement)).toBe(true);
      }
      expect(revoked).toEqual(made);
      alike(drawn);
    });

    it("a pick into the preview gives Change the focus it lost", async () => {
      const drawn = await drawBoth({ preview: "image", label: "Logo" });
      for (const root of [drawn.reactHost, drawn.vueHost]) {
        (document.activeElement as HTMLElement | null)?.blur();
        await act(async () => pick([logo])(root));
        await nextTick();
        await settle();
        expect(document.activeElement?.getAttribute("aria-label")).toBe(
          "Change: acme-logo.svg",
        );
        expect(root.contains(document.activeElement)).toBe(true);
      }
    });
  },
);
