"use client";

import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";

/**
 * The `<html>` element. A layout does not know which page it is drawn for, a
 * client component does, also while the page is being built. So the language is
 * right in the file a crawler reads and after every link that is followed.
 */
export function Document({
  languages,
  ...rest
}: ComponentProps<"html"> & {
  /** Addresses that are not in English, with their language. */
  languages: Record<string, string>;
}) {
  return <html {...rest} lang={languages[usePathname()] ?? "en"} />;
}
