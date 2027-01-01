import React, { useState } from "react";
import { RouteSetupPanel } from "../src/components/RouteSetupPanel/RouteSetupPanel";
import { RoutingInputGroup } from "../src/components/RoutingInputGroup/RoutingInputGroup";
import {
  heldRoute,
  placesFor,
  routeActions,
} from "../src/components/RoutingInputGroup/RoutingInputGroup.fixtures";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/** The same route in Arabic: its places, and every word of the parts. */
const ARABIC: Record<string, string> = {
  "Door 6": "الباب ٦",
  Coffee: "مقهى",
  Pharmacy: "صيدلية",
  Library: "المكتبة",
  "Dining Hall": "قاعة الطعام",
  "Lecture theatre": "قاعة المحاضرات",
  "Ground floor": "الطابق الأرضي",
  "Level 1": "الطابق ١",
  "Level 2": "الطابق ٢",
  "On your way": "في طريقك",
  "+1 min": "+١ د",
  "+2 min": "+٢ د",
  "+3 min": "+٣ د",
};
const ARABIC_WORDS = {
  pointLabel: (index: number, count: number) =>
    index === 0
      ? "من"
      : index === count - 1
        ? "إلى"
        : `محطة ${index.toLocaleString("ar-EG")}`,
  addPointLabel: "إضافة محطة",
  swapLabel: "تبديل النقاط",
  cancelEditLabel: "إلغاء",
  movePointLabel: (point: { value: string }) => `نقل ${point.value}`,
  removePointLabel: (point: { value: string }) => `إزالة ${point.value}`,
  moveUpLabel: "تحريك لأعلى",
  moveDownLabel: "تحريك لأسفل",
};

/** A route's points in the panel a phone's sheet holds, 20 in from its edges. */
export function RoutePointsFixture({
  arabic = false,
  long = false,
  stops = [],
  adding = false,
  theme = "light",
  width = 402,
  onMove,
}: {
  arabic?: boolean;
  /** One place with a name no field holds on a line. */
  long?: boolean;
  stops?: string[];
  adding?: boolean;
  theme?: "light" | "dark";
  width?: number;
  onMove?: (id: string, index: number) => void;
}) {
  const [route, setRoute] = useState(() => {
    const start = heldRoute(...stops);
    if (long)
      start.points[0] = {
        ...start.points[0],
        value: "International departures assistance and special services desk",
      };
    return adding ? routeActions.add(start) : start;
  });
  const say = (words?: string) =>
    words === undefined ? undefined : arabic ? (ARABIC[words] ?? words) : words;
  const edited = route.points.find((point) => point.id === route.editing);
  const isNew = edited && !edited.value;
  return (
    <ThemeProvider theme={theme}>
      <div
        dir={arabic ? "rtl" : undefined}
        lang={arabic ? "ar" : undefined}
        data-testid="sheet"
        className="bg-background"
        style={{ width, padding: 20 }}
      >
        <RouteSetupPanel
          title={
            isNew
              ? arabic
                ? "إضافة محطة"
                : "Add a stop"
              : arabic
                ? "الاتجاهات"
                : "Directions"
          }
          continueLabel={arabic ? "عرض المسار" : "Show route"}
          closeLabel={arabic ? "إغلاق" : "Close directions"}
          ready={route.points.every((point) => point.value)}
          onContinue={edited ? undefined : () => {}}
          onClose={() => {}}
        >
          <RoutingInputGroup
            presentation="hosted"
            points={route.points.map((point) => ({
              ...point,
              value: say(point.value)!,
              description: say(point.description),
              placeholder: arabic ? "ابحث عن محطة" : undefined,
            }))}
            onEditPoint={(id) => setRoute((now) => routeActions.edit(now, id))}
            editingPointId={route.editing}
            query={route.query}
            onPointChange={(_, words) =>
              setRoute((now) => routeActions.type(now, words))
            }
            options={placesFor(route).map((place) => ({
              ...place,
              label: say(place.label)!,
              description: say(place.description as string),
              trailing: say(place.trailing as string | undefined),
              group: say(place.group),
            }))}
            onSelectPlace={(id, place) =>
              setRoute((now) => routeActions.choose(now, id, place.value))
            }
            onCancelEdit={(id) =>
              setRoute((now) => routeActions.cancel(now, id))
            }
            onSwap={() => setRoute(routeActions.swap)}
            onAddPoint={() => setRoute(routeActions.add)}
            onRemovePoint={(id) =>
              setRoute((now) => routeActions.remove(now, id))
            }
            onMovePoint={(id, index) => {
              onMove?.(id, index);
              setRoute((now) => routeActions.move(now, id, index));
            }}
            {...(arabic ? ARABIC_WORDS : {})}
          />
        </RouteSetupPanel>
      </div>
    </ThemeProvider>
  );
}
