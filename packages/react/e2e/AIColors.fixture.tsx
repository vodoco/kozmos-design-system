import React from "react";
import { Stars01 as Stars } from "@kozmos-ds/icons";
import { AISearchButton } from "../src/components/AISearchButton";
import { Button, type ButtonProps } from "../src/components/Button";
import { IconButton } from "../src/components/IconButton";
import {
  NavigationItem,
  type NavigationItemProps,
} from "../src/components/NavigationItem";
import { SplitButton } from "../src/components/SplitButton";
import { ThemeProvider } from "../src/components/ThemeProvider";

export type Mark = "lines" | "fills" | "inside" | "wide" | "own" | "image";

const PICTURE =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#123456"/></svg>',
  );

/** An app's icon, drawn each way icons are drawn. */
export const MARKS: Record<Mark, React.ReactNode> = {
  lines: <Stars width={20} height={20} data-testid="mark" />,
  fills: (
    <svg
      data-testid="mark"
      fill="currentColor"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <path d="M2 2h20v20H2z" />
    </svg>
  ),
  // The colour on the shapes, the icon in a box of the app's.
  inside: (
    <span className="flex">
      <svg height="20" viewBox="0 0 24 24" width="20">
        <path data-testid="mark" d="M2 2h20v20H2z" fill="currentColor" />
      </svg>
    </span>
  ),
  // A box of another size, from another set.
  wide: (
    <svg
      data-testid="mark"
      fill="currentColor"
      height="20"
      viewBox="0 -960 960 960"
      width="20"
    >
      <path d="M80 -880h800v800H80z" />
    </svg>
  ),
  own: (
    <svg
      data-testid="mark"
      fill="#123456"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <path d="M2 2h20v20H2z" />
    </svg>
  ),
  image: <img alt="" data-testid="mark" height={20} src={PICTURE} width={20} />,
};

/** AI Buttons, one for each way an icon is drawn, on a white or black page. */
export function AIButtonFixture({
  density = "touch",
  mark = "lines",
  theme = "light",
  ...props
}: Omit<ButtonProps, "ref"> & {
  density?: "touch" | "compact";
  mark?: Mark;
  theme?: "light" | "dark";
}) {
  return (
    <ThemeProvider density={density} theme={theme}>
      <div className="flex flex-col items-start gap-4 bg-background p-6">
        <Button {...props} variant="ai" data-testid="ai">
          {MARKS[mark]}
          Summarise
        </Button>
        <Button {...props} variant="ghost" data-testid="ghost">
          {MARKS.own}
          Summarise
        </Button>
        <AISearchButton data-testid="search" />
        <span data-testid="hover-fill" className="h-6 w-6 bg-hover-fill" />
        <span data-testid="muted" className="h-6 w-6 bg-muted" />
        <span data-testid="page" className="h-6 w-6 bg-background" />
        <span
          data-testid="tint"
          className="h-6 w-6 bg-[var(--primitives-colors-theme-0)]"
        />
      </div>
    </ThemeProvider>
  );
}

/** The parts that hand their variant to a Button. */
export function AIButtonFamilyFixture() {
  return (
    <ThemeProvider theme="light">
      <div className="flex flex-col items-start gap-4 bg-background p-6">
        <IconButton aria-label="Ask" variant="ai">
          {MARKS.lines}
        </IconButton>
        <SplitButton
          data-testid="split"
          menuItems={[{ label: "Shorter" }]}
          variant="ai"
        >
          Summarise
        </SplitButton>
      </div>
    </ThemeProvider>
  );
}

/** An AI item and a plain one, on a rail or in a list (GAP-529). */
export function AINavigationFixture({
  dir = "ltr",
  theme = "light",
  ...props
}: NavigationItemProps & {
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
}) {
  const rail = props.placement === "rail";
  const item = (id: string, variant: NavigationItemProps["variant"]) => (
    <NavigationItem
      badge={3}
      badgeVariant="count"
      data-testid={id}
      icon={<Stars className={rail ? "h-6 w-6" : "h-5 w-5"} />}
      {...props}
      variant={variant}
    >
      AI Assistant
    </NavigationItem>
  );
  return (
    <ThemeProvider dir={dir} theme={theme}>
      <nav
        aria-label="Main"
        className={`flex flex-col bg-surface-0 ${rail ? "w-24" : "w-64"}`}
      >
        {item("ai", "ai")}
        {item("plain", "default")}
      </nav>
    </ThemeProvider>
  );
}
