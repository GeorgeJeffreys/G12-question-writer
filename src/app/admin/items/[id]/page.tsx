import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { deleteItem, reviewSubmission } from "@/app/admin/actions";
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

  // Reviews across all versions, newest first, to show the comment trail.
  const { data: reviewData } = await supabase
    .from("reviews")
    .select("*")
    .in(
      "submission_id",
      subs.map((s) => s.id),
    )
    .order("created_at", { ascending: false });
  const reviews = (reviewData ?? []) as Review[];
  const reviewsBySubmission = new Map<string, Review[]>();
  for (const r of reviews) {
    const arr = reviewsBySubmission.get(r.submission_id) ?? [];
    arr.push(r);
    reviewsBySubmission.set(r.submission_id, arr);
  }

  // Short-lived signed URLs (private bucket), generated under the admin session.
  const signedByPath = new Map<string, string>();
  if (subs.length > 0) {
    const { data: signed } = await supabase.storage
      .from("submissions")
      .createSignedUrls(
        subs.map((s) => s.file_path),
        60,
      );
    for (const s of signed ?? []) {
      if (s.signedUrl && s.path) signedByPath.set(s.path, s.signedUrl);
    }
  }

  const canReview = item.status === "submitted";

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-2xl font-semibold">{item.title}</h1>
            <StatusBadge status={item.status} />
          </div>
          <p className="text-sm text-gray-500">
            {QUESTION_TYPE_LABELS[item.question_type]} ·{" "}
            {DIFFICULTY_LABELS[item.difficulty_band]} ·{" "}
            {item.skill?.name ?? "no skill"} · assigned to{" "}
            {item.assignee?.full_name || item.assignee?.email || "nobody"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/admin/items/${item.id}/edit`}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          >
            Edit
          </Link>
          <form action={deleteItem}>
            <input type="hidden" name="id" value={item.id} />
            <button
              type="submit"
              className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </form>
        </div>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Spec
        </h2>
        <pre className="whitespace-pre-wrap rounded border border-gray-200 bg-white p-4 font-mono text-sm">
          {item.spec || "—"}
        </pre>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Submissions
        </h2>
        {subs.length === 0 ? (
          <p className="text-sm text-gray-400">No submissions yet.</p>
        ) : (
          <ul className="space-y-3">
            {subs.map((s) => {
              const url = signedByPath.get(s.file_path);
              const subReviews = reviewsBySubmission.get(s.id) ?? [];
              return (
                <li
                  key={s.id}
                  className="rounded border border-gray-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm">
                      <span className="font-medium">Version {s.version}</span>
                      {s.id === latest?.id && (
                        <span className="ml-2 text-xs text-gray-400">(current)</span>
                      )}
                      <span className="ml-2 text-gray-500">{s.file_name}</span>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(s.submitted_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2">
                    {url ? (
                      <a
                        href={url}
                        className="text-sm font-medium underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="text-sm text-gray-400">File unavailable</span>
                    )}
                  </div>
                  {subReviews.map((r) => (
                    <div
                      key={r.id}
                      className="mt-3 rounded bg-gray-50 p-3 text-sm"
                    >
                      <span className="font-medium capitalize">{r.decision}</span>
                      {r.comments && (
                        <p className="mt-1 whitespace-pre-wrap text-gray-700">
                          {r.comments}
                        </p>
                      )}
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {canReview && latest && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Review current submission (v{latest.version})
          </h2>
          <form
            action={reviewSubmission}
            className="max-w-2xl space-y-3 rounded border border-gray-200 bg-white p-4"
          >
            <input type="hidden" name="submission_id" value={latest.id} />
            <input type="hidden" name="item_id" value={item.id} />
            <textarea
              name="comments"
              rows={4}
              placeholder="Comments (required when returning)"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <button
                type="submit"
                name="decision"
                value="approved"
                className="rounded bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-500"
              >
                Approve
              </button>
              <button
                type="submit"
                name="decision"
                value="returned"
                className="rounded bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500"
              >
                Return with comments
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
