import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  DIFFICULTY_BANDS,
  DIFFICULTY_LABELS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  type DifficultyBand,
  type QuestionType,
} from "@/lib/supabase/types";

type BankRow = {
  id: string;
  question_type: QuestionType;
  difficulty_band: DifficultyBand;
  file_path: string;
  file_name: string;
  approved_at: string;
  topic_tags: string[];
  item: { title: string } | null;
  skill: { name: string } | null;
};

export default async function QuestionBankPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    skill?: string;
    difficulty?: string;
  }>;
}) {
  const { q, type, skill, difficulty } = await searchParams;
  const supabase = await createClient();

  const { data: skills } = await supabase
    .from("skills")
    .select("*")
    .order("name");

  let query = supabase
    .from("questions")
    .select(
      "id, question_type, difficulty_band, file_path, file_name, approved_at, topic_tags, item:items(title), skill:skills(name)",
    )
    .order("approved_at", { ascending: false });

  if (type) query = query.eq("question_type", type);
  if (skill) query = query.eq("skill_id", skill);
  if (difficulty) query = query.eq("difficulty_band", difficulty);

  const { data } = await query;
  let rows = (data ?? []) as unknown as BankRow[];

  // Free-text filter on item title / skill name (small dataset — done in JS).
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.item?.title ?? "").toLowerCase().includes(needle) ||
        (r.skill?.name ?? "").toLowerCase().includes(needle),
    );
  }

  const signedByPath = new Map<string, string>();
  if (rows.length > 0) {
    const { data: signed } = await supabase.storage
      .from("submissions")
      .createSignedUrls(
        rows.map((r) => r.file_path),
        60,
      );
    for (const s of signed ?? []) {
      if (s.signedUrl && s.path) signedByPath.set(s.path, s.signedUrl);
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Question bank</h1>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Search</label>
          <input
            type="text"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Title or skill"
            className="rounded border border-gray-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Type</label>
          <select
            name="type"
            defaultValue={type ?? ""}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Skill</label>
          <select
            name="skill"
            defaultValue={skill ?? ""}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            {(skills ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Difficulty</label>
          <select
            name="difficulty"
            defaultValue={difficulty ?? ""}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            {DIFFICULTY_BANDS.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
        >
          Search
        </button>
        <Link href="/admin/bank" className="px-2 py-1.5 text-sm text-gray-500 underline">
          Reset
        </Link>
      </form>

      <div className="overflow-hidden rounded border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-4 py-2 font-medium">Title</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Skill</th>
              <th className="px-4 py-2 font-medium">Difficulty</th>
              <th className="px-4 py-2 font-medium">Approved</th>
              <th className="px-4 py-2 font-medium">File</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  No approved questions match.
                </td>
              </tr>
            )}
            {rows.map((r) => {
              const url = signedByPath.get(r.file_path);
              return (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="px-4 py-2 font-medium">{r.item?.title ?? "—"}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {QUESTION_TYPE_LABELS[r.question_type]}
                  </td>
                  <td className="px-4 py-2 text-gray-600">{r.skill?.name ?? "—"}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {DIFFICULTY_LABELS[r.difficulty_band]}
                  </td>
                  <td className="px-4 py-2 text-gray-500">
                    {new Date(r.approved_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2">
                    {url ? (
                      <a
                        href={url}
                        className="font-medium underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {r.file_name}
                      </a>
                    ) : (
                      <span className="text-gray-400">{r.file_name}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
