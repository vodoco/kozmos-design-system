import React from "react";
import { MarkerPin01 as MapPin } from "@kozmos-ds/icons";
import { destinationImageClasses } from "../recipes/destination-image";

/** Decorative destination context. The adjacent destination name carries its identity. */
export function DestinationImage({ src }: { src: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <span
      aria-hidden="true"
      data-destination-media={failed ? "fallback" : "image"}
      className={destinationImageClasses.frame}
    >
      {failed ? (
        <MapPin className={destinationImageClasses.fallback} />
      ) : (
        <img
          // An image that failed before React hydrated fired an error nothing
          // heard: it mounts complete, with no width.
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) setFailed(true);
          }}
          src={src}
          alt=""
          className={destinationImageClasses.image}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
