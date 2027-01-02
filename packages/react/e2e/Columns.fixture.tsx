import React from "react";
import type { POIPresentation } from "@kozmos-ds/product-contracts";
import { BrowseCategoriesPanel } from "../src/components/BrowseCategoriesPanel";
import { POIDetailPanel } from "../src/components/POIDetailPanel";
import { POIResultList } from "../src/components/POIResultList";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** The three parts that take `columns`, in a card of `width`. */
const Card = ({
  width,
  text,
  children,
}: {
  width: number;
  text?: number;
  children: React.ReactNode;
}) => (
  <ThemeProvider defaultTheme="light">
    <style>{text ? `html { font-size: ${text}px; }` : ""}</style>
    <div data-testid="card" style={{ width }}>
      {children}
    </div>
  </ThemeProvider>
);

export const Tiles = ({
  width,
  columns,
  count = 8,
  text,
}: {
  width: number;
  columns?: number;
  count?: number;
  text?: number;
}) => (
  <Card width={width} text={text}>
    <BrowseCategoriesPanel
      columns={columns}
      categories={Array.from({ length: count }, (_, index) => ({
        id: `c${index}`,
        label: "Gates",
        selected: false,
      }))}
      onSelect={() => undefined}
      renderIcon={() => <svg aria-hidden="true" height={24} width={24} />}
    />
  </Card>
);

const place = (id: string): POIPresentation => ({
  id,
  name: `Place ${id}`,
  floorId: "1",
  floorLabel: "Level 1",
  media: [],
  actions: ["navigate"],
});
const result = (id: string) => ({
  poi: place(id),
  result: {
    poiId: id,
    resultIndex: 1,
    selected: false,
    featured: false,
    floorId: "1",
  },
});

export const Results = ({
  width,
  columns,
  text,
}: {
  width: number;
  columns?: 1 | 2;
  text?: number;
}) => (
  <Card width={width} text={text}>
    <POIResultList
      columns={columns}
      items={[
        result("a"),
        result("b"),
        result("c"),
        { id: "group", label: "Two places", items: [result("d"), result("e")] },
        result("f"),
      ]}
      onSelect={() => undefined}
      resultCountLabel="6 places"
    />
  </Card>
);

export const Place = ({
  width,
  columns,
  text,
  bare = false,
}: {
  width: number;
  columns?: 1 | 2;
  text?: number;
  bare?: boolean;
}) => (
  <Card width={width} text={text}>
    <POIDetailPanel
      presentation="sheet"
      columns={columns}
      poi={{
        ...place("a"),
        description: "Hot meals all day.",
        availabilityLabel: "Open until 21:00",
      }}
      actionLabels={{
        navigate: "Go",
        favourite: "Favourite",
        bookmark: "Bookmark",
        share: "Share",
        order: "Order",
      }}
      onAction={() => undefined}
      onClose={() => undefined}
    >
      {bare ? undefined : <p style={{ margin: 0 }}>Opening hours</p>}
    </POIDetailPanel>
  </Card>
);
