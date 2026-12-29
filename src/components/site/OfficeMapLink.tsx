import type { ReactNode } from "react";
import { officeMap } from "@/data/officeMap";

export function OfficeMapLink({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={officeMap.url}
      target="_blank"
      rel="noopener noreferrer"
      title="Open head office in Google Maps"
      className={`underline-offset-4 hover:underline ${className}`}
    >
      {children}
    </a>
  );
}
