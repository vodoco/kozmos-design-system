import { expect, test, type Page } from "@playwright/test";
import { drawn, editor, FRAMEWORKS, open, type Framework } from "./open";

/** The page's elements and their attributes in one order, their ids aside. */
async function elements(page: Page, framework: Framework) {
  await open(page, framework);
  const { copy } = editor(page, "plain");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async () => {} },
    }),
  );
  await copy.click();
  await expect(copy).toHaveText("CopyCopied");
  await drawn(page);
  return page.evaluate(() => {
    const IDS = ["id", "for", "aria-describedby", "aria-labelledby"];
    const told = (node: Node, deep: number): string => {
      const space = "  ".repeat(deep);
      if (node.nodeType === Node.TEXT_NODE)
        return node.textContent ? `${space}${node.textContent}\n` : "";
      if (!(node instanceof Element)) return "";
      const attributes = [...node.attributes]
        .map(({ name, value }) =>
          IDS.includes(name)
            ? `${name}=${value
                .split(" ")
                .map((id) => id.replace(/^.*-/, ""))
                .join(" ")}`
            : name === "style"
              ? `style=${value
                  .split(/;\s*/)
                  .filter(Boolean)
                  .map((one) => one.replace(/:\s*/, ":"))
                  .sort()
                  .join(";")}`
              : `${name}=${value}`,
        )
        .sort();
      // What a field holds, and not what it started with.
      if (node instanceof HTMLTextAreaElement)
        return `${space}<textarea ${attributes.join(" ")}>\n${node.value}\n`;
      return `${space}<${[node.tagName.toLowerCase(), ...attributes].join(" ")}>\n${[
        ...node.childNodes,
      ]
        .map((child) => told(child, deep + 1))
        .join("")}`;
    };
    return [...document.querySelectorAll("section")]
      .map((section) => told(section, 0))
      .join("");
  });
}

test("React and Vue draw the same elements", async ({ page }) => {
  const react = await elements(page, FRAMEWORKS[0]);
  const vue = await elements(page, FRAMEWORKS[1]);
  expect(react).toContain("kozmos-code-editor-field");
  expect(vue).toBe(react);
});
