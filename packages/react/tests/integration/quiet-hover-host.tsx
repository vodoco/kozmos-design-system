import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  AISearchButton,
  CategoryTile,
  SaveLocationCard,
  ThemeProvider,
} from "@kozmos-ds/react";
import { Accessibility } from "@kozmos-ds/icons";

/**
 * The three controls decision 292 gave the quiet buttons' hover, in both
 * themes, for scripts/check-quiet-hover.mjs.
 */
const noop = () => undefined;
const RED = {
  accent: "var(--semantics-category-accent-red)",
  fill: "var(--semantics-category-fill-red)",
  onFill: "var(--semantics-category-on-fill-red)",
};

function Controls({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div
        data-testid={theme}
        className="bg-background"
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 24,
          padding: 24,
          width: 720,
          boxSizing: "border-box",
        }}
      >
        <AISearchButton label="Ask the assistant" onClick={noop} />
        {["plain", "selected", "tinted", "tinted selected"].map((id) => (
          <div key={id} style={{ width: 88 }}>
            <CategoryTile
              category={{ id, label: id, selected: id.endsWith("selected") }}
              icon={<Accessibility />}
              onSelect={noop}
              tint={id.startsWith("tinted") ? RED : undefined}
            />
          </div>
        ))}
        <SaveLocationCard
          className="w-[360px]"
          description="Level 2, Row C"
          isSaved
          onEditNote={noop}
          onRouteToLocation={noop}
          onSaveToggle={noop}
          title="My car"
        />
      </div>
    </ThemeProvider>
  );
}

flushSync(() =>
  createRoot(document.getElementById("root")!).render(
    <>
      <Controls theme="light" />
      <Controls theme="dark" />
    </>,
  ),
);
