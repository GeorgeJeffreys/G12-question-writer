import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Icon } from "@/components/Icon";
import { shortDate, qs } from "@/lib/format";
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

const CARDS: { label: string; st: ItemStatus; dot: string }[] = [
  { label: "Assigned", st: "assigned", dot: "#4f7bf0" },
  { label: "In review", st: "submitted", dot: "#e09a2e" },
  { label: "Returned", st: "returned", dot: "#e0524d" },
  { label: "Approved", st: "approved", dot: "#3da968" },
];

const ACTION: Record<ItemStatus, string> = {
  draft: "Open",
  assigned: "Open & upload",
  submitted: "View",
  returned: "Re-upload",
  approved: "Download",
};

export default async function MyItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  // RLS limits this to the caller's assigned items.
  const { data } = await supabase
    .from("items")
    .select("id, title, question_type, difficulty_band, status, skill:skills(name)")
    .order("created_at", { ascending: false });
  const all = (data ?? []) as unknown as Row[];

  const counts: Record<string, number> = {};
  for (const it of all) counts[it.status] = (counts[it.status] ?? 0) + 1;

  // Latest returned comment per item (RLS: own reviews only).
  const { data: returnedReviews } = await supabase
    .from("reviews")
    .select("comments, created_at, submission:submissions!inner(item_id)")
    .eq("decision", "returned")
    .order("created_at", { ascending: false });
  const commentByItem = new Map<string, { comments: string; created_at: string }>();
  for (const r of returnedReviews ?? []) {
    const sub = (r as unknown as { submission: { item_id: string } | { item_id: string }[] })
      .submission;
    const itemId = Array.isArray(sub) ? sub[0]?.item_id : sub?.item_id;
    if (itemId && !commentByItem.has(itemId))
      commentByItem.set(itemId, { comments: r.comments, created_at: r.created_at });
  }

  const rows = sp.status ? all.filter((i) => i.status === sp.status) : all;

  return (
    <>
      <PageHeader title="My items" sub={`${all.length} items assigned to you`} />

      <div className="content stack" style={{ gap: 16 }}>
        <div className="cards">
          {CARDS.map((c) => {
            const on = sp.status === c.st;
            const href = "/freelancer/items" + qs({ status: on ? undefined : c.st });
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

        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: "42%" }}>Item</th>
                <th>Type</th>
                <th>Band</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="faint" style={{ textAlign: "center", padding: 32 }}>
                    Nothing here.
                  </td>
                </tr>
              )}
              {rows.map((it) => {
                const isRet = it.status === "returned";
                const comment = commentByItem.get(it.id);
                return (
                  <tr key={it.id}>
                    <td>
                      <Link href={`/freelancer/items/${it.id}`} className="cell-title">
                        {it.title}
                      </Link>
                      <div className="cell-sub mono">{it.skill?.name ?? "—"}</div>
                      {isRet && comment && (
                        <details className="mt-1.5">
                          <summary className="cmt-toggle cmt-toggle--ret list-none">
                            <Icon name="chevR" />
                            View comment
                          </summary>
                          <div className="callout" style={{ marginTop: 8 }}>
                            <div className="callout__hd">
                              <Icon name="cmt" />
                              Returned by coordinator
                            </div>
                            <div className="callout__body">{comment.comments}</div>
                            <div className="callout__meta">
                              Coordinator · {shortDate(comment.created_at)}
                            </div>
                          </div>
                        </details>
                      )}
                    </td>
                    <td className="muted">{QUESTION_TYPE_LABELS[it.question_type]}</td>
                    <td className="muted">{DIFFICULTY_LABELS[it.difficulty_band]}</td>
                    <td>
                      <StatusBadge status={it.status} />
                    </td>
                    <td className="num">
                      <Link
                        href={`/freelancer/items/${it.id}`}
                        className={"btn btn--sm" + (isRet ? " btn--primary" : "")}
                      >
                        {ACTION[it.status]}
                      </Link>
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
