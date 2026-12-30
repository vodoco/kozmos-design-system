import React from "react";
import { InfoCircle } from "@kozmos-ds/icons";
import { Button } from "../src/components/Button";
import { IconButton } from "../src/components/IconButton";
import { Rating } from "../src/components/Rating";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A small Rating beside the small controls it stands with (GAP-507). */
export function SmallRatings({
  density,
  dir = "ltr",
}: {
  density: "touch" | "compact";
  dir?: "ltr" | "rtl";
}) {
  const [thumb, setThumb] = React.useState(0);
  return (
    <ThemeProvider density={density} dir={dir} theme="light">
      <div className="flex items-center gap-2">
        <Rating
          data-testid="thumbs"
          onChange={setThumb}
          size="sm"
          thumbsUpFirst
          value={thumb}
          variant="thumbs"
        />
        <IconButton aria-label="More" data-testid="icon-button" size="sm">
          <InfoCircle className="h-4 w-4" />
        </IconButton>
        <Button size="sm" variant="ghost">
          Report a problem
        </Button>
      </div>
      <Rating
        data-testid="stars"
        onChange={() => undefined}
        size="sm"
        value={3}
      />
      <Rating data-testid="plain" onChange={() => undefined} value={3} />
      <output data-testid="value">{thumb}</output>
    </ThemeProvider>
  );
}
