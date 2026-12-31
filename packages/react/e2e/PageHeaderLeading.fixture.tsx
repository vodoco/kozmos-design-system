import React from "react";
import { InfoCircle } from "@kozmos-ds/icons";

import { Avatar, AvatarFallback } from "../src/components/Avatar";
import { Button } from "../src/components/Button";
import { IconButton } from "../src/components/IconButton";
import { PageHeader } from "../src/components/PageHeader/PageHeader";
import { Tag } from "../src/components/Tag";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A page's header with a mark before its title (GAP-327), `mark` tall. */
export function LeadingHeader({
  dir = "ltr",
  mark = "avatar",
  size,
  title = "Northgate Health",
  width = 900,
}: {
  dir?: "ltr" | "rtl";
  /** An Avatar, a box of a client's logo this tall, or none. */
  mark?: "avatar" | "none" | number;
  size?: "lg" | "md";
  title?: string;
  width?: number;
}) {
  return (
    <ThemeProvider defaultTheme="light" dir={dir}>
      <div style={{ width }} data-testid="page">
        <PageHeader
          size={size}
          leading={
            mark === "none" ? undefined : mark === "avatar" ? (
              <Avatar data-testid="mark">
                <AvatarFallback>NH</AvatarFallback>
              </Avatar>
            ) : (
              <div
                data-testid="mark"
                style={{ width: 120, height: mark, background: "teal" }}
              />
            )
          }
          title={title}
          titleAddon={<Tag data-testid="addon">Live</Tag>}
          info={
            <IconButton aria-label="About" size="sm" variant="ghost">
              <InfoCircle aria-hidden="true" />
            </IconButton>
          }
          description="Three sites, forty buildings."
          actions={<Button>New site</Button>}
        />
      </div>
    </ThemeProvider>
  );
}
