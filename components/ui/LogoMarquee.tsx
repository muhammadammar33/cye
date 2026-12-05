import type { CSSProperties, ReactNode } from "react";

/**
 * A row that scrolls sideways without end. Short lists are repeated so the row is always full; the copy used for the
 * seamless loop is hidden from screen readers. `speed` is roughly seconds per item.
 */
export function LogoMarquee<T>({
  items,
  render,
  minItems = 10,
  speed = 3.2,
  reverse = false,
  gap = "1rem",
  label,
}: {
  items: T[];
  render: (item: T, index: number) => ReactNode;
  minItems?: number;
  speed?: number;
  reverse?: boolean;
  gap?: string;
  label: string;
}) {
  if (!items.length) return null;
  const repeat = Math.max(1, Math.ceil(minItems / items.length));
  const set = Array.from({ length: repeat }, () => items).flat();
  const style = { "--marquee-duration": `${Math.round(set.length * speed)}s`, "--marquee-direction": reverse ? "reverse" : "normal" } as CSSProperties;
  const group = (hidden: boolean) => (
    <div className="flex shrink-0" style={{ gap, paddingRight: gap }} aria-hidden={hidden || undefined}>
      {set.map((item, i) => (
        // Repeated logos after the first pass are decorative.
        <div key={i} aria-hidden={hidden || i >= items.length || undefined}>
          {render(item, i)}
        </div>
      ))}
    </div>
  );
  return (
    <div className="cye-marquee py-2" role="region" aria-label={label}>
      <div className="cye-marquee-track" style={style}>
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}
