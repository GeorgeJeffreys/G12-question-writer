import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Icon } from "@/components/Icon";
import { Conversation, type ConvMessage } from "@/components/Conversation";
import { uploadSubmission } from "@/app/freelancer/actions";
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
};

export default async function FreelancerItemDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: itemData } = await supabase
    .from("items")
    .select("id, title, question_type, difficulty_band, status, spec, skill:skills(name)")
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

  const { data: reviewData } = await supabase
    .from("reviews")
    .select("*")
    .in("submission_id", subs.map((s) => s.id))
    .order("created_at", { ascending: false });
  const reviews = (reviewData ?? []) as Review[];
  const latestReturned = reviews.find((r) => r.decision === "returned");

  const { data: messageData } = await supabase
    .from("messages")
    .select("*")
    .eq("item_id", id)
    .order("created_at", { ascending: true });
  // Only the admin and this freelancer can post (RLS), so any message that
  // isn't "you" is from the coordinator (whose profile RLS hides anyway).
  const messages: ConvMessage[] = (messageData ?? []).map((m) => {
    const you = m.sender_id === user?.id;
    return {
      id: m.id,
      name: you ? "You" : "Coordinator",
      role: you ? "writer" : "admin",
      you,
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

  const signedByPath = new Map<string, string>();
  if (subs.length > 0) {
    const { data: signed } = await supabase.storage
      .from("submissions")
      .createSignedUrls(subs.map((s) => s.file_path), 60);
    for (const s of signed ?? []) {
      if (s.signedUrl && s.path) signedByPath.set(s.path, s.signedUrl);
    }
  }

  const canUpload = item.status === "assigned" || item.status === "returned";

  const spec: [string, React.ReactNode][] = [
    ["Skill", <span className="mono text-wf-sm">{item.skill?.name ?? "—"}</span>],
    ["Question type", QUESTION_TYPE_LABELS[item.question_type]],
    ["Difficulty", DIFFICULTY_LABELS[item.difficulty_band]],
    ["Format accepted", "PDF or Word (.pdf, .doc, .docx)"],
  ];

  return (
    <>
      <PageHeader
        title={item.title}
        sub={QUESTION_TYPE_LABELS[item.question_type]}
        back={{ href: "/freelancer/items", label: "My items" }}
        actions={<StatusBadge status={item.status} />}
      />

      <div
        className="content"
        style={{ display: "grid", gridTemplateColumns: "1fr 332px", gap: 18, alignItems: "start" }}
      >
        {/* left: spec + conversation */}
        <div className="stack" style={{ gap: 16 }}>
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

          <Conversation
            messages={messages}
            itemId={item.id}
            redirectTo={`/freelancer/items/${item.id}`}
            meName={meName}
          />
        </div>

        {/* right: returned comment + re-upload + attempts */}
        <div className="stack" style={{ gap: 16 }}>
          {item.status === "returned" && latestReturned && (
            <div className="callout">
              <div className="callout__hd">
                <Icon name="cmt" />
                Returned by coordinator — please revise
              </div>
              <div className="callout__body">
                {latestReturned.comments || "Please revise and re-upload."}
              </div>
              <div className="callout__meta">
                Coordinator · {shortDate(latestReturned.created_at)}
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel__hd">
              <h3>{item.status === "returned" ? "Re-upload" : "Upload"}</h3>
            </div>
            <div className="panel__bd">
              {error && (
                <div className="callout mb-3">
                  <div className="callout__body">{error}</div>
                </div>
              )}

              {item.status === "approved" ? (
                <p className="text-wf-base" style={{ color: "#2c7748" }}>
                  This item has been approved. Nothing more to do.
                </p>
              ) : item.status === "submitted" ? (
                <p className="text-wf-base" style={{ color: "#97600f" }}>
                  Submitted — awaiting coordinator review.
                </p>
              ) : canUpload ? (
                <form action={uploadSubmission} className="dropzone">
                  <Icon name="down" className="dropzone__ic" />
                  <div className="dropzone__t">
                    {item.status === "returned"
                      ? "Upload a revised file"
                      : "Upload your submission"}
                  </div>
                  <div className="dropzone__s">PDF or Word document · up to 20 MB</div>
                  <input type="hidden" name="item_id" value={item.id} />
                  <input
                    type="file"
                    name="file"
                    accept=".pdf,.doc,.docx"
                    required
                    className="mt-2 text-wf-sm"
                  />
                  <button type="submit" className="btn btn--primary btn--sm" style={{ marginTop: 4 }}>
                    <Icon name="file" />
                    Upload {subs.length > 0 ? "new version" : "submission"}
                  </button>
                </form>
              ) : (
                <p className="faint text-wf-base">Not open for upload.</p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__hd">
              <h3>Your attempts</h3>
              <div className="panel__sp" />
              <span className="faint text-wf-sm">{subs.length}</span>
            </div>
            <div className="panel__bd" style={{ paddingTop: 4, paddingBottom: 4 }}>
              {subs.length === 0 ? (
                <p className="faint text-wf-base">No submissions yet.</p>
              ) : (
                <div className="stack">
                  {subs.map((s) => {
                    const url = signedByPath.get(s.file_path);
                    return (
                      <div className="ver" key={s.id}>
                        <div className="ver__ic">
                          <Icon name="file" />
                        </div>
                        <div className="ver__main">
                          <div className="ver__name">{s.file_name}</div>
                          <div className="ver__meta">
                            You · v{s.version} · {dateTime(s.submitted_at)}
                          </div>
                        </div>
                        {url && (
                          <a href={url} target="_blank" rel="noreferrer" className="tlink">
                            <Icon name="down" />
                          </a>
                        )}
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
