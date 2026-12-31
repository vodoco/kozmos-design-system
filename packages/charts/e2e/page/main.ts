import "@kozmos-ds/styles/style.css";
import "../../src/style.css";
import "./page.css";
import { charts } from "./charts";

/**
 * Every chart on one page:
 * `?framework=vue&theme=dark&dir=rtl&width=340&view=table&only=bars`.
 */
const asked = new URLSearchParams(location.search);
const only = asked.get("only")?.split(",");
document.documentElement.dir = asked.get("dir") ?? "ltr";

const root = document.getElementById("root") as HTMLElement;
root.dataset.theme = asked.get("theme") ?? "light";
root.style.setProperty("--card", `${asked.get("width") ?? "372"}px`);

const { mount } =
  asked.get("framework") === "vue"
    ? await import("./vue")
    : await import("./react");
mount(
  root,
  charts.filter(({ id }) => !only || only.includes(id)),
  asked.get("view") === "table" ? "table" : "chart",
);
