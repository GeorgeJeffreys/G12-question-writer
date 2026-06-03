import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { uploadSubmission } from "@/app/freelancer/actions";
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

  const { data: itemData } = await supabase
    .from("items")
    .select(
      "id, title, question_type, difficulty_band, status, spec, skill:skills(name)",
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

  const canUpload = item.status === "assigned" || item.status === "returned";

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-2 flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{item.title}</h1>
          <StatusBadge status={item.status} />
        </div>
        <p className="text-sm text-gray-500">
          {QUESTION_TYPE_LABELS[item.question_type]} ·{" "}
          {DIFFICULTY_LABELS[item.difficulty_band]} ·{" "}
          {item.skill?.name ?? "no skill"}
        </p>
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
          Upload
        </h2>

        {error && (
          <p className="mb-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {item.status === "approved" ? (
          <p className="rounded border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            This item has been approved. Nothing more to do.
          </p>
        ) : item.status === "submitted" ? (
          <p className="rounded border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Submitted — awaiting admin review.
          </p>
        ) : canUpload ? (
          <form
            action={uploadSubmission}
            className="max-w-xl space-y-3 rounded border border-gray-200 bg-white p-4"
          >
            <input type="hidden" name="item_id" value={item.id} />
            {item.status === "returned" && (
              <p className="text-sm text-gray-600">
                This was returned with comments below — upload a revised version.
              </p>
            )}
            <input
              type="file"
              name="file"
              accept=".pdf,.doc,.docx"
              required
              className="block w-full text-sm"
            />
            <button
              type="submit"
              className="rounded bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700"
            >
              Upload {subs.length > 0 ? "new version" : "submission"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-400">
            This item is not currently open for upload.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Your submissions
        </h2>
        {subs.length === 0 ? (
          <p className="text-sm text-gray-400">No submissions yet.</p>
        ) : (
          <ul className="space-y-3">
            {subs.map((s) => {
              const url = signedByPath.get(s.file_path);
              const subReviews = reviewsBySubmission.get(s.id) ?? [];
              return (
                <li key={s.id} className="rounded border border-gray-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm">
                      <span className="font-medium">Version {s.version}</span>
                      <span className="ml-2 text-gray-500">{s.file_name}</span>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(s.submitted_at).toLocaleString()}
                    </span>
                  </div>
                  {url && (
                    <a
                      href={url}
                      className="mt-2 inline-block text-sm font-medium underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Download
                    </a>
                  )}
                  {subReviews.map((r) => (
                    <div
                      key={r.id}
                      className={`mt-3 rounded p-3 text-sm ${
                        r.decision === "approved"
                          ? "bg-green-50 text-green-800"
                          : "bg-red-50 text-red-800"
                      }`}
                    >
                      <span className="font-medium capitalize">{r.decision}</span>
                      {r.comments && (
                        <p className="mt-1 whitespace-pre-wrap">{r.comments}</p>
                      )}
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
