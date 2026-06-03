import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import type { ItemStatus } from "@/lib/supabase/types";

// Writers roster: each freelancer with a breakdown of their assigned work.
// No mock existed for this screen; it follows the design's table system and
// reuses data the admin can already read (profiles + items).
export default async function WritersPage() {
  const supabase = await createClient();

  const [{ data: writers }, { data: items }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "freelancer")
      .order("full_name"),
    supabase.from("items").select("assigned_freelancer_id, status"),
  ]);

  // Tally each writer's items by status.
  const tally = new Map<string, Record<ItemStatus, number>>();
  const blank = (): Record<ItemStatus, number> => ({
    draft: 0,
    assigned: 0,
    submitted: 0,
    returned: 0,
    approved: 0,
  });
  for (const it of items ?? []) {
    const who = it.assigned_freelancer_id;
    if (!who) continue;
    if (!tally.has(who)) tally.set(who, blank());
    tally.get(who)![it.status as ItemStatus] += 1;
  }

  const rows = (writers ?? []).map((w) => ({
    ...w,
    counts: tally.get(w.id) ?? blank(),
  }));

  return (
    <>
      <PageHeader title="Writers" sub={`${rows.length} question writers`} />

      <div className="content">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: "40%" }}>Writer</th>
                <th className="num">Assigned</th>
                <th className="num">In review</th>
                <th className="num">Returned</th>
                <th className="num">Approved</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="faint" style={{ textAlign: "center", padding: 32 }}>
                    No writers yet.
                  </td>
                </tr>
              )}
              {rows.map((w) => (
                <tr key={w.id}>
                  <td>
                    <span className="assignee">
                      <Avatar name={w.full_name || w.email} />
                      <span className="stack">
                        <Link href={`/admin/items?assignee=${w.id}`} className="cell-title">
                          {w.full_name || "—"}
                        </Link>
                        <span className="cell-sub">{w.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="num muted">{w.counts.assigned}</td>
                  <td className="num muted">{w.counts.submitted}</td>
                  <td className="num muted">{w.counts.returned}</td>
                  <td className="num muted">{w.counts.approved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
