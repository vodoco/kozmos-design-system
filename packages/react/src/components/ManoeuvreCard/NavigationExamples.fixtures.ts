import type { DirectionKind } from "@kozmos-ds/product-contracts";

/**
 * The routes "Examples/Navigation/Guidance" walks, in React's Storybook and in
 * Vue's: one set of data, which names neither framework.
 */

/** A route as the products present one: the engine's words, metres, seconds. */
export const route = {
  origin: "Dunkin'",
  destination: "Airport Shuttles",
  steps: [
    {
      id: "1",
      instruction: "Follow the route to the elevator",
      type: "walking",
      metres: 58,
      seconds: 60,
      floor: "Second Floor",
    },
    {
      id: "2",
      instruction: "Take Corridor to Garage B",
      type: "transition",
      metres: 71,
      seconds: 70,
      floor: "First Floor",
    },
    {
      id: "3",
      instruction: "Take Walkway to Terminal B",
      type: "transition",
      metres: 40,
      seconds: 45,
      floor: "First Floor",
    },
    {
      id: "4",
      instruction: "Destination",
      type: "destination",
      metres: 32,
      seconds: 30,
      floor: "First Floor",
    },
  ] as const satisfies readonly {
    id: string;
    instruction: string;
    type: DirectionKind;
    metres: number;
    seconds: number;
    floor: string;
  }[],
};

export function minutes(seconds: number) {
  const value = Math.ceil(seconds / 60);
  return value <= 1 ? "1 min" : `${value} min`;
}

/**
 * A route in the visitor's language, with the words each part is called by:
 * MAP-111's long instructions (GAP-094), each of which two lines cut short.
 */
export interface PhoneRoute {
  lang: string;
  labels: {
    map: string;
    panel: string;
    manoeuvre: string;
    showItinerary: string;
    hideItinerary: string;
    itinerary: string;
    from: string;
    to: string;
    end: string;
  };
  origin: string;
  destination: string;
  /** The step under way, whose instruction the card shows. */
  current: number;
  /** Explicit distance snapshot for this fixture, never inferred from instruction count. */
  routeMetres: number;
  travelledMetres: number;
  legMetres: { start: number; end: number };
  detail: string;
  progress: string;
  duration: string;
  distance: string;
  arrival: string;
  steps: readonly { id: string; instruction: string; type: DirectionKind }[];
}

/** US1-Escalator: two lines cut it at "…up to", before the level. */
export const english: PhoneRoute = {
  lang: "en",
  labels: {
    map: "Map",
    panel: "Directions",
    manoeuvre: "Current manoeuvre",
    showItinerary: "Show itinerary",
    hideItinerary: "Hide itinerary",
    itinerary: "Itinerary",
    from: "From",
    to: "To",
    end: "End",
  },
  origin: "Main Entrance",
  destination: "Airport Shuttles",
  current: 1,
  routeMetres: 600,
  travelledMetres: 180,
  legMetres: { start: 120, end: 220 },
  detail: "40 m · Ground Floor",
  progress: "Step 2 of 5",
  duration: "6 min",
  distance: "420 m",
  arrival: "Arrive 12:58",
  steps: [
    { id: "1", instruction: "Go straight past the fountain", type: "straight" },
    {
      id: "2",
      instruction:
        "Take the escalator near Fountain Court up to Level 1, then keep to the right",
      type: "escalator-up",
    },
    {
      id: "3",
      instruction: "Turn right at Marlow Pharmacy",
      type: "right",
    },
    {
      id: "4",
      instruction: "Take the walkway to Terminal B",
      type: "transition",
    },
    { id: "5", instruction: "Destination", type: "destination" },
  ],
};

/**
 * US1-DE-Turn: two lines cut it at "…auf der linke", before the turn
 * itself, "rechts ab". Its list (US1-DE-List) is taller than the card's
 * cap, so the open card scrolls it (GAP-100).
 */
export const german: PhoneRoute = {
  lang: "de",
  labels: {
    map: "Karte",
    panel: "Navigation",
    manoeuvre: "Aktuelles Manöver",
    showItinerary: "Wegbeschreibung zeigen",
    hideItinerary: "Wegbeschreibung ausblenden",
    itinerary: "Wegbeschreibung",
    from: "Von",
    to: "Nach",
    end: "Beenden",
  },
  origin: "Haupteingang",
  destination: "Flughafen-Shuttles",
  current: 2,
  routeMetres: 800,
  travelledMetres: 190,
  legMetres: { start: 150, end: 230 },
  detail: "40 m · Ebene 1",
  progress: "Schritt 3 von 9",
  duration: "9 Min.",
  distance: "610 m",
  arrival: "Ankunft 13:02",
  steps: [
    {
      id: "1",
      instruction: "Gehen Sie geradeaus am Brunnenhof vorbei",
      type: "straight",
    },
    {
      id: "2",
      instruction:
        "Nehmen Sie die Rolltreppe beim Brunnenhof nach oben zu Ebene 1",
      type: "escalator-up",
    },
    {
      id: "3",
      instruction:
        "Biegen Sie bei Marlow Apotheke auf der linken Seite rechts ab",
      type: "right",
    },
    {
      id: "4",
      instruction: "Gehen Sie durch den Verbindungsgang zum Terminal B",
      type: "transition",
    },
    {
      id: "5",
      instruction: "Biegen Sie hinter dem Informationsschalter links ab",
      type: "left",
    },
    {
      id: "6",
      instruction: "Nehmen Sie den Aufzug nach unten zur Ankunftsebene",
      type: "lift-down",
    },
    {
      id: "7",
      instruction: "Gehen Sie geradeaus bis zum Ausgang der Gepäckausgabe",
      type: "straight",
    },
    {
      id: "8",
      instruction: "Biegen Sie an der Wechselstube rechts ab",
      type: "right",
    },
    {
      id: "9",
      instruction: "Sie haben Ihr Ziel erreicht",
      type: "destination",
    },
  ],
};

/** US1-JA-Turn: the same escalator, three lines of Japanese at 390. */
export const japanese: PhoneRoute = {
  lang: "ja",
  labels: {
    map: "地図",
    panel: "ナビゲーション",
    manoeuvre: "現在の案内",
    showItinerary: "経路を表示",
    hideItinerary: "経路を閉じる",
    itinerary: "経路",
    from: "出発",
    to: "到着",
    end: "終了",
  },
  origin: "正面入口",
  destination: "空港シャトル乗り場",
  current: 1,
  routeMetres: 600,
  travelledMetres: 180,
  legMetres: { start: 120, end: 220 },
  detail: "40 m · 1階",
  progress: "ステップ 2/4",
  duration: "6分",
  distance: "420 m",
  arrival: "12:58 到着",
  steps: [
    { id: "1", instruction: "噴水の前をまっすぐ進みます", type: "straight" },
    {
      id: "2",
      instruction:
        "ファウンテンコート近くのエスカレーターでレベル1へ上がり、右側を進んでください",
      type: "escalator-up",
    },
    {
      id: "3",
      instruction: "マーロウ薬局の角を右に曲がります",
      type: "right",
    },
    { id: "4", instruction: "目的地に到着しました", type: "destination" },
  ],
};
