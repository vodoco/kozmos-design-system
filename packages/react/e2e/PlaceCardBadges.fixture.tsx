import { Badge } from "../src/components/Badge/Badge";
import { POICard } from "../src/components/POICard";
import { Tag } from "../src/components/Tag/Tag";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A place's card with a Tag beside a Badge, and a description under them. */
export function BadgedPlace({
  dir = "ltr",
  pressed = false,
  subtitle = "Level 1",
}: {
  dir?: "ltr" | "rtl";
  pressed?: boolean;
  subtitle?: string;
}) {
  return (
    <ThemeProvider>
      <div dir={dir} style={{ width: 320 }}>
        <POICard
          badges={
            <>
              <Tag emotion="success">Open now</Tag>
              <Badge variant="secondary">Café</Badge>
            </>
          }
          description="Bread and pastries, baked on the quay."
          onClick={pressed ? () => {} : undefined}
          subtitle={subtitle}
          title="Quay Bakery"
        />
      </div>
    </ThemeProvider>
  );
}
