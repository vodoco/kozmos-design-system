import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";
import { CodeEditor } from "../src";
import { KozmosCodeEditor } from "../src/vue";
import { WRONG } from "../fixtures/samples";

const props = {
  label: "Zone rules",
  description: "As JSON.",
  defaultValue: WRONG,
  status: "Saved",
  id: "rules",
};

/** A page made on a server has the text, its numbers and what is wrong. */
describe.each([
  ["React's", async () => renderReact(createElement(CodeEditor, props))],
  [
    "Vue's",
    () => renderVue(createSSRApp({ render: () => h(KozmosCodeEditor, props) })),
  ],
])("%s page from a server", (_, render) => {
  it("has the editor whole", async () => {
    const page = (await render()).replaceAll("&quot;", '"');
    expect(page).toMatch(/<label[^>]* for="rules"/);
    expect(page).toMatch(
      new RegExp(
        `<textarea[^>]*aria-invalid="true"[^>]*>${WRONG.replace(/[[\]{}]/g, "\\$&")}</textarea>`,
      ),
    );
    expect(page).toContain("Line 3: a comma is missing.");
    expect(page).toContain("1\n2\n3\n4\n5\n");
    expect(page).toContain("Saved");
    expect(page).toContain("As JSON.");
  });
});
