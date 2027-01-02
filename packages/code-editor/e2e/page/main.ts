import "@kozmos-ds/styles/style.css";
import "../../src/style.css";
import "./page.css";
import { editors } from "./editors";

/**
 * Every state of the editor on one page:
 * `?framework=vue&theme=dark&dir=rtl&density=compact&width=320&only=plain&text=long`.
 * `zoom` zooms it, as a kiosk's density does. What the editors tell the app is
 * in `window.told`.
 */
const asked = new URLSearchParams(location.search);
const only = asked.get("only")?.split(",");
document.documentElement.dir = asked.get("dir") ?? "ltr";

const root = document.getElementById("root") as HTMLElement;
root.dataset.theme = asked.get("theme") ?? "light";
// What a kiosk's density sets on all that stands in it.
const zoom = asked.get("zoom");
if (zoom) root.style.zoom = zoom;
const density = asked.get("density");
if (density) root.dataset.kozmosDensity = density;
const width = asked.get("width");
if (width) root.style.setProperty("--width", `${width}px`);

const told: [id: string, name: string, what: unknown][] = [];
Object.assign(window, { told });

const { mount } =
  asked.get("framework") === "vue"
    ? await import("./in-vue")
    : await import("./in-react");
mount(
  root,
  editors(asked.get("text")).filter(({ id }) => !only || only.includes(id)),
  (...what) => void told.push(what),
);
