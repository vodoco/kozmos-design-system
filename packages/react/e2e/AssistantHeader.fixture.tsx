import React from "react";
import { MessagePlusSquare } from "@kozmos-ds/icons";
import { AIInputBar } from "../src/components/AIInputBar/AIInputBar";
import { AICompanionPanel } from "../src/components/AICompanionPanel/AICompanionPanel";
import { Button } from "../src/components/Button/Button";
import { Container } from "../src/components/Container/Container";
import { Heading } from "../src/components/Heading/Heading";
import { Input } from "../src/components/Input/Input";
import { IconButton } from "../src/components/IconButton/IconButton";
import { Stack } from "../src/components/Stack/Stack";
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
  text = 1,
}: {
  width: number;
  dir?: "ltr" | "rtl";
  labelled?: boolean;
  title?: string;
  /** The reader's text size: 2 is a browser set to twice the usual. */
  text?: number;
}) {
  return (
    <ThemeProvider theme="light">
      <style>{`html { font-size: ${text * 16}px }`}</style>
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

/**
 * A product's side panel, as its docs compose one from a Container on the
 * panel's inset, and the assistant beside it, each `width` wide (GAP-506).
 */
export function BesideAPanelFixture({
  width,
  dir = "ltr",
  density = "touch",
}: {
  width: number;
  dir?: "ltr" | "rtl";
  /** The page's; the assistant is asked to follow it (GAP-500). */
  density?: "touch" | "compact";
}) {
  const icon = <MessagePlusSquare aria-hidden="true" size={20} />;
  return (
    <ThemeProvider density={density} theme="light">
      <div dir={dir} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <div data-testid="product" style={{ width, height: 240 }}>
          <Container block={{ start: "sm" }} inset="panel">
            <Stack align="center" direction="row" justify="between">
              <Heading level={5}>Assets</Heading>
              <Stack align="center" direction="row" gap={2}>
                <Button aria-label="Add" size="icon" variant="ghost">
                  {icon}
                </Button>
                <Button aria-label="Collapse" size="icon" variant="outline">
                  {icon}
                </Button>
              </Stack>
            </Stack>
          </Container>
        </div>
        <div data-testid="assistant" style={{ width, height: 240 }}>
          <AICompanionPanel
            actions={
              <Button aria-label="Start again" size="icon" variant="ghost">
                {icon}
              </Button>
            }
            closeLabel="Collapse"
            density="inherit"
            headerVariant="panel"
            onClose={() => {}}
            open
            title="Assistant"
          >
            <p>In the thread</p>
          </AICompanionPanel>
        </div>
      </div>
    </ThemeProvider>
  );
}

/**
 * The assistant on a page at a density, with the page's own field and icon
 * button under it to measure it by (GAP-500).
 */
export function AssistantDensityFixture({
  page,
  density,
}: {
  page: "touch" | "compact";
  density?: "touch" | "compact" | "inherit";
}) {
  return (
    <ThemeProvider density={page} theme="light">
      <div style={{ width: 360, height: 320 }}>
        <AICompanionPanel density={density} onClose={() => {}} open>
          <div style={{ flex: 1 }} />
          <AIInputBar
            onSubmit={() => {}}
            onValueChange={() => {}}
            onVoiceStart={() => {}}
            value="Where is gate B4?"
          />
        </AICompanionPanel>
      </div>
      <div style={{ padding: 40, width: 360 }}>
        <Input aria-label="The page's field" />
        <div style={{ paddingTop: 40 }}>
          <IconButton aria-label="The page's button" variant="outline">
            <MessagePlusSquare aria-hidden="true" size={20} />
          </IconButton>
        </div>
      </div>
    </ThemeProvider>
  );
}
