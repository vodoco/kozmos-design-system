import React from "react";
import { MessagePlusSquare } from "@kozmos-ds/icons";
import { AICompanionPanel } from "../src/components/AICompanionPanel/AICompanionPanel";
import { Button } from "../src/components/Button/Button";
import { IconButton } from "../src/components/IconButton/IconButton";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/**
 * The assistant's header with actions (GAP-501), `width` wide. `labelled`
 * adds a second action with words, the widest a header is asked to hold.
 */
export function HeaderActionsFixture({
  width,
  dir = "ltr",
  labelled = false,
  title = "Assistant for the whole of the northern campus",
}: {
  width: number;
  dir?: "ltr" | "rtl";
  labelled?: boolean;
  title?: string;
}) {
  return (
    <ThemeProvider theme="light">
      <div data-testid="frame" dir={dir} style={{ width, height: 240 }}>
        <AICompanionPanel
          actions={
            <>
              {labelled && (
                <Button size="sm" variant="ghost">
                  New conversation
                </Button>
              )}
              <IconButton aria-label="Start again" variant="ghost">
                <MessagePlusSquare aria-hidden="true" size={20} />
              </IconButton>
            </>
          }
          onClose={() => {}}
          open
          title={title}
        >
          <button type="button">In the thread</button>
        </AICompanionPanel>
      </div>
    </ThemeProvider>
  );
}
