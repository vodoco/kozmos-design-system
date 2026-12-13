import { test, expect, type Locator } from "@playwright/experimental-ct-react";
import React from "react";
import { FieldStatus } from "./FieldStatus.fixture";

// Decision 255 (the owner's ruling of 13 Dec 2026, Material's convention): a
// field in a status draws its label and its message in the status's text
// role, and its typed value plain, as at rest; its action icons and
// placeholders keep their colour, and its edge is the status's step. React
// drew the label plain and the value in the role until then, and a
// Checkbox's label in error plain, where Radio's and Switch's took the role.

const colour = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).color);
const edge = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).borderTopColor);

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: a field's label and message take the status's text role, its value stays plain`, async ({
    mount,
  }) => {
    const component = await mount(<FieldStatus theme={theme} />);
    const role = {
      error: await colour(component.getByTestId("ref-error")),
      warning: await colour(component.getByTestId("ref-warning")),
      success: await colour(component.getByTestId("ref-success")),
    };
    const step = {
      error: await edge(component.getByTestId("edge-error")),
      warning: await edge(component.getByTestId("edge-warning")),
      success: await edge(component.getByTestId("edge-success")),
    };
    const fields = [
      ["input", "Input", "input"],
      ["password", "Password", "input"],
      ["number", "Number", "input"],
      ["otp", "Code", "input"],
    ] as const;
    for (const [id, name, value] of fields) {
      const rest = component.getByTestId(`${id}-default`);
      const restValue = await colour(rest.locator(value).first());
      const restLabel = await colour(
        rest.getByText(`${name} default`, { exact: true }),
      );
      for (const status of ["error", "warning", "success"] as const) {
        const field = component.getByTestId(`${id}-${status}`);
        const at = `${theme} ${name} ${status}`;
        expect
          .soft(
            await colour(field.getByText(`${name} ${status}`, { exact: true })),
            `${at}: the label is the text role (it was ${restLabel}, the label at rest)`,
          )
          .toBe(role[status]);
        expect
          .soft(
            await colour(field.getByText(`${name} ${status} message`)),
            `${at}: the message is the text role`,
          )
          .toBe(role[status]);
        expect
          .soft(
            await colour(field.locator(value).first()),
            `${at}: the typed value is plain, as at rest`,
          )
          .toBe(restValue);
        expect
          .soft(
            await edge(field.locator(value).first()),
            `${at}: the edge is the status's step`,
          )
          .toBe(step[status]);
      }
    }
    // The password toggle and the steppers' glyphs are as at rest in every
    // status; the steppers' edges are the field's.
    const toggle = (status: string) =>
      colour(
        component
          .getByTestId(`password-${status}`)
          .getByRole("button", { name: /password/i }),
      );
    const stepper = (status: string) =>
      component
        .getByTestId(`number-${status}`)
        .getByRole("button", { name: "Increase value" });
    for (const status of ["error", "warning", "success"] as const) {
      expect
        .soft(await toggle(status), `${theme} ${status}: the toggle`)
        .toBe(await toggle("default"));
      expect
        .soft(
          await colour(stepper(status)),
          `${theme} ${status}: the stepper's glyph`,
        )
        .toBe(await colour(stepper("default")));
      expect
        .soft(
          await edge(stepper(status)),
          `${theme} ${status}: the stepper's edge`,
        )
        .toBe(step[status]);
    }
    // A textarea in error: the label and message in the role, the value plain.
    const notes = component.getByTestId("textarea-error");
    expect
      .soft(
        await colour(notes.getByText("Notes error", { exact: true })),
        `${theme}: Textarea's label in error`,
      )
      .toBe(role.error);
    expect
      .soft(
        await colour(notes.getByText("Notes error message")),
        `${theme}: Textarea's message in error`,
      )
      .toBe(role.error);
    expect
      .soft(
        await colour(notes.locator("textarea")),
        `${theme}: Textarea's value in error`,
      )
      .toBe(
        await colour(
          component.getByTestId("textarea-default").locator("textarea"),
        ),
      );
    // Select in error: its placeholder and chevron as at rest, its edge red.
    const trigger = (status: string) =>
      component.getByTestId(`select-${status}`).getByRole("combobox");
    expect
      .soft(
        await colour(trigger("error").getByText("Choose a floor")),
        `${theme}: Select's placeholder in error`,
      )
      .toBe(await colour(trigger("default").getByText("Choose a floor")));
    expect
      .soft(
        await colour(trigger("error").locator("svg")),
        `${theme}: Select's chevron in error`,
      )
      .toBe(await colour(trigger("default").locator("svg")));
    expect
      .soft(await edge(trigger("error")), `${theme}: Select's edge in error`)
      .toBe(step.error);
    // Every choice control's label in error is the danger role.
    for (const [id, name] of [
      ["checkbox", "Checkbox"],
      ["switch", "Switch"],
      ["radio", "Radio"],
    ] as const) {
      expect
        .soft(
          await colour(
            component
              .getByTestId(`${id}-error`)
              .getByText(`${name} error`, { exact: true }),
          ),
          `${theme}: ${name}'s label in error`,
        )
        .toBe(role.error);
    }
  });
}
