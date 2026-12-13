import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider";
import { Input } from "../src/components/Input";
import { PasswordInput } from "../src/components/PasswordInput";
import { NumberInput } from "../src/components/NumberInput";
import { OTPInput } from "../src/components/OTPInput";
import { Textarea } from "../src/components/Textarea";
import { DateRangePicker } from "../src/components/DateRangePicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select";
import { Checkbox } from "../src/components/Checkbox";
import { Switch } from "../src/components/Switch";
import { RadioGroup, RadioGroupItem } from "../src/components/Radio";

export const FIELD_STATUSES = [
  "default",
  "error",
  "warning",
  "success",
] as const;
export type FieldStatusName = (typeof FIELD_STATUSES)[number];

/**
 * A field in each status, in one theme (decision 255): its label and its
 * message in the status's text role, its typed value plain, its action
 * icons as at rest, its placeholders in foreground/400 (a Select's too),
 * its edge in the status's step. The spans and boxes at the top are the
 * roles and edges to compare with.
 */
export function FieldStatus({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div style={{ width: 360, padding: 16 }}>
        <span data-testid="ref-error" className="text-destructive-text">
          Error
        </span>
        <span data-testid="ref-warning" className="text-warning-text">
          Warning
        </span>
        <span data-testid="ref-success" className="text-success-text">
          Success
        </span>
        <div
          data-testid="edge-error"
          className="h-2 border border-destructive"
        />
        <div data-testid="edge-warning" className="h-2 border border-warning" />
        <div data-testid="edge-success" className="h-2 border border-success" />
        <span data-testid="ref-placeholder" className="text-muted-foreground">
          Placeholder
        </span>
        <span data-testid="ref-plain" className="text-foreground">
          Plain
        </span>
        {FIELD_STATUSES.map((status) => (
          <div key={status}>
            <div data-testid={`input-${status}`}>
              <Input
                label={`Input ${status}`}
                helperText={`Input ${status} message`}
                status={status}
                defaultValue="Gate B12"
              />
            </div>
            <div data-testid={`password-${status}`}>
              <PasswordInput
                label={`Password ${status}`}
                helperText={`Password ${status} message`}
                status={status}
                defaultValue="secret"
              />
            </div>
            <div data-testid={`number-${status}`}>
              <NumberInput
                label={`Number ${status}`}
                helperText={`Number ${status} message`}
                status={status}
                defaultValue={4}
              />
            </div>
            <div data-testid={`range-${status}`}>
              <DateRangePicker
                label={`Range ${status}`}
                helperText={`Range ${status} message`}
                status={status}
                defaultValue={{ start: "2026-12-01", end: "2026-12-05" }}
              />
            </div>
            <div data-testid={`otp-${status}`}>
              <OTPInput
                label={`Code ${status}`}
                helperText={`Code ${status} message`}
                status={status}
                length={4}
                defaultValue="12"
              />
            </div>
          </div>
        ))}
        {(["default", "error"] as const).map((status) => (
          <div key={status}>
            <div data-testid={`textarea-${status}`}>
              <Textarea
                label={`Notes ${status}`}
                error={status === "error" ? "Notes error message" : undefined}
                defaultValue="Ramp at gate B"
              />
            </div>
            <div data-testid={`select-${status}`}>
              <Select>
                <SelectTrigger
                  aria-label={`Floor ${status}`}
                  error={status === "error" ? "Floor error message" : undefined}
                >
                  <SelectValue placeholder="Choose a floor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Level 1</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div data-testid={`select-chosen-${status}`}>
              <Select defaultValue="1">
                <SelectTrigger
                  aria-label={`Chosen floor ${status}`}
                  error={
                    status === "error"
                      ? "Chosen floor error message"
                      : undefined
                  }
                >
                  <SelectValue placeholder="Choose a floor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Level 1</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div data-testid={`select-mixed-${status}`}>
              <Select mixed mixedLabel="Several floors">
                <SelectTrigger
                  aria-label={`Mixed floor ${status}`}
                  error={
                    status === "error" ? "Mixed floor error message" : undefined
                  }
                >
                  <SelectValue placeholder="Choose a floor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Level 1</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div data-testid={`checkbox-${status}`}>
              <Checkbox
                label={`Checkbox ${status}`}
                error={status === "error"}
              />
            </div>
            <div data-testid={`switch-${status}`}>
              <Switch label={`Switch ${status}`} error={status === "error"} />
            </div>
            <div data-testid={`radio-${status}`}>
              <RadioGroup defaultValue="a">
                <RadioGroupItem
                  value="a"
                  label={`Radio ${status}`}
                  error={status === "error"}
                />
              </RadioGroup>
            </div>
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
}
