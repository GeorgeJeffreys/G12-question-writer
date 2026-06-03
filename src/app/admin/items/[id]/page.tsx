import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Assignee } from "@/components/Avatar";
import { Icon } from "@/components/Icon";
import { SubmissionViewer } from "@/components/SubmissionViewer";
import { Conversation, type ConvMessage } from "@/components/Conversation";
import { deleteItem, reviewSubmission } from "@/app/admin/actions";
import { shortDate, dateTime } from "@/lib/format";
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  type DifficultyBand,
  type ItemStatus,
  type QuestionType,
  type Review,
  type Submission,
} from "@/lib/supabase/types";

type ItemDetail = {
  id: string;
  title: string;
  question_type: QuestionType;
  difficulty_band: DifficultyBand;
  status: ItemStatus;
  spec: string;
  skill: { name: string } | null;
  assignee: { full_name: string; email: string } | null;
};

export default async function AdminItemDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: itemData } = await supabase
    .from("items")
    .select(
      "id, title, question_type, difficulty_band, status, spec, skill:skills(name), assignee:profiles!assigned_freelancer_id(full_name, email)",
    )
    .eq("id", id)
    .single();

  if (!itemData) notFound();
  const item = itemData as unknown as ItemDetail;

  const { data: submissions } = await supabase
    .from("submissions")
    .select("*")
    .eq("item_id", id)
    .order("version", { ascending: false });
  const subs = (submissions ?? []) as Submission[];
  const latest = subs[0];

  const { data: reviewData } = await supabase
    .from("reviews")
    .select("*, reviewer:profiles!reviewer_id(full_name, email)")
    .in("submission_id", subs.map((s) => s.id))
    .order("created_at", { ascending: false });
  const reviews = (reviewData ?? []) as (Review & {
    reviewer: { full_name: string; email: string } | null;
  })[];

  const { data: messageData } = await supabase
    .from("messages")
    .select("*, sender:profiles!sender_id(full_name, email, role)")
    .eq("item_id", id)
    .order("created_at", { ascending: true });
  const messages: ConvMessage[] = (messageData ?? []).map((m) => {
    const sender = (m as { sender: { full_name: string; email: string; role: string } | null }).sender;
    return {
      id: m.id,
      name: sender?.full_name || sender?.email || "Unknown",
      role: sender?.role === "admin" ? "admin" : "writer",
      you: m.sender_id === user?.id,
      time: shortDate(m.created_at),
      body: m.body,
    };
  });

  const { data: meProfile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user?.id ?? "")
    .single();
  const meName = meProfile?.full_name || meProfile?.email || "You";

  // Signed URLs for previews/downloads (admin can read all under RLS).
  const signedByPath = new Map<string, string>();
  if (subs.length > 0) {
    const { data: signed } = await supabase.storage
      .from("submissions")
      .createSignedUrls(subs.map((s) => s.file_path), 60);
    for (const s of signed ?? []) {
      if (s.signedUrl && s.path) signedByPath.set(s.path, s.signedUrl);
    }
  }
  const latestUrl = latest ? signedByPath.get(latest.file_path) : undefined;

  // Combined version timeline (submissions + review outcomes), newest first.
  type TL =
    | { kind: "file"; time: string; sub: Submission }
    | { kind: "review"; time: string; review: (typeof reviews)[number] };
  const timeline: TL[] = [
    ...subs.map((s) => ({ kind: "file" as const, time: s.submitted_at, sub: s })),
    ...reviews.map((r) => ({ kind: "review" as const, time: r.created_at, review: r })),
  ].sort((a, b) => (a.time < b.time ? 1 : -1));

  const canReview = item.status === "submitted";

  const spec: [string, React.ReactNode][] = [
    ["Skill", <span className="mono text-wf-sm">{item.skill?.name ?? "—"}</span>],
    ["Question type", QUESTION_TYPE_LABELS[item.question_type]],
    ["Difficulty", DIFFICULTY_LABELS[item.difficulty_band]],
    [
      "Assignee",
      <Assignee name={item.assignee?.full_name || item.assignee?.email} />,
    ],
  ];

  return (
    <>
      <PageHeader
        title={item.title}
        sub={QUESTION_TYPE_LABELS[item.question_type]}
        back={{ href: "/admin/items", label: "Items" }}
        actions={
          <>
            <StatusBadge status={item.status} />
            <a href={`/admin/items/${item.id}/edit`} className="btn btn--sm">
              <Icon name="edit" />
              Edit
            </a>
            <form action={deleteItem}>
              <input type="hidden" name="id" value={item.id} />
              <button type="submit" className="btn btn--sm btn--danger">
                <Icon name="trash" />
                Delete
              </button>
            </form>
          </>
        }
      />

      <div
        className="content"
        style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 18, alignItems: "start" }}
      >
        {/* left column */}
        <div className="stack" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel__hd">
              <h3>Current submission</h3>
              {latest && (
                <span className="pill pill--submitted" style={{ marginLeft: 2 }}>
                  <span className="pill__dot" />v{latest.version}
                </span>
              )}
              <div className="panel__sp" />
              {latestUrl && (
                <a href={latestUrl} target="_blank" rel="noreferrer" className="btn btn--sm">
                  <Icon name="down" />
                  Download
                </a>
              )}
            </div>
            <div className="panel__bd">
              {latest ? (
                <SubmissionViewer url={latestUrl} fileName={latest.file_name} height={320} />
              ) : (
                <p className="faint text-wf-base">No submission yet.</p>
              )}
            </div>
          </div>

          <Conversation
            messages={messages}
            itemId={item.id}
            redirectTo={`/admin/items/${item.id}`}
            meName={meName}
          />
        </div>

        {/* right column */}
        <div className="stack" style={{ gap: 16 }}>
          {canReview && latest && (
            <div className="panel">
              <div className="panel__hd">
                <h3>Decision</h3>
              </div>
              <div className="panel__bd stack" style={{ gap: 10 }}>
                <form action={reviewSubmission} className="stack" style={{ gap: 10 }}>
                  <input type="hidden" name="submission_id" value={latest.id} />
                  <input type="hidden" name="item_id" value={item.id} />
                  <textarea
                    name="comments"
                    rows={3}
                    placeholder="Comments (required when returning)…"
                    className="field field--area"
                  />
                  <button type="submit" name="decision" value="approved" className="btn btn--primary">
                    <Icon name="check" />
                    Approve
                  </button>
                  <button type="submit" name="decision" value="returned" className="btn btn--danger">
                    <Icon name="cmt" />
                    Return with comments
                  </button>
                </form>
                <p className="faint text-wf-sm" style={{ lineHeight: 1.5 }}>
                  Approving moves this item into the question bank. Returning sends your
                  comments back to {item.assignee?.full_name?.split(" ")[0] || "the writer"}.
                </p>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel__hd">
              <h3>Item spec</h3>
            </div>
            <div className="panel__bd" style={{ paddingTop: 6 }}>
              <div className="stack">
                {spec.map((r, i) => (
                  <div className="spec-row" key={i}>
                    <span className="spec-k">{r[0]}</span>
                    <span className="spec-v">{r[1]}</span>
                  </div>
                ))}
                <div className="spec-row" style={{ gridTemplateColumns: "1fr" }}>
                  <span className="spec-k">Guidance</span>
                  <span className="spec-v" style={{ lineHeight: 1.5 }}>
                    {item.spec || "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel__hd">
              <h3>Version history</h3>
              <div className="panel__sp" />
              <span className="faint text-wf-sm">{subs.length} versions</span>
            </div>
            <div className="panel__bd" style={{ paddingTop: 4, paddingBottom: 4 }}>
              {timeline.length === 0 ? (
                <p className="faint text-wf-base">Nothing yet.</p>
              ) : (
                <div className="stack">
                  {timeline.map((t, i) => {
                    if (t.kind === "file") {
                      const url = signedByPath.get(t.sub.file_path);
                      return (
                        <div className="ver" key={`f-${t.sub.id}`}>
                          <div className="ver__ic">
                            <Icon name="file" />
                          </div>
                          <div className="ver__main">
                            <div className="ver__name">{t.sub.file_name}</div>
                            <div className="ver__meta">
                              {item.assignee?.full_name || "Writer"} · {dateTime(t.sub.submitted_at)}
                            </div>
                          </div>
                          {t.sub.id === latest?.id && (
                            <span className="pill pill--submitted">
                              <span className="pill__dot" />v{t.sub.version}
                            </span>
                          )}
                          {url && (
                            <a href={url} target="_blank" rel="noreferrer" className="tlink">
                              <Icon name="down" />
                            </a>
                          )}
                        </div>
                      );
                    }
                    const r = t.review;
                    const who = r.reviewer?.full_name || r.reviewer?.email || "Coordinator";
                    return (
                      <div className="ver" key={`r-${r.id}`}>
                        <div className="ver__ic">
                          <Icon name={r.decision === "approved" ? "check" : "cmt"} />
                        </div>
                        <div className="ver__main">
                          <div className="ver__name">
                            {r.decision === "approved" ? "Approved" : "Returned"}
                            {r.comments ? ` — ${r.comments}` : ""}
                          </div>
                          <div className="ver__meta">
                            {who} · {shortDate(r.created_at)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
