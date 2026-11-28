import NextImage, { type ImageProps } from "next/image";

export default function AppImage(props: ImageProps) {
  return <NextImage {...props} />;
}