import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_TURKISH,
  OnScreenKeyboard,
} from "./OnScreenKeyboard";
import { Input } from "../Input/Input";
import { SearchBar } from "../SearchBar/SearchBar";
import { Stack } from "../Stack/Stack";
import { Surface } from "../Surface/Surface";
import { Text } from "../Text/Text";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";

const meta: Meta<typeof OnScreenKeyboard> = {
  id: "core-inputs-onscreenkeyboard",
  title: "Core/Inputs/OnScreenKeyboard",
  component: OnScreenKeyboard,
};

export default meta;
type Story = StoryObj<typeof OnScreenKeyboard>;

const Kiosk = ({ children }: { children: React.ReactNode }) => (
  <Surface className="rounded-panel p-3" style={{ width: "min(40rem, 100%)" }}>
    <Stack gap={3}>{children}</Stack>
  </Surface>
);

/**
 * Under a kiosk's search. Its language key goes from English to German, then
 * to Arabic.
 */
export const Default: Story = {
  render: function Default() {
    const field = React.useRef<HTMLInputElement>(null);
    const [query, setQuery] = React.useState("gate");
    return (
      <Kiosk>
        <SearchBar
          ref={field}
          variant="inline"
          inputMode="none"
          placeholder="Search for a place"
          value={query}
          onChange={setQuery}
        />
        <OnScreenKeyboard
          target={field}
          layouts={[
            ON_SCREEN_KEYBOARD_ENGLISH,
            ON_SCREEN_KEYBOARD_GERMAN,
            ON_SCREEN_KEYBOARD_ARABIC,
          ]}
        />
      </Kiosk>
    );
  },
};

/**
 * One alphabet, so there is no language key, and every word in the page's
 * language. Enter sends the form.
 */
export const OneAlphabet: Story = {
  render: function OneAlphabet() {
    const field = React.useRef<HTMLInputElement>(null);
    const [sent, setSent] = React.useState("");
    return (
      <Kiosk>
        <form
          lang="tr"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(field.current!.value);
          }}
        >
          <Input
            ref={field}
            label="Kapı"
            inputMode="none"
            autoComplete="off"
            defaultValue="B1"
          />
        </form>
        <OnScreenKeyboard
          lang="tr"
          target={field}
          layouts={[ON_SCREEN_KEYBOARD_TURKISH]}
          enterLabel="Git"
          labels={{
            keyboard: "Klavye",
            delete: "Sil",
            space: "Boşluk",
            numbersName: "Sayılar ve işaretler",
            lettersName: "Harfler",
          }}
        />
        <Text size="sm" role="status">
          {sent && `Kapı: ${sent}`}
        </Text>
      </Kiosk>
    );
  },
};

/**
 * In a right-to-left interface its keys stand where a real keyboard has them,
 * and the field runs its own way.
 */
export const RightToLeft: Story = {
  render: function RightToLeft(_args, { globals }) {
    const field = React.useRef<HTMLInputElement>(null);
    const [query, setQuery] = React.useState("بوابة");
    return (
      <ThemeProvider
        dir="rtl"
        theme={globals.theme === "dark" ? "dark" : "light"}
      >
        <Kiosk>
          <SearchBar
            ref={field}
            variant="inline"
            inputMode="none"
            placeholder="ابحث عن مكان"
            clearLabel="مسح البحث"
            value={query}
            onChange={setQuery}
          />
          <OnScreenKeyboard
            target={field}
            layouts={[ON_SCREEN_KEYBOARD_ARABIC, ON_SCREEN_KEYBOARD_ENGLISH]}
            enterLabel="بحث"
            labels={{
              keyboard: "لوحة المفاتيح",
              delete: "حذف",
              space: "مسافة",
              numbersName: "أرقام ورموز",
              letters: "أ ب ج",
              lettersName: "حروف",
              nextLayout: (label) => `لغة لوحة المفاتيح، التالية: ${label}`,
            }}
          />
        </Kiosk>
      </ThemeProvider>
    );
  },
};
