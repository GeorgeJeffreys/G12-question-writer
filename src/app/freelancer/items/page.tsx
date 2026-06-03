import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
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
};

export default async function MyItemsPage() {
  const supabase = await createClient();

  // RLS (items_select_own) already limits this to the caller's assigned items.
  const { data } = await supabase
    .from("items")
    .select(
      "id, title, question_type, difficulty_band, status, skill:skills(name)",
    )
    .order("created_at", { ascending: false });

  const items = (data ?? []) as unknown as Row[];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">My items</h1>

      <div className="overflow-hidden rounded border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-4 py-2 font-medium">Title</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Skill</th>
              <th className="px-4 py-2 font-medium">Difficulty</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Nothing assigned to you yet.
                </td>
              </tr>
            )}
            {items.map((it) => (
              <tr key={it.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2">
                  <Link
                    href={`/freelancer/items/${it.id}`}
                    className="font-medium underline"
                  >
                    {it.title}
                  </Link>
                  {it.status === "returned" && (
                    <span className="ml-2 text-xs font-medium text-red-600">
                      needs changes
                    </span>
                  )}
                </td>
                <td className="px-4 py-2">
                  <StatusBadge status={it.status} />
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
