import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { POIMediaGallery } from "../src/components/POIMediaGallery/POIMediaGallery";

const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='3'/%3E";

export function POIMediaGalleryInDirection({
  onActiveIndexChange,
}: {
  onActiveIndexChange?: (index: number) => void;
}) {
  return (
    <ThemeProvider theme="light">
      <div data-testid="turned" dir="ltr" style={{ width: 340 }}>
        <POIMediaGallery
          label="Photos of Gate 12"
          positionLabel={(current, total) => `Photo ${current} of ${total}`}
          media={["Front", "Desk", "Seats"].map((alt) => ({
            id: alt,
            src: photo,
            alt,
          }))}
          onActiveIndexChange={onActiveIndexChange}
        />
      </div>
    </ThemeProvider>
  );
}
