// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  createSSRApp,
  defineComponent,
  h,
  shallowRef,
  type VNode,
} from "vue";
import { renderToString } from "vue/server-renderer";
import {
  KozmosCombobox,
  KozmosInput,
  KozmosListbox,
  KozmosMapControlsGroup,
  KozmosMultiSelect,
  KozmosSplitButton,
  KozmosThemeProvider,
  KozmosTree,
} from "../../src/index";
import { key, settle, useOverlayPage } from "./overlays";

/**
 * A VNode an app gives a part in a prop is one it keeps, and some parts take
 * it away and draw it again themselves: a list opened twice, a mark that
 * comes back (GAP-586). Vue marks a VNode it has mounted with its element,
 * and on a page the server drew it takes a component's marked VNode over
 * instead of drawing it, so a kept icon was there the first time and never
 * again. Every such part is seen on that page and on one the browser drew.
 */
// Each a component of its own, as two icons are: one takes the other's place.
const glyph = (name: string) =>
  defineComponent({ setup: () => () => h("svg", { "data-kept": name }) });
const kept = (name: string) => h(glyph(name));

useOverlayPage();
afterEach(() => vi.restoreAllMocks());

/** The page with `draw` in it, which the server drew first or not. */
async function page(draw: () => VNode, server: boolean) {
  const root = { render: () => h(KozmosThemeProvider, null, draw) };
  const said: string[] = [];
  for (const level of ["warn", "error"] as const)
    vi.spyOn(console, level).mockImplementation(
      (...words) => void said.push(words.map(String).join(" ")),
    );
  const box = document.body.appendChild(document.createElement("div"));
  if (server) box.innerHTML = await renderToString(createSSRApp(root));
  const app = (server ? createSSRApp : createApp)(root);
  app.config.warnHandler = (words) => void said.push(words);
  app.mount(box);
  await settle();
  return {
    box,
    said,
    /** What is drawn of the kept VNodes, in the whole document. */
    drawn: () =>
      [...document.querySelectorAll("[data-kept]")]
        .map((each) => each.getAttribute("data-kept"))
        .join(" "),
    leave: () => {
      app.unmount();
      box.remove();
    },
  };
}

// An app's own, made once for each page and kept while it is there.
const places = () => [
  { value: "gate", label: "Gate 12", trailing: kept("trailing") },
];
const commands = () => [
  { id: "map", label: "Choose on map", icon: kept("action"), onAction() {} },
];

// The browser's first: once an app takes a server's page over, every app in
// the document mounts as it does.
describe.each([
  ["a page the browser drew", false],
  ["a page the server drew", true],
])("a VNode an app keeps, on %s", (_name, server) => {
  it.each([
    ["Combobox", KozmosCombobox, "trailing action"],
    ["MultiSelect", KozmosMultiSelect, "trailing"],
  ] as const)(
    "%s: is in its list each time it opens",
    async (_part, part, all) => {
      const options = places();
      const popupActions = commands();
      const { box, drawn, leave, said } = await page(
        () =>
          h(part as typeof KozmosCombobox, {
            label: "Place",
            options,
            ...(part === KozmosCombobox ? { popupActions } : {}),
          }),
        server,
      );
      const input = box.querySelector<HTMLElement>("[role=combobox]")!;
      const seen: string[] = [];
      input.focus();
      for (const name of ["ArrowDown", "Escape", "ArrowDown", "ArrowDown"]) {
        key(input, name);
        await settle();
        seen.push(drawn());
      }
      expect(seen).toEqual([all, "", all, all]);
      expect(said).toEqual([]);
      leave();
    },
  );

  it("SplitButton: is in its menu each time it opens, icon and words", async () => {
    const menuItems = [
      { label: kept("words"), textValue: "Copy", icon: kept("icon") },
      { label: "Move", icon: glyph("component") },
    ];
    const { box, drawn, leave, said } = await page(
      () => h(KozmosSplitButton, { menuItems }, () => "Save"),
      server,
    );
    const toggle = box.querySelector<HTMLElement>("[aria-haspopup]")!;
    const seen: string[] = [];
    for (const name of ["Enter", "Escape", "Enter"]) {
      const at = name === "Enter" ? toggle : document.activeElement!;
      toggle.focus();
      key(at as HTMLElement, name);
      await settle();
      seen.push(drawn());
    }
    const all = "icon words component";
    expect(seen).toEqual([all, "", all]);
    expect(document.querySelectorAll("[role=menuitem]")).toHaveLength(2);
    expect(said).toEqual([]);
    leave();
  });

  it("MapControlsGroup: a state's own mark comes back with its state", async () => {
    const state = shallowRef<"off" | "following">("off");
    const locationIcons = { off: kept("off"), following: kept("following") };
    const { drawn, leave, said } = await page(
      () =>
        h(KozmosMapControlsGroup, {
          locationState: state.value,
          locationIcons,
          onMyLocation: () => {},
        }),
      server,
    );
    const seen = [drawn()];
    for (const next of ["following", "off", "following"] as const) {
      state.value = next;
      await settle();
      seen.push(drawn());
    }
    expect(seen).toEqual(["off", "following", "off", "following"]);
    expect(said).toEqual([]);
    leave();
  });

  it("Input: a toggle's two icons take turns", async () => {
    const pressed = shallowRef(false);
    const icons = [kept("show"), kept("hide")];
    const { drawn, leave, said } = await page(
      () =>
        h(KozmosInput, {
          "aria-label": "Password",
          action: {
            kind: "toggle",
            label: "Show password",
            icon: icons[Number(pressed.value)],
            pressed: pressed.value,
            onPressedChange: () => {},
          },
        }),
      server,
    );
    const seen = [drawn()];
    for (const next of [true, false, true]) {
      pressed.value = next;
      await settle();
      seen.push(drawn());
    }
    expect(seen).toEqual(["show", "hide", "show", "hide"]);
    expect(said).toEqual([]);
    leave();
  });

  it("Tree: a row's name and icon come back when its parent opens again", async () => {
    const expandedIds = shallowRef(["floor"]);
    const child = { id: "gate", name: kept("name"), icon: kept("icon") };
    const data = [{ id: "floor", name: "Floor", children: [child] }];
    const { drawn, leave, said } = await page(
      () =>
        h(KozmosTree, {
          "aria-label": "Places",
          data,
          expandedIds: expandedIds.value,
        }),
      server,
    );
    const seen = [drawn()];
    for (const next of [[], ["floor"], [], ["floor"]]) {
      expandedIds.value = next;
      await settle();
      seen.push(drawn());
    }
    expect(seen).toEqual(["icon name", "", "icon name", "", "icon name"]);
    expect(said).toEqual([]);
    leave();
  });

  it("an icon the app draws itself as well is in the list too", async () => {
    const icon = kept("action");
    const popupActions = [{ id: "map", label: "Map", icon, onAction() {} }];
    const { box, drawn, leave, said } = await page(
      () =>
        h("div", [
          icon,
          h(KozmosCombobox, { label: "Place", options: [], popupActions }),
        ]),
      server,
    );
    const input = box.querySelector<HTMLElement>("[role=combobox]")!;
    const seen = [drawn()];
    input.focus();
    for (const name of ["ArrowDown", "Escape", "ArrowDown"]) {
      key(input, name);
      await settle();
      seen.push(drawn());
    }
    expect(seen).toEqual([
      "action",
      "action action",
      "action",
      "action action",
    ]);
    expect(said).toEqual([]);
    leave();
  });

  it("Listbox: an option filtered out and back keeps what it shows at its end", async () => {
    const options = places();
    const shown = shallowRef(options);
    const { drawn, leave, said } = await page(
      () => h(KozmosListbox, { label: "Places", options: shown.value }),
      server,
    );
    const seen = [drawn()];
    for (const next of [[], options, [], options]) {
      shown.value = next;
      await settle();
      seen.push(drawn());
    }
    expect(seen).toEqual(["trailing", "", "trailing", "", "trailing"]);
    expect(said).toEqual([]);
    leave();
  });
});
