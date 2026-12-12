import figma from "@figma/code-connect";
import {
  UserLocationMarker,
  type UserLocationMarkerProps,
} from "./UserLocationMarker";

const userLocationMarkerUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8346";

// What the caller supplies, typed from the component's own props so the
// example type-checks against it; Code Connect renders the name as written.
declare const deviceHeading: UserLocationMarkerProps["heading"];

// heading is a bearing in degrees supplied by the location provider; it
// rotates the cone rather than adding a variant. A visible heading is
// UserLocationMarker's default; Hidden is showHeading={false}, written out:
// Code Connect writes nothing for a prop mapped to false.
figma.connect(UserLocationMarker, userLocationMarkerUrl, {
  variant: { Heading: "Visible" },
  example: () => <UserLocationMarker heading={deviceHeading} />,
});

figma.connect(UserLocationMarker, userLocationMarkerUrl, {
  variant: { Heading: "Hidden" },
  example: () => (
    <UserLocationMarker showHeading={false} heading={deviceHeading} />
  ),
});
