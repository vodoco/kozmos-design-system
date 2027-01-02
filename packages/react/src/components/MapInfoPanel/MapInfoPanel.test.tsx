import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { AdaptiveMapShell } from "../AdaptiveMapShell/AdaptiveMapShell";
import { MapInfoPanel } from "./MapInfoPanel";
import { safeHref } from "../../utils/safe-href";
import { MapInfo } from "./MapInfo";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";

afterEach(cleanup);
const content = {
  title: "About this map",
  introduction: "Find your way through Terminal 2.",
  faqs: [
    {
      id: "help",
      question: "Where can I get help?",
      answer: "Visit the information desk.",
    },
  ],
  credits: [{ id: "owner", label: "Indoor data © Example" }],
  links: [
    { id: "privacy", label: "Privacy", href: "https://example.com/privacy" },
  ],
  versions: [{ id: "sdk", label: "SDK version", value: "10.11.0" }],
};
describe("MapInfoPanel", () => {
  it("renders host-supplied content and explicit version labels", () => {
    render(<MapInfoPanel content={content} onClose={() => {}} />);
    expect(
      screen.getByRole("heading", { name: content.title }),
    ).toBeInTheDocument();
    expect(screen.getByText("Indoor data © Example")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "https://example.com/privacy",
    );
    expect(screen.getByText("SDK version: 10.11.0")).toBeInTheDocument();
  });
  it("opens and closes a FAQ using the shared accordion", () => {
    render(<MapInfoPanel content={content} onClose={() => {}} />);
    const question = screen.getByRole("button", {
      name: content.faqs[0].question,
    });
    expect(question).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(question);
    expect(question).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(content.faqs[0].answer)).toBeVisible();
    fireEvent.click(question);
    expect(question).toHaveAttribute("aria-expanded", "false");
  });
  it("localizes controls, omits empty sections, and calls close once", () => {
    const close = vi.fn();
    render(
      <MapInfoPanel
        content={{ title: "Information" }}
        onClose={close}
        closeLabel="Fermer"
      />,
    );
    expect(
      screen.queryByText("Frequently asked questions"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Copyright")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(close).toHaveBeenCalledOnce();
  });
  it("renders untrusted markup as text and unsafe destinations as non-links", () => {
    render(
      <MapInfoPanel
        content={{
          title: "<script>bad()</script>",
          links: [{ id: "bad", label: "Bad", href: "javascript:bad()" }],
        }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByRole("heading")).toHaveTextContent(
      "<script>bad()</script>",
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Bad")).toBeInTheDocument();
  });
  it("allows web/contact links but rejects credentials, relative URLs and unsafe schemes", () => {
    for (const href of [
      "https://example.com",
      "http://example.com",
      "mailto:support@example.com",
      "tel:+4412345678",
    ])
      expect(safeHref(href, { contact: true })).toBe(href);
    for (const href of [
      "/relative",
      "javascript:alert(1)",
      "data:text/html,bad",
      "https://user:secret@example.com",
      "mailto:",
      "tel:",
    ])
      expect(safeHref(href, { contact: true })).toBeUndefined();
  });
  it("is a region named by its heading on its own", () => {
    render(<MapInfoPanel content={content} onClose={() => {}} />);
    expect(
      screen.getByRole("region", { name: content.title }),
    ).toBeInTheDocument();
  });
});

describe("MapInfo", () => {
  it("hands its button to the shell inside it, under what the product put in that corner", async () => {
    const mounted = vi.fn();
    const Exit = () => {
      React.useEffect(() => mounted(), []);
      return <button type="button">Exit Main Mall</button>;
    };
    const Page = ({ available = true }: { available?: boolean }) => {
      const [open, setOpen] = React.useState(false);
      return (
        <MapInfo
          open={open}
          onOpenChange={setOpen}
          content={content}
          available={available}
          triggerPlacement="shell"
        >
          <AdaptiveMapShell map={<div />} controlsTopEnd={<Exit />} />
        </MapInfo>
      );
    };
    const { rerender, container } = render(<Page />);
    const corner = within(
      container.querySelector<HTMLElement>(
        '[aria-label="Map top corner controls"]',
      )!,
    );
    const names = () =>
      corner
        .getAllByRole("button", { hidden: true })
        .map((each) => each.getAttribute("aria-label") ?? each.textContent);
    expect(names()).toEqual(["Exit Main Mall", "Information"]);
    expect(container.querySelector(".kozmos-map-info-trigger")).toBeNull();

    // jsdom gives the shell no room, so its corners are not drawn to a reader.
    const button = corner.getByLabelText("Information");
    fireEvent.click(button);
    expect(
      screen.getByRole("dialog", { name: content.title }),
    ).toBeInTheDocument();
    // It keeps its place, unseen, so nothing round it moves.
    expect(button.parentElement).toHaveStyle({ visibility: "hidden" });
    fireEvent.click(screen.getByRole("button", { name: "Close information" }));
    expect(button.parentElement!.style.visibility).toBe("");
    await waitFor(() => expect(button).toHaveFocus());

    // Without the information the corner is the product's alone, kept as it was.
    rerender(<Page available={false} />);
    expect(names()).toEqual(["Exit Main Mall"]);
    expect(mounted).toHaveBeenCalledTimes(1);
  });

  it("names its dialog once, by the panel's visible heading", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <MapInfo open onOpenChange={() => {}} content={content}>
        <div>Map</div>
      </MapInfo>,
    );
    const dialog = screen.getByRole("dialog", { name: content.title });
    const heading = within(dialog).getByRole("heading", {
      name: content.title,
    });
    expect(dialog).toHaveAttribute("aria-labelledby", heading.id);
    // No hidden copy of the title, and no second landmark with its name.
    expect(within(dialog).getAllByText(content.title)).toHaveLength(1);
    expect(within(dialog).queryByRole("region")).toBeNull();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  // An SDK part keeps the SDK's touch geometry in a compact page (decision
  // 89): the map it hosts and the dialog it opens are touch.
  it("stays touch inside a compact page, its dialog too", () => {
    render(
      <ThemeProvider density="compact">
        <MapInfo open onOpenChange={() => {}} content={content}>
          <div data-testid="map">Map</div>
        </MapInfo>
      </ThemeProvider>,
    );
    const density = (element: Element) =>
      element
        .closest("[data-kozmos-density]")
        ?.getAttribute("data-kozmos-density");
    expect(density(screen.getByTestId("map"))).toBe("touch");
    expect(density(screen.getByRole("dialog", { name: content.title }))).toBe(
      "touch",
    );
  });

  it("is a kiosk's in a kiosk, its dialog and what the product put in it too", () => {
    render(
      <ThemeProvider density="kiosk">
        <MapInfo
          open
          onOpenChange={() => {}}
          content={content}
          extra={<p>Take it with you</p>}
        >
          <div data-testid="map">Map</div>
        </MapInfo>
      </ThemeProvider>,
    );
    const dialog = screen.getByRole("dialog", { name: content.title });
    expect(dialog.closest("[data-kozmos-density]")).toHaveAttribute(
      "data-kozmos-density",
      "kiosk",
    );
    expect(dialog).toContainElement(screen.getByText("Take it with you"));
  });
});
