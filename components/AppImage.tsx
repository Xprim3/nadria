"use client";

import NextImage, { type ImageProps } from "next/image";
import { useState } from "react";

/** Drops broken remote storage images instead of breaking layout. */
export default function AppImage(props: ImageProps) {
  const { onError, ...rest } = props;
  const [failed, setFailed] = useState(false);

  if (failed || !rest.src) {
    return null;
  }

  return (
    <NextImage
      {...rest}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
    />
  );
}