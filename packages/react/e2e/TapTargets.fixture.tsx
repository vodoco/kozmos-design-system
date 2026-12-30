import React, { useState } from "react";
import { DotsHorizontal, Pencil01 } from "@kozmos-ds/icons";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { AdaptiveMapShell } from "../src/components/AdaptiveMapShell";
import { AIInputBar } from "../src/components/AIInputBar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../src/components/Breadcrumb";
import { Button } from "../src/components/Button";
import { Calendar } from "../src/components/Calendar";
import { Checkbox } from "../src/components/Checkbox";
import { Chip, ChipGroup } from "../src/components/Chip";
import { ColorPicker } from "../src/components/ColorPicker";
import { DialogFooter } from "../src/components/Dialog";
import { Input } from "../src/components/Input";
import { Link } from "../src/components/Link";
import { MapAttribution } from "../src/components/MapAttribution";
import { MapStatusPill } from "../src/components/MapStatusPill";
import { Notice } from "../src/components/Notice";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../src/components/Popover";
import { RadioGroup, RadioGroupItem } from "../src/components/Radio";
import { Rating } from "../src/components/Rating";
import { SearchBar } from "../src/components/SearchBar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select";
import { Slider } from "../src/components/Slider";
import { SplitButton } from "../src/components/SplitButton";
import { Switch } from "../src/components/Switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../src/components/Table";
import { Tabs, TabsList, TabsTrigger } from "../src/components/Tabs";
import { Tag } from "../src/components/Tag";
import { ToggleButton } from "../src/components/ToggleButton";

/**
 * GAP-313: React's parts the Vue phone suite found under a 44 tap target on
 * touch, drawn as their stories draw them, on a phone.
 */
export function TapTargetsFixture({
  density = "touch",
}: {
  density?: "touch" | "compact";
}) {
  const [edit, setEdit] = useState<string | undefined>("Gate seating");
  return (
    <ThemeProvider theme="light" density={density}>
      <div style={{ padding: 24, display: "grid", gap: 24, width: 345 }}>
        <Checkbox label="Accept terms" />
        <RadioGroup defaultValue="a" aria-label="Choice">
          <RadioGroupItem value="a" label="Option A" />
          <RadioGroupItem value="b" label="Option B" />
        </RadioGroup>
        <Switch label="Airplane mode" />
        <Slider defaultValue={[20, 80]} max={100} step={1} />
        <Tabs defaultValue="a">
          <TabsList>
            <TabsTrigger value="a">Account</TabsTrigger>
            <TabsTrigger value="b">Password</TabsTrigger>
          </TabsList>
        </Tabs>
        <div>
          <ToggleButton aria-label="Bold">B</ToggleButton>
        </div>
        <div>
          <Link href="#a">Standalone link</Link>
        </div>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#home">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#components">Components</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <ChipGroup>
          <Chip onClick={() => undefined}>All</Chip>
          <Chip onClick={() => undefined}>Food & Drink</Chip>
          <Chip onClick={() => undefined}>Coffee</Chip>
          <Chip onClick={() => undefined}>Retail</Chip>
          <Chip onClick={() => undefined}>Places</Chip>
          <Chip onRemove={() => undefined}>Open now</Chip>
        </ChipGroup>
        <div>
          <Tag onRemove={() => undefined}>Removable</Tag>
        </div>
        <Rating label="Rating" value={3} onChange={() => undefined} />
        <Input
          label="Description"
          mixed={edit === undefined}
          value={edit ?? ""}
          onChange={(event) => setEdit(event.target.value)}
          onResetMixed={() => setEdit(undefined)}
        />
        <SearchBar placeholder="Search" value="" onChange={() => undefined} />
        {/* GAP-523: ColorPicker closed (its swatch, field and toggle) and
            open (its panel's ranges, format, values, palette and presets),
            as its Default and Open stories draw it. */}
        <ColorPicker label="Brand color" defaultValue="#135BEC" />
        <ColorPicker label="Accent" defaultOpen defaultValue="#0F766E" />
        {/* Decision 243: the close after More at the notice's top end. */}
        <Notice
          summary="This status is out of date."
          onDismiss={() => undefined}
        >
          It was last updated three hours ago.
        </Notice>
      </div>
      {/* A month's days and its previous and next buttons (GAP-313), at a
          phone's width less 24 margins (a month needs 300 on touch): the
          phone's 393 at most, and no wider than the page's room for it. At
          393 wide, past the page's 8 margin, it made the page 401 wide, and
          a phone's visual viewport then moved off its layout viewport, so
          every press measured in the page landed 14 px off (round 6). */}
      <div
        style={{
          boxSizing: "border-box",
          width: 393,
          maxWidth: "100%",
          padding: 24,
        }}
      >
        <Calendar defaultMonth="2026-12" />
      </div>
    </ThemeProvider>
  );
}

/**
 * GAP-536: small Buttons narrower than 44 on touch, an icon alone and two
 * letters, where a neighbour or a scroller's edge is closest: side by side,
 * in a dialog's footer, at the end of a table, and a split button's halves,
 * which touch.
 */
export function SmallButtonsFixture({
  density = "touch",
}: {
  density?: "touch" | "compact";
}) {
  return (
    <ThemeProvider theme="light" density={density}>
      <div style={{ padding: 24, display: "grid", gap: 24, width: 345 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <Button size="sm" variant="outline" aria-label="Edit">
            <Pencil01 aria-hidden="true" size={16} />
          </Button>
          <Button size="sm" variant="ghost" aria-label="More">
            <DotsHorizontal aria-hidden="true" size={16} />
          </Button>
          <Button size="sm">Go</Button>
          <Button size="sm" variant="secondary">
            No
          </Button>
        </div>
        <DialogFooter>
          <Button size="sm" variant="ghost">
            No
          </Button>
          <Button size="sm">Up</Button>
        </DialogFooter>
        <SplitButton size="sm" variant="outline">
          Save
        </SplitButton>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Place</TableHead>
              <TableHead>Edit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Main reception</TableCell>
              <TableCell style={{ width: 1 }}>
                <Button size="sm" variant="outline" aria-label="Edit reception">
                  <Pencil01 aria-hidden="true" size={16} />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </ThemeProvider>
  );
}

/** GAP-314: a long Select a phone's short screen cannot hold under its trigger. */
export function PhoneSelectFixture() {
  const zones = Array.from({ length: 16 }, (_, i) => `Zone ${i + 1}`);
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 12, paddingTop: 300 }}>
        <Select>
          <SelectTrigger className="w-72" aria-label="Timezone">
            <SelectValue placeholder="Select a timezone" />
          </SelectTrigger>
          <SelectContent>
            {zones.map((zone) => (
              <SelectItem key={zone} value={zone}>
                {zone}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </ThemeProvider>
  );
}

/** GAP-315: a Popover, and room outside React's root to tap. */
export function PhonePopoverFixture() {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 12 }}>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">Open popover</Button>
          </PopoverTrigger>
          <PopoverContent className="w-60">Set the dimensions.</PopoverContent>
        </Popover>
      </div>
    </ThemeProvider>
  );
}

/**
 * GAP-575: the assistant's bar on a phone: at rest, with a question typed
 * beside its microphone, and with a control in the field, after the words.
 */
export function AssistantBarFixture() {
  const [question, setQuestion] = useState("Is it step free?");
  const none = () => undefined;
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 24, display: "grid", gap: 24, width: 345 }}>
        <AIInputBar
          inputLabel="At rest"
          value=""
          onValueChange={none}
          onSubmit={none}
        />
        <AIInputBar
          inputLabel="With a question"
          value={question}
          onValueChange={setQuestion}
          onSubmit={none}
          onVoiceStart={none}
        />
        <AIInputBar
          inputLabel="With a control"
          value=""
          onValueChange={none}
          onSubmit={none}
          trailing={<button type="button">Clear</button>}
        />
      </div>
    </ThemeProvider>
  );
}

/**
 * The map shell's sheet on a phone, a search field right under its grip and,
 * asked for, the credits right above it: what stands closest to the grip's
 * target on either side. A status, asked for, is over the credits.
 */
export function MapSheetFixture({
  density = "touch",
  credits = false,
  status = false,
}: {
  density?: "touch" | "compact";
  credits?: boolean;
  status?: boolean;
}) {
  return (
    <ThemeProvider theme="light" density={density}>
      <AdaptiveMapShell
        style={{ width: 393, height: 600 }}
        panelPresentation="bottom"
        map={<div />}
        panelHeader={
          <div className="px-4">
            <Input aria-label="Search places" />
          </div>
        }
        panel={<p>Places</p>}
        status={
          status ? <MapStatusPill>Route updated</MapStatusPill> : undefined
        }
        attribution={
          credits ? (
            <MapAttribution
              showCredits
              credits={[
                {
                  id: "outdoor",
                  label: "Outdoor map data by its contributors",
                  href: "https://example.com/credits",
                },
              ]}
            />
          ) : undefined
        }
      />
    </ThemeProvider>
  );
}

type ColorPickerFormat = "hsl" | "rgb" | "hex";

/**
 * GAP-523's press table: TapTargets' two ColorPickers, closed and open, in
 * its 345 column, drawn afresh before each press by
 * `window.kozmosRemount(format)`, the open one in that format, so no press
 * leaves a focus, an open list or a moved value for the next.
 */
export function ColorPickerPressFixture() {
  const [state, setState] = useState<{ n: number; format: ColorPickerFormat }>({
    n: 0,
    format: "hsl",
  });
  const page = window as unknown as {
    kozmosRemount: (format: ColorPickerFormat) => void;
    kozmosMounted: number;
  };
  page.kozmosRemount = (format) =>
    setState((last) => ({ n: last.n + 1, format }));
  page.kozmosMounted = state.n;
  return (
    <ThemeProvider theme="light" density="touch">
      <div
        key={state.n}
        style={{ padding: 24, display: "grid", gap: 24, width: 345 }}
      >
        <ColorPicker label="Brand color" defaultValue="#135BEC" />
        <ColorPicker
          label="Accent"
          defaultOpen
          defaultFormat={state.format}
          defaultValue="#0F766E"
        />
      </div>
    </ThemeProvider>
  );
}
