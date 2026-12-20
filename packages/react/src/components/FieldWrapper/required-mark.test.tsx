import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import type React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Checkbox } from "../Checkbox";
import { Input } from "../Input";
import { NumberInput } from "../NumberInput";
import { PasswordInput } from "../PasswordInput";
import { RadioGroup, RadioGroupItem } from "../Radio";
import { Search } from "../Search";
import { Switch } from "../Switch";
import { Textarea } from "../Textarea";

afterEach(cleanup);

/**
 * Decision 265 (GAP-469): a form control that draws its own label draws
 * FieldWrapper's required mark beside it when `required` is set, and is
 * still required itself. The mark is hidden from assistive technology, so
 * the control's name is its label's words alone.
 */
const parts: Array<{
  name: string;
  role: string;
  draw: (required: boolean) => React.ReactElement;
  /** Whether the named control is required, as a screen reader reads it. */
  isRequired: (control: HTMLElement) => boolean;
}> = [
  {
    name: "Input",
    role: "textbox",
    draw: (required) => <Input label="Name" required={required} />,
    isRequired: (control) => (control as HTMLInputElement).required,
  },
  {
    name: "Search",
    role: "searchbox",
    draw: (required) => <Search label="Name" required={required} />,
    isRequired: (control) => (control as HTMLInputElement).required,
  },
  {
    name: "Textarea",
    role: "textbox",
    draw: (required) => <Textarea label="Name" required={required} />,
    isRequired: (control) => (control as HTMLTextAreaElement).required,
  },
  {
    name: "NumberInput",
    role: "spinbutton",
    draw: (required) => <NumberInput label="Name" required={required} />,
    isRequired: (control) => (control as HTMLInputElement).required,
  },
  {
    name: "PasswordInput",
    // A password field has no role: it is found as the one <input>.
    role: "",
    draw: (required) => <PasswordInput label="Name" required={required} />,
    isRequired: (control) => (control as HTMLInputElement).required,
  },
  {
    name: "RadioGroup",
    // The group is found by its role alone: its label names no element
    // (the label's `htmlFor` is unset), which this test does not change.
    role: "radiogroup!",
    draw: (required) => (
      <RadioGroup label="Name" required={required}>
        <RadioGroupItem value="a" label="Alpha" />
      </RadioGroup>
    ),
    isRequired: (control) => control.getAttribute("aria-required") === "true",
  },
  {
    name: "Checkbox",
    role: "checkbox",
    draw: (required) => <Checkbox label="Name" required={required} />,
    isRequired: (control) => control.getAttribute("aria-required") === "true",
  },
  {
    name: "Checkbox with a description",
    role: "checkbox",
    draw: (required) => (
      <Checkbox
        label="Name"
        description="Shown on the map"
        required={required}
      />
    ),
    isRequired: (control) => control.getAttribute("aria-required") === "true",
  },
  {
    name: "Switch",
    role: "switch",
    draw: (required) => <Switch label="Name" required={required} />,
    isRequired: (control) => control.getAttribute("aria-required") === "true",
  },
  {
    name: "Switch with a description",
    role: "switch",
    draw: (required) => (
      <Switch label="Name" description="Shown on the map" required={required} />
    ),
    isRequired: (control) => control.getAttribute("aria-required") === "true",
  },
];

/**
 * The control named "Name", exactly: the mark is never part of the name.
 * `role!` finds the one control of the role, by its role alone; no role, the
 * one <input>.
 */
function control(role: string, container: HTMLElement) {
  if (!role) return container.querySelector("input") as HTMLElement;
  if (role.endsWith("!")) return screen.getByRole(role.slice(0, -1));
  return screen.getByRole(role, { name: "Name" });
}

describe("the required mark beside a control's own label (decision 265)", () => {
  for (const part of parts) {
    it(`${part.name} draws it, hidden, and stays required`, () => {
      const { container } = render(part.draw(true));
      const marks = container.querySelectorAll('[data-slot="required-mark"]');
      expect(marks).toHaveLength(1);
      expect(marks[0]).toHaveAttribute("aria-hidden", "true");
      expect(marks[0]).toHaveTextContent("*");
      // Beside the label's words, inside the label.
      expect(marks[0].parentElement?.textContent).toBe("Name*");
      expect(part.isRequired(control(part.role, container))).toBe(true);
    });

    it(`${part.name} draws none when it is not required`, () => {
      const { container } = render(part.draw(false));
      expect(
        container.querySelectorAll('[data-slot="required-mark"]'),
      ).toHaveLength(0);
      expect(part.isRequired(control(part.role, container))).toBe(false);
    });
  }
});
