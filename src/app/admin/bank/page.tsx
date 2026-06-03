import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { Icon } from "@/components/Icon";
import { fullDate } from "@/lib/format";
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
  item: { title: string } | null;
  skill: { name: string } | null;
};

export default async function QuestionBankPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; skill?: string; difficulty?: string }>;
}) {
  const { q, type, skill, difficulty } = await searchParams;
  const supabase = await createClient();

  const { data: skills } = await supabase.from("skills").select("*").order("name");

  let query = supabase
    .from("questions")
    .select(
      "id, question_type, difficulty_band, file_path, file_name, approved_at, item:items(title), skill:skills(name)",
    )
    .order("approved_at", { ascending: false });

  if (type) query = query.eq("question_type", type);
  if (skill) query = query.eq("skill_id", skill);
  if (difficulty) query = query.eq("difficulty_band", difficulty);

  const { data } = await query;
  let rows = (data ?? []) as unknown as BankRow[];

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
      .createSignedUrls(rows.map((r) => r.file_path), 60);
    for (const s of signed ?? []) {
      if (s.signedUrl && s.path) signedByPath.set(s.path, s.signedUrl);
    }
  }

  return (
    <>
      <PageHeader
        title="Question bank"
        sub={`${rows.length} approved questions · source for paper assembly`}
      />

      <div className="content stack" style={{ gap: 14 }}>
        <form method="get" className="row" style={{ gap: 10 }}>
          <div className="search" style={{ minWidth: 260 }}>
            <Icon name="search" />
            <input name="q" defaultValue={q ?? ""} placeholder="Search approved questions…" />
          </div>
          <select name="type" defaultValue={type ?? ""} className="select">
            <option value="">Question type</option>
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <select name="skill" defaultValue={skill ?? ""} className="select">
            <option value="">Skill</option>
            {(skills ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="difficulty" defaultValue={difficulty ?? ""} className="select">
            <option value="">Difficulty</option>
            {DIFFICULTY_BANDS.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn--sm">
            <Icon name="filter" />
            Apply
          </button>
          <div style={{ flex: 1 }} />
          <span className="faint text-wf-sm">{rows.length} results</span>
        </form>

        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: "38%" }}>Question</th>
                <th>Type</th>
                <th>Skill</th>
                <th>Band</th>
                <th>Approved</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="faint" style={{ textAlign: "center", padding: 32 }}>
                    No approved questions match.
                  </td>
                </tr>
              )}
              {rows.map((r) => {
                const url = signedByPath.get(r.file_path);
                return (
                  <tr key={r.id}>
                    <td>
                      <div className="cell-title">{r.item?.title ?? "—"}</div>
                      <div className="cell-sub mono">{r.file_name}</div>
                    </td>
                    <td className="muted">{QUESTION_TYPE_LABELS[r.question_type]}</td>
                    <td className="mono muted text-wf-sm">{r.skill?.name ?? "—"}</td>
                    <td className="muted">{DIFFICULTY_LABELS[r.difficulty_band]}</td>
                    <td className="muted">{fullDate(r.approved_at)}</td>
                    <td className="num">
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer" className="tlink">
                          <Icon name="down" />
                          Download
                        </a>
                      ) : (
                        <span className="faint">{r.file_name}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
