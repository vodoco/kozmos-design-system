import React from "react";
import { Button } from "../src/components/Button/Button";
import {
  DatePicker,
  DateRangePicker,
} from "../src/components/DatePicker/DatePicker";
import { Input } from "../src/components/Input/Input";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { TimePicker } from "../src/components/TimePicker/TimePicker";

/**
 * A date and a time that hold nothing, and ones that hold one (GAP-580), in
 * a form that can be reset, beside a text field's hint and its value.
 */
export function EmptyTemporalFixture({ theme }: { theme: "light" | "dark" }) {
  const [date, setDate] = React.useState("");
  return (
    <ThemeProvider theme={theme}>
      <form
        style={{ width: 340, padding: 16, display: "grid", gap: 16 }}
        onSubmit={(event) => event.preventDefault()}
      >
        <Input label="Hint" placeholder="mm/dd/yyyy" />
        <Input label="Words" defaultValue="12/30/2026" />
        <DatePicker label="Date" />
        <DatePicker label="Date held" defaultValue="2026-12-30" />
        <TimePicker label="Time" />
        <TimePicker label="Time held" defaultValue="09:30" />
        <DateRangePicker startLabel="From" endLabel="To" />
        <DateRangePicker
          startLabel="From held"
          endLabel="To held"
          defaultValue={{ start: "2026-12-30", end: "2026-12-31" }}
        />
        <DatePicker
          label="Product's"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <DatePicker label="Off" disabled />
        <Input label="Hint off" placeholder="mm/dd/yyyy" disabled />
        <Button type="button" onClick={() => setDate("2026-12-30")}>
          Set
        </Button>
        <Button type="button" onClick={() => setDate("")}>
          Unset
        </Button>
        <Button type="reset">Reset</Button>
      </form>
    </ThemeProvider>
  );
}
