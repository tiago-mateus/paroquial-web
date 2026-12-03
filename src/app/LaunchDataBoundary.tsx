import { use, type ReactNode } from "react";
import { prepareLaunchData } from "./launchData";

export function LaunchDataBoundary({ tenant, children }: { tenant: string; children: ReactNode }) {
  const ready = prepareLaunchData(tenant);
  if (ready) use(ready);
  return children;
}
