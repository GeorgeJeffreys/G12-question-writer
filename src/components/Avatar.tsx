// Initials avatar. Falls back to a dash when there's no name (unassigned).
function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("");
}

export function Avatar({ name }: { name: string }) {
  return <span className="avatar">{initials(name) || "?"}</span>;
}

export function Assignee({ name }: { name?: string | null }) {
  if (!name) return <span className="dash">—</span>;
  return (
    <span className="assignee">
      <Avatar name={name} />
      <span>{name}</span>
    </span>
  );
}
