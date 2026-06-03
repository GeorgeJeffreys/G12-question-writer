import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import {
  DIFFICULTY_LABELS,
  ITEM_STATUSES,
  QUESTION_TYPE_LABELS,
  STATUS_LABELS,
  type DifficultyBand,
  type ItemStatus,
  type QuestionType,
} from "@/lib/supabase/types";

type Row = {
  id: string;
  title: string;
  question_type: QuestionType;
  difficulty_band: DifficultyBand;
  status: ItemStatus;
  skill: { name: string } | null;
  assignee: { full_name: string; email: string } | null;
};

export default async function AdminItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; assignee?: string }>;
}) {
  const { status, assignee } = await searchParams;
  const supabase = await createClient();

  const { data: freelancers } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "freelancer")
    .order("full_name");

  let query = supabase
    .from("items")
    .select(
      "id, title, question_type, difficulty_band, status, skill:skills(name), assignee:profiles!assigned_freelancer_id(full_name, email)",
    )
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (assignee) query = query.eq("assigned_freelancer_id", assignee);

  const { data } = await query;
  const items = (data ?? []) as unknown as Row[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Items</h1>
        <Link
          href="/admin/items/new"
          className="rounded bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700"
        >
          New item
        </Link>
      </div>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Status</label>
          <select
            name="status"
            defaultValue={status ?? ""}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            {ITEM_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Assignee</label>
          <select
            name="assignee"
            defaultValue={assignee ?? ""}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            {(freelancers ?? []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name || f.email}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
        >
          Filter
        </button>
        <Link
          href="/admin/items"
          className="px-2 py-1.5 text-sm text-gray-500 underline"
        >
          Reset
        </Link>
      </form>

      <div className="overflow-hidden rounded border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-4 py-2 font-medium">Title</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Assignee</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Skill</th>
              <th className="px-4 py-2 font-medium">Difficulty</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  No items match.
                </td>
              </tr>
            )}
            {items.map((it) => (
              <tr key={it.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link href={`/admin/items/${it.id}`} className="font-medium underline">
                    {it.title}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  <StatusBadge status={it.status} />
                </td>
                <td className="px-4 py-2 text-gray-600">
                  {it.assignee?.full_name || it.assignee?.email || "—"}
                </td>
                <td className="px-4 py-2 text-gray-600">
                  {QUESTION_TYPE_LABELS[it.question_type]}
                </td>
                <td className="px-4 py-2 text-gray-600">{it.skill?.name ?? "—"}</td>
                <td className="px-4 py-2 text-gray-600">
                  {DIFFICULTY_LABELS[it.difficulty_band]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
