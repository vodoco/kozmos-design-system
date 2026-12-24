import React from "react";
import "@kozmos-ds/styles/dashboard.css";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { POIDetailPanel } from "../src/components/POIDetailPanel/POIDetailPanel";
import { TourStep } from "../src/components/TourStep/TourStep";
import { OpeningHoursEditor } from "../src/dashboard/OpeningHoursEditor/OpeningHoursEditor";
import { poi } from "./SameLookPlaces.fixture";

type Dir = "ltr" | "rtl";

/** A place's description with its link under it, in the words given. */
export function Description({
  dir,
  presentation,
  more,
  less,
}: {
  dir: Dir;
  presentation: "inline" | "panel" | "sheet";
  more: string;
  less: string;
}) {
  return (
    <ThemeProvider theme="light" dir={dir}>
      <div style={{ width: 360, padding: 16 }}>
        <POIDetailPanel
          data-testid="card"
          actionLabels={{
            navigate: "Go",
            favourite: "Favourite",
            bookmark: "Bookmark",
            share: "Share",
            order: "Order",
          }}
          onAction={() => {}}
          onClose={() => {}}
          presentation={presentation}
          poi={poi}
          readMoreLabel={more}
          readLessLabel={less}
          details={{
            description: {
              preview: "Burgers and shakes by gate 12.",
              full: "Burgers and shakes by gate 12. Open late, with seats for forty.",
            },
          }}
        />
      </div>
    </ThemeProvider>
  );
}

/** A tour's card with its dismiss link, on its own or beside its actions. */
export function Tour({
  dir,
  dismiss,
  actions,
}: {
  dir: Dir;
  dismiss: string;
  actions?: boolean;
}) {
  return (
    <ThemeProvider theme="light" dir={dir}>
      <div style={{ minHeight: 400 }}>
        <TourStep
          open
          title="Find your way"
          body="Three short tours of the map."
          dismissLabel={dismiss}
          onDismiss={() => {}}
          onNext={actions ? () => {} : undefined}
          onSecondary={actions ? () => {} : undefined}
        />
      </div>
    </ThemeProvider>
  );
}

/** A day that differed and was edited, with the way back under its name. */
export function EditedDay({ dir }: { dir: Dir }) {
  const reset = () => {};
  return (
    <ThemeProvider theme="light" dir={dir}>
      <div style={{ width: 640, padding: 16 }}>
        <OpeningHoursEditor
          locale="en"
          defaultValue={
            {
              monday: { closed: true },
              tuesday: { open: "08:00", close: "18:00" },
              wednesday: { closed: true },
              thursday: { closed: true },
              friday: { closed: true },
              saturday: { closed: true },
              sunday: { closed: true },
            } as never
          }
          onResetMixed={{ monday: reset, tuesday: reset }}
        />
      </div>
    </ThemeProvider>
  );
}
