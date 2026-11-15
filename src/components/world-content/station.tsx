import type { ReactNode } from "react";
import type { StationKind } from "@/components/world/layout";

/**
 * One station panel inside a room. In the 3D world it opens when its station
 * is selected; in the readable layout every panel is shown in order.
 */
export function Station({
  id,
  title,
  close,
  children,
}: {
  id: StationKind;
  title: string;
  /** The close control (a link, so it also works as navigation). */
  close: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={`station-${id}`}
      className="station-panel"
      data-station-panel={id}
      tabIndex={-1}
      aria-labelledby={`station-${id}-title`}
    >
      <div className="station-head">
        <h2 id={`station-${id}-title`} className="station-title">
          {title}
        </h2>
        {close}
      </div>
      <div className="station-body">{children}</div>
    </section>
  );
}
