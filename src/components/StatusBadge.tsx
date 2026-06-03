import { ItemStatus, STATUS_LABELS } from "@/lib/supabase/types";

const STYLES: Record<ItemStatus, string> = {
  draft: "bg-gray-100 text-gray-700",
  assigned: "bg-blue-100 text-blue-700",
  submitted: "bg-amber-100 text-amber-800",
  returned: "bg-red-100 text-red-700",
  approved: "bg-green-100 text-green-700",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
