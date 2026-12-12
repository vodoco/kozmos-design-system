import figma from "@figma/code-connect";
import { MapAttribution } from "./MapAttribution";

const mapAttributionUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-17387";

const props = {
  appearance: figma.enum("Appearance", { Map: "map", Surface: "surface" }),
  credit1: figma.string("Credit Text"),
  credit2: figma.string("Credit Text 2"),
};

/**
 * Figma Code Connect: MapAttribution (GAP-206)
 * @url https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-17387
 *
 * Appearance is appearance. Credit Text and Credit Text 2 are the credits'
 * labels, in order. Show Brand is showBrand and Show Credits showCredits,
 * off by default: the Pointr logo alone, as a phone draws it unless the
 * product turns the credits on (decision 246). The snippet writes both as the
 * board sets them, one connect for each pair, since Code Connect writes a
 * boolean that is false as nothing: left out, showBrand would draw the brand
 * and showCredits leave the credits to the layout. The brand itself is the
 * product's mark.
 */
figma.connect(MapAttribution, mapAttributionUrl, {
  variant: { "Show Brand": true, "Show Credits": false },
  props,
  example: ({ appearance, credit1, credit2 }) => (
    <MapAttribution
      appearance={appearance}
      credits={[
        { id: "venue", label: credit1 },
        { id: "basemap", label: credit2 },
      ]}
      showCredits={false}
    />
  ),
});

figma.connect(MapAttribution, mapAttributionUrl, {
  variant: { "Show Brand": true, "Show Credits": true },
  props,
  example: ({ appearance, credit1, credit2 }) => (
    <MapAttribution
      appearance={appearance}
      credits={[
        { id: "venue", label: credit1 },
        { id: "basemap", label: credit2 },
      ]}
      showCredits
    />
  ),
});

figma.connect(MapAttribution, mapAttributionUrl, {
  variant: { "Show Brand": false, "Show Credits": true },
  props,
  example: ({ appearance, credit1, credit2 }) => (
    <MapAttribution
      appearance={appearance}
      credits={[
        { id: "venue", label: credit1 },
        { id: "basemap", label: credit2 },
      ]}
      showBrand={false}
      showCredits
    />
  ),
});

figma.connect(MapAttribution, mapAttributionUrl, {
  variant: { "Show Brand": false, "Show Credits": false },
  props,
  example: ({ appearance, credit1, credit2 }) => (
    <MapAttribution
      appearance={appearance}
      credits={[
        { id: "venue", label: credit1 },
        { id: "basemap", label: credit2 },
      ]}
      showBrand={false}
      showCredits={false}
    />
  ),
});
