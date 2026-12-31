import { expect, test, type Page } from "@playwright/test";
import { chart, FRAMEWORKS, open, point, type Framework } from "./open";

/** The page's elements, their styles and attributes in one order, their ids aside. */
async function elements(page: Page, framework: Framework, view: string) {
  await open(page, framework, { view });
  if (view === "chart") {
    await point(page, "lines", 0.4);
    await expect(chart(page, "lines").tip).toHaveCount(1);
  }
  return page.evaluate(() => {
    const told = (node: Node, deep: number): string => {
      const space = "  ".repeat(deep);
      if (node.nodeType === Node.TEXT_NODE)
        return node.textContent ? `${space}${node.textContent}\n` : "";
      if (!(node instanceof Element)) return "";
      const attributes = [...node.attributes]
        .map(({ name, value }) =>
          name === "id" || name === "aria-describedby"
            ? `${name}=${value.replace(/^.*-/, "")}`
            : name === "style"
              ? `style=${value.split(/;\s*/).filter(Boolean).sort().join("; ")}`
              : `${name}=${value}`,
        )
        .sort();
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

for (const view of ["chart", "table"])
  test(`React and Vue draw the same elements, as a ${view}`, async ({
    page,
  }) => {
    const [react, vue] = [
      await elements(page, FRAMEWORKS[0], view),
      await elements(page, FRAMEWORKS[1], view),
    ];
    expect(react).toContain("kozmos-chart");
    expect(vue).toBe(react);
  });
