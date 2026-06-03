// Geometric stroke icon set, ported from the design handoff (primitives.jsx).
const PATHS = {
  list: "M3 4h10M3 8h10M3 12h10",
  grid: "M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z",
  bank: "M2 6l6-3 6 3M3 6v7M13 6v7M6 6v7M10 6v7M2 13h12",
  users:
    "M6 8a2.4 2.4 0 100-4.8A2.4 2.4 0 006 8zM2 13c0-2 1.8-3.2 4-3.2s4 1.2 4 3.2M11 9.2c1.4.3 2.4 1.3 2.4 2.8",
  plus: "M8 3v10M3 8h10",
  search: "M7 12A5 5 0 107 2a5 5 0 000 10zM11 11l3 3",
  down: "M8 3v8M4.5 7.5L8 11l3.5-3.5M3 13h10",
  chevD: "M4 6l4 4 4-4",
  chevR: "M6 4l4 4-4 4",
  back: "M9 4L5 8l4 4",
  check: "M3 8.5L6.5 12 13 4.5",
  file: "M4 2h5l3 3v9H4zM9 2v3h3",
  cmt: "M3 4h10v7H8l-3 2.5V11H3z",
  filter: "M2 4h12M4.5 8h7M7 12h2",
  bell: "M8 2.5a3.2 3.2 0 013.2 3.2c0 3.5 1.3 4.3 1.3 4.3H3.5s1.3-.8 1.3-4.3A3.2 3.2 0 018 2.5zM6.6 12.6a1.5 1.5 0 002.8 0",
  ext: "M9 3h4v4M13 3L7.5 8.5M11 9v4H3V5h4",
  clock: "M8 2.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM8 5v3.2l2 1.3",
  send: "M2.5 8h9M8 4.5L11.5 8 8 11.5",
  edit: "M11 2.5l2.5 2.5L6 13H3.5V10.5zM10 3.5l2.5 2.5",
  trash: "M3 4h10M6 4V2.5h4V4M4.5 4l.5 9h6l.5-9",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  className,
  size,
}: {
  name: IconName;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
