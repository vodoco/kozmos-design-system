import React, { useState } from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { RoutingInputGroup } from "../src/components/RoutingInputGroup/RoutingInputGroup";

/** Two ends and a stop, which has a remove button beside its field. */
export function RoutingInputGroupFixture({
  theme = "light",
}: {
  theme?: "light" | "dark";
}) {
  const [points, setPoints] = useState([
    { id: "origin", value: "Reception" },
    { id: "stop", value: "", placeholder: "Add stop" },
    { id: "destination", value: "Marketing Department 4th Floor" },
  ]);
  return (
    <ThemeProvider theme={theme}>
      <div style={{ width: 345, padding: 12 }}>
        <RoutingInputGroup
          points={points}
          onPointChange={(id, value) =>
            setPoints((all) =>
              all.map((point) =>
                point.id === id ? { ...point, value } : point,
              ),
            )
          }
          onAddPoint={() => {}}
          onRemovePoint={() => {}}
        />
      </div>
    </ThemeProvider>
  );
}
