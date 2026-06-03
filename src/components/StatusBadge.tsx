import { ItemStatus, STATUS_LABELS } from "@/lib/supabase/types";

// Status pill with a leading dot, per the design system.
export function StatusBadge({ status }: { status: ItemStatus }) {
  return (
    <span className={`pill pill--${status}`}>
      <span className="pill__dot" />
      {STATUS_LABELS[status]}
    </span>
  );
}
