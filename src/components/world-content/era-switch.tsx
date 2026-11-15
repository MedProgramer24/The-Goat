"use client";

import { useSyncExternalStore } from "react";
import { world } from "@/components/world/store";

/**
 * Era switch for a two-era room (one club, two chapters). In the 3D world it
 * selects the era shown on the chapter board; in the readable layout the links
 * simply jump to each era's section.
 */
export function EraSwitch({
  label,
  eras,
}: {
  label: string;
  eras: { n: number; label: string }[];
}) {
  const era = useSyncExternalStore(
    world.subscribe,
    () => (world.get().view === "world" ? world.get().era : null),
    () => null,
  );
  return (
    <nav className="era-switch" aria-label={label}>
      <ul>
        {eras.map((e) => (
          <li key={e.n}>
            <a
              href={`#era-${e.n}`}
              data-era-link={e.n}
              aria-current={era === e.n ? "true" : undefined}
            >
              {e.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
