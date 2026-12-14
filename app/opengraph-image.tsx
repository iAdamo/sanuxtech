import { ogImage, OG_SIZE } from "@/lib/og";

export const alt = "Sanux makes products.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: "Sanux makes products.",
    subtitle: "A studio in Lagos with a growing family of products, each with its own name and home on the web.",
    footer: "Sanux Technologies Ltd",
  });
}
