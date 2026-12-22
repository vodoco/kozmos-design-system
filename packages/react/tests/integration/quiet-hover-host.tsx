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

function Controls({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div
        data-testid={theme}
        className="bg-background"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 32,
          padding: 24,
          width: 720,
          boxSizing: "border-box",
        }}
      >
        <AISearchButton label="Ask the assistant" onClick={noop} />
        <div style={{ width: 88 }}>
          <CategoryTile
            category={{ id: "coffee", label: "Coffee", selected: false }}
            icon={<Accessibility />}
            onSelect={noop}
          />
        </div>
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
