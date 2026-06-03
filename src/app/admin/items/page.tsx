import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Assignee } from "@/components/Avatar";
import { Icon } from "@/components/Icon";
import { qs } from "@/lib/format";
import {
  DIFFICULTY_BANDS,
  DIFFICULTY_LABELS,
  QUESTION_TYPES,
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
  assignee: { full_name: string; email: string } | null;
};

const CARDS: { label: string; st: ItemStatus; dot: string }[] = [
  { label: "Draft", st: "draft", dot: "#9a9aa3" },
  { label: "Assigned", st: "assigned", dot: "#4f7bf0" },
  { label: "In review", st: "submitted", dot: "#e09a2e" },
  { label: "Approved", st: "approved", dot: "#3da968" },
];

export default async function AdminItemsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    type?: string;
    band?: string;
    assignee?: string;
    q?: string;
  }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: freelancers } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "freelancer")
    .order("full_name");

  // Status counts across all items (admin sees all under RLS).
  const { data: statusRows } = await supabase.from("items").select("status");
  const counts: Record<string, number> = {};
  for (const r of statusRows ?? []) counts[r.status] = (counts[r.status] ?? 0) + 1;
  const total = statusRows?.length ?? 0;

  let query = supabase
    .from("items")
    .select(
      "id, title, question_type, difficulty_band, status, skill:skills(name), assignee:profiles!assigned_freelancer_id(full_name, email)",
    )
    .order("created_at", { ascending: false });

  if (sp.status) query = query.eq("status", sp.status);
  if (sp.type) query = query.eq("question_type", sp.type);
  if (sp.band) query = query.eq("difficulty_band", sp.band);
  if (sp.assignee) query = query.eq("assigned_freelancer_id", sp.assignee);
  if (sp.q) query = query.ilike("title", `%${sp.q}%`);

  const { data } = await query;
  const items = (data ?? []) as unknown as Row[];

  return (
    <>
      <PageHeader
        title="Items"
        sub={`${total} items across the G12++ pipeline`}
        actions={
          <>
            <form method="get" className="search">
              <Icon name="search" />
              <input name="q" defaultValue={sp.q ?? ""} placeholder="Search items…" />
              {sp.status && <input type="hidden" name="status" value={sp.status} />}
              {sp.type && <input type="hidden" name="type" value={sp.type} />}
              {sp.band && <input type="hidden" name="band" value={sp.band} />}
              {sp.assignee && (
                <input type="hidden" name="assignee" value={sp.assignee} />
              )}
            </form>
            <Link href="/admin/items/new" className="btn btn--primary">
              <Icon name="plus" />
              New item
            </Link>
          </>
        }
      />

      <div className="content stack" style={{ gap: 18 }}>
        <div className="cards">
          {CARDS.map((c) => {
            const on = sp.status === c.st;
            const href =
              "/admin/items" +
              qs({
                ...sp,
                status: on ? undefined : c.st,
              });
            return (
              <Link
                key={c.st}
                href={href}
                className={"card card--btn" + (on ? " card--on" : "")}
              >
                <div className="card__lbl">
                  <span className="card__dot" style={{ background: c.dot }} />
                  {c.label}
                </div>
                <div className="card__val">{counts[c.st] ?? 0}</div>
              </Link>
            );
          })}
        </div>

        <form method="get" className="row" style={{ gap: 10 }}>
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <select name="type" defaultValue={sp.type ?? ""} className="select">
            <option value="">Type: any</option>
            {QUESTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <select name="band" defaultValue={sp.band ?? ""} className="select">
            <option value="">Band: any</option>
            {DIFFICULTY_BANDS.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </select>
          <select name="assignee" defaultValue={sp.assignee ?? ""} className="select">
            <option value="">Assignee: any</option>
            {(freelancers ?? []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.full_name || f.email}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn--sm">
            <Icon name="filter" />
            Apply
          </button>
          <div style={{ flex: 1 }} />
          {sp.status || sp.type || sp.band || sp.assignee || sp.q ? (
            <Link href="/admin/items" className="btn btn--ghost btn--sm">
              Clear ×
            </Link>
          ) : (
            <span className="faint text-wf-sm">{items.length} of {total} shown</span>
          )}
        </form>

        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: "40%" }}>Item</th>
                <th>Question type</th>
                <th>Difficulty band</th>
                <th>Assignee</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="faint" style={{ textAlign: "center", padding: 32 }}>
                    No items match.
                  </td>
                </tr>
              )}
              {items.map((it) => (
                <tr key={it.id}>
                  <td>
                    <Link href={`/admin/items/${it.id}`}>
                      <div className="cell-title">{it.title}</div>
                      <div className="cell-sub mono">{it.skill?.name ?? "—"}</div>
                    </Link>
                  </td>
                  <td className="muted">{QUESTION_TYPE_LABELS[it.question_type]}</td>
                  <td className="muted">{DIFFICULTY_LABELS[it.difficulty_band]}</td>
                  <td>
                    <Assignee
                      name={it.assignee?.full_name || it.assignee?.email}
                    />
                  </td>
                  <td>
                    <StatusBadge status={it.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
