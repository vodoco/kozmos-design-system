import type { KozmosMapInfoContent } from "../../src/index";

/** What MapInfoPanel's and MapInfo's parity specs share. */
export type Props = Record<string, unknown>;

/** React's stories' content. */
export const content: KozmosMapInfoContent = {
  title: "About this map",
  introduction: "Explore the venue and find the places and services you need.",
  faqs: [
    {
      id: "floors",
      question: "How do I change floors?",
      answer: "Open the floor selector and choose a level.",
    },
    {
      id: "toilets",
      question: "Where are the toilets?",
      answer: "Search for toilets, or open the Services category.",
    },
  ],
  credits: [{ id: "owner", label: "Indoor map data © Example venue" }],
  links: [
    {
      id: "support",
      label: "Contact support",
      href: "mailto:support@example.com",
    },
  ],
  versions: [{ id: "app", label: "App version", value: "Example" }],
};
