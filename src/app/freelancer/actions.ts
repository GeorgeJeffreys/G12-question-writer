"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED = [".pdf", ".doc", ".docx"];

export async function uploadSubmission(formData: FormData) {
  const itemId = String(formData.get("item_id"));
  const file = formData.get("file") as File | null;

  if (!file || file.size === 0) {
    redirect(`/freelancer/items/${itemId}?error=${encodeURIComponent("Choose a file to upload.")}`);
  }

  const name = file!.name;
  const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
  if (!ALLOWED.includes(ext)) {
    redirect(
      `/freelancer/items/${itemId}?error=${encodeURIComponent("Only PDF or Word files (.pdf, .doc, .docx).")}`,
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Path: {user_id}/{item_id}/{timestamp}-{name} — first segment is the uid,
  // which is what the storage RLS policy checks.
  const path = `${user.id}/${itemId}/${Date.now()}-${name}`;
  const bytes = await file!.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("submissions")
    .upload(path, bytes, {
      contentType: file!.type || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) throw new Error(uploadError.message);

  // Inserting the submission row fires the version + status triggers.
  const { error: insertError } = await supabase.from("submissions").insert({
    item_id: itemId,
    freelancer_id: user.id,
    file_path: path,
    file_name: name,
  });
  if (insertError) {
    // Best-effort cleanup so a failed insert doesn't orphan the file.
    await supabase.storage.from("submissions").remove([path]);
    throw new Error(insertError.message);
  }

  revalidatePath(`/freelancer/items/${itemId}`);
  revalidatePath("/freelancer/items");
  redirect(`/freelancer/items/${itemId}`);
}
