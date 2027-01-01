import { expect, test } from "@playwright/experimental-ct-react";
import { Button } from "../src/components/Button";
import { SplitButton } from "../src/components/SplitButton";
import { ThemeProvider } from "../src/components/ThemeProvider";

// GAP-626: an outline's line stands inside the padding, as SwiftUI, Compose
// and Figma draw it. It stood outside, and made the button 2 wider.
const variants = [
  "secondary",
  "destructive",
  "outline",
  "ghost",
  "subtle",
  "glass",
  "ai",
] as const;

for (const size of ["sm", "default", "lg"] as const)
  test(`a ${size} Button is as wide in every variant as filled`, async ({
    mount,
  }) => {
    const page = await mount(
      <ThemeProvider defaultTheme="light">
        <Button size={size}>Directions</Button>
        {variants.map((variant) => (
          <Button key={variant} size={size} variant={variant}>
            Directions
          </Button>
        ))}
        <Button emotion="danger" size={size} variant="outline">
          Directions
        </Button>
      </ThemeProvider>,
    );
    // Read once it is drawn: WebKit answers before it is.
    await expect(page.getByRole("button").last()).toBeVisible();
    const boxes = await page
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().width),
      );
    expect(boxes).toHaveLength(variants.length + 2);
    for (const width of boxes) expect(width).toBeCloseTo(boxes[0]!, 1);
  });

test("a SplitButton with an outline is as wide as a filled one", async ({
  mount,
}) => {
  const page = await mount(
    <ThemeProvider defaultTheme="light">
      {(["default", "outline", "ghost"] as const).map((variant) => (
        <SplitButton key={variant} variant={variant}>
          Publish
        </SplitButton>
      ))}
    </ThemeProvider>,
  );
  await expect(page.getByRole("button").last()).toBeVisible();
  const halves = await page
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().width),
    );
  expect(halves).toHaveLength(6);
  for (const at of [2, 4]) {
    expect(halves[at]).toBeCloseTo(halves[0]!, 1);
    expect(halves[at + 1]).toBeCloseTo(halves[1]!, 1);
  }
});
