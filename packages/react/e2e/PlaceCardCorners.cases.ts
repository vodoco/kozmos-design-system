import type {
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";

const logo = {
  src: `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#3b2418"/></svg>',
  )}`,
  alt: "Coffee House logo",
};

/** An app is told one or two words; more than that wraps all the same. */
const TOO_LONG = "Far longer than the words in a corner should ever be";

export interface Case {
  poi?: Partial<POIPresentation>;
  result?: Partial<POIResultPresentation>;
  numbered?: boolean;
}

/** The results the place card's four corners are measured on. */
export const CASES = {
  "a number and a logo": { poi: { logo }, numbered: true },
  "a number, its category and a logo": {
    poi: { logo, categoryLabel: "Café" },
    numbered: true,
  },
  "a number, four lines and a logo": {
    poi: { logo, categoryLabel: "Café", availabilityLabel: "Open until 20:00" },
    numbered: true,
  },
  "Featured and a logo": {
    poi: { logo },
    result: { featured: true },
    numbered: true,
  },
  "a logo": { poi: { logo } },
  "a name on two lines and a logo": {
    poi: { logo, name: "Northfield Artisan Bakery and Coffee Roastery" },
  },
  "a number": { numbered: true },
  "chips and a logo": {
    poi: {
      logo,
      services: [
        { id: "wifi", label: "Wi-Fi", kind: "service" },
        { id: "step-free", label: "Step-free", kind: "accessibility" },
      ],
    },
    numbered: true,
  },
  "a summary, a live status and a logo": {
    poi: { logo },
    result: {
      summary: "The calmest of the three lounges, before security.",
      liveStatus: { label: "Busy", state: "busy" },
    },
    numbered: true,
  },
  "a logo and what its time includes": {
    poi: { logo },
    result: {
      travelEstimate: {
        durationSeconds: 300,
        durationLabel: "5 min",
        breakdown: [
          {
            kind: "securityQueue",
            durationSeconds: 480,
            label: "Includes security (about 8 min)",
          },
        ],
      },
    },
    numbered: true,
  },
  "a long time": {
    result: {
      travelEstimate: {
        durationSeconds: 700,
        durationLabel: "12 min",
        band: "moreThanTenMinutes",
      },
    },
    numbered: true,
  },
  "two lines": {},
  "a label and a logo": {
    poi: { logo },
    result: { badge: { label: "Barrierefrei" } },
    numbered: true,
  },
  "a long label and a logo": {
    poi: { logo },
    result: { badge: { label: TOO_LONG } },
    numbered: true,
  },
  "a long label and a time": {
    result: { badge: { label: TOO_LONG } },
    numbered: true,
  },
  "a long label alone": {
    result: { badge: { label: TOO_LONG }, travelEstimate: undefined },
    numbered: true,
  },
} satisfies Record<string, Case>;

export type CaseName = keyof typeof CASES;
