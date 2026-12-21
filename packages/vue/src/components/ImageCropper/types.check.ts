/**
 * Compile-time only: each of ImageCropper's public types equals the shared
 * recipe's (`#kozmos-recipes`). vue-tsc fails here when they differ; nothing
 * here is exported or bundled.
 */
import type { ImageCropperFrame, ImageCropperPlace } from "#kozmos-recipes";
import type { KozmosImageCropperCrop, KozmosImageCropperStatus } from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type ImageCropperTypesMatchTheRecipe = [
  Expect<Equal<KozmosImageCropperCrop, ImageCropperFrame>>,
  Expect<Equal<KozmosImageCropperStatus, ImageCropperPlace>>,
];
