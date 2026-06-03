"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { DifficultyBand, QuestionType, ReviewDecision } from "@/lib/supabase/types";

// Reads the optional assignee field: "" means unassigned (null).
function readAssignee(formData: FormData): string | null {
  const v = String(formData.get("assigned_freelancer_id") ?? "");
  return v === "" ? null : v;
}

export async function createItem(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // We never send `status`: the DB trigger derives draft/assigned from the
  // assignee. We also have no column privilege to write it.
  const { error } = await supabase.from("items").insert({
    title: String(formData.get("title")),
    question_type: String(formData.get("question_type")) as QuestionType,
    required_skill_id: String(formData.get("required_skill_id")) || null,
    difficulty_band: String(formData.get("difficulty_band")) as DifficultyBand,
    spec: String(formData.get("spec") ?? ""),
    assigned_freelancer_id: readAssignee(formData),
    created_by: user.id,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/admin/items");
  redirect("/admin/items");
}

export async function updateItem(formData: FormData) {
  const id = String(formData.get("id"));
  const supabase = await createClient();

  const { error } = await supabase
    .from("items")
    .update({
      title: String(formData.get("title")),
      question_type: String(formData.get("question_type")) as QuestionType,
      required_skill_id: String(formData.get("required_skill_id")) || null,
      difficulty_band: String(formData.get("difficulty_band")) as DifficultyBand,
      spec: String(formData.get("spec") ?? ""),
      assigned_freelancer_id: readAssignee(formData),
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/items");
  revalidatePath(`/admin/items/${id}`);
  redirect(`/admin/items/${id}`);
}

export async function deleteItem(formData: FormData) {
  const id = String(formData.get("id"));
  const supabase = await createClient();

  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/items");
  redirect("/admin/items");
}

export async function reviewSubmission(formData: FormData) {
  const submissionId = String(formData.get("submission_id"));
  const itemId = String(formData.get("item_id"));
  const decision = String(formData.get("decision")) as ReviewDecision;
  const comments = String(formData.get("comments") ?? "");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Inserting the review fires handle_review, which (atomically) flips the
  // item status and, on approval, inserts the question-bank row.
  const { error } = await supabase.from("reviews").insert({
    submission_id: submissionId,
    reviewer_id: user.id,
    decision,
    comments,
  });

  if (error) throw new Error(error.message);

  revalidatePath(`/admin/items/${itemId}`);
  revalidatePath("/admin/items");
  revalidatePath("/admin/bank");
  redirect(`/admin/items/${itemId}`);
}
