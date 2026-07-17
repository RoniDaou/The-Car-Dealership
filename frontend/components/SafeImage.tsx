/** Runtime image wrapper for inventory URLs managed outside the Next.js build. */

"use client";

import type { ImgHTMLAttributes } from "react";

type SafeImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "alt"> & { alt: string };

export function SafeImage({ onError, alt, ...props }: SafeImageProps) {
  // Vehicle URLs are entered by staff at runtime, so a static next/image host list is not suitable here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} alt={alt} onError={(event) => {
    if (event.currentTarget.dataset.fallbackApplied !== "true") {
      event.currentTarget.dataset.fallbackApplied = "true";
      event.currentTarget.src = "/daou-fallback.svg";
    }
    onError?.(event);
  }} />;
}
