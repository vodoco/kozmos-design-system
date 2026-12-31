import { expect, test } from "@playwright/experimental-ct-react";
import { BadgedPlace } from "./PlaceCardBadges.fixture";

/**
 * A place card's badges, as the phones draw them: 12 under the
 * subtitle, 8 apart, each its own height on the row's middle line, and the
 * description 12 under the row. The card header's own 6 outranked the 12, and
 * a Tag was stretched to the Badge's height.
 */
for (const dir of ["ltr", "rtl"] as const)
  for (const pressed of [false, true])
    test(`the badges stand 12 under the subtitle, on one line, ${dir}${pressed ? ", pressed" : ""}`, async ({
      mount,
      page,
    }) => {
      await mount(<BadgedPlace dir={dir} pressed={pressed} />);
      const box = async (name: string) => {
        const found = await page.getByText(name, { exact: true }).boundingBox();
        expect(found, name).not.toBeNull();
        return found!;
      };
      const subtitle = await box("Level 1");
      const tag = await box("Open now");
      const badge = await box("Café");
      const words = await box("Bread and pastries, baked on the quay.");

      expect(tag.height).toBeCloseTo(24, 0);
      expect(badge.height).toBeGreaterThan(tag.height);
      expect(tag.y + tag.height / 2).toBeCloseTo(badge.y + badge.height / 2, 0);
      expect(badge.y - (subtitle.y + subtitle.height)).toBeCloseTo(12, 0);
      expect(words.y - (badge.y + badge.height)).toBeCloseTo(12, 0);
      const [first, second] = dir === "ltr" ? [tag, badge] : [badge, tag];
      expect(second.x - (first.x + first.width)).toBeCloseTo(8, 0);
    });
