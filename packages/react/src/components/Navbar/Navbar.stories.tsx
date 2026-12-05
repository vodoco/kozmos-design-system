import type { Meta, StoryObj } from "@storybook/react";
import { Navbar } from "./Navbar";
import { Button } from "../Button/Button";
import { NavigationItem } from "../NavigationItem/NavigationItem";
import { Sidebar } from "../Sidebar/Sidebar";
import {
  Bell01 as Bell,
  ChevronDown,
  Globe01 as Globe,
  HomeLine,
  Map01,
  User01 as User,
} from "@kozmos-ds/icons";

const meta: Meta<typeof Navbar> = {
  id: "navigation-navbar",
  title: "Core/Layout/Navbar",
  component: Navbar,
};

export default meta;
type Story = StoryObj<typeof Navbar>;

export const Default: Story = {
  render: () => (
    <Navbar
      logo={<div className="font-bold text-xl">Kozmos</div>}
      account={
        <Button variant="ghost" size="icon" aria-label="Account menu">
          <User className="h-5 w-5" />
        </Button>
      }
      navigation={
        <div className="flex items-center gap-2">
          <NavigationItem href="#" placement="top" selected>
            Overview
          </NavigationItem>
          <NavigationItem href="#" placement="top">
            Settings
          </NavigationItem>
        </div>
      }
    />
  ),
};

export const Contextual: Story = {
  render: () => (
    <Navbar
      account={
        <Button variant="ghost" size="icon" aria-label="Account menu">
          <User className="h-5 w-5" />
        </Button>
      }
      logo={<Globe className="h-7 w-7" />}
      primaryAction={<Button>Publish</Button>}
      // The context switcher is a ghost Button, so it shows a hover as
      // every Kozmos control does; it was a bare <button> (GAP-304).
      context={
        <Button variant="ghost" className="min-w-0 px-2">
          <span className="flex min-w-0 flex-col text-left">
            <span className="text-xs text-muted-foreground">Context</span>
            <span className="flex min-w-0 items-center gap-1 text-sm font-semibold text-primary">
              Workspace
              <ChevronDown className="h-4 w-4 shrink-0" />
            </span>
          </span>
        </Button>
      }
      utilities={
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-5 w-5" />
        </Button>
      }
      navigation={
        <div className="flex items-center gap-2">
          <NavigationItem href="#" placement="top" selected>
            Overview
          </NavigationItem>
          <NavigationItem href="#" placement="top">
            Explore
          </NavigationItem>
          <NavigationItem href="#" placement="top">
            Settings
          </NavigationItem>
        </div>
      }
    />
  ),
};

export const NarrowContainer: Story = {
  ...Contextual,
  decorators: [
    (Story) => (
      <div style={{ width: 280, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
};

// GAP-196: where the navigation sits in the bar. Pointr Cloud draws its
// main sections at the end, beside the account.
export const NavigationAlign: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["start", "center", "end"] as const).map((align) => (
        <Navbar
          key={align}
          navigationAlign={align}
          navigationLabel={`Main navigation, ${align}`}
          logo={<div className="font-bold text-xl">Kozmos</div>}
          account={
            <Button variant="ghost" size="icon" aria-label="Account menu">
              <User className="h-5 w-5" />
            </Button>
          }
          navigation={
            <div className="flex items-center gap-2">
              <NavigationItem href="#" placement="top" selected>
                Overview
              </NavigationItem>
              <NavigationItem href="#" placement="top">
                Explore
              </NavigationItem>
              <NavigationItem href="#" placement="top">
                Settings
              </NavigationItem>
            </div>
          }
        />
      ))}
    </div>
  ),
};

// GAP-208: over a Sidebar rail, the logo's column is the rail: the tile sits
// over the rail's items, and what follows starts past the rail. A rail under
// the bar shows it; the column has no edge of its own.
export const LogoInset: Story = {
  render: () => (
    <div>
      <Navbar
        logoInset
        navigationAlign="end"
        logo={
          <NavigationItem
            href="#"
            placement="top"
            content="icon-only"
            icon={<HomeLine className="h-5 w-5" />}
            aria-label="Home"
            selected
          />
        }
        navigation={
          <div className="flex items-center gap-2">
            <NavigationItem href="#" placement="top">
              Maps
            </NavigationItem>
            <NavigationItem href="#" placement="top">
              Settings
            </NavigationItem>
          </div>
        }
      />
      <div style={{ display: "flex", height: 200 }}>
        <Sidebar
          inset="flush"
          variant="rail"
          navigation={
            <NavigationItem
              href="#"
              placement="rail"
              content="icon-label"
              icon={<Map01 className="h-5 w-5" />}
              selected
            >
              Map
            </NavigationItem>
          }
        />
      </div>
    </div>
  ),
};
