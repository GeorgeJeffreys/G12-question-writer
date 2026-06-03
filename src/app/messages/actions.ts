"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Posts a message on an item's conversation. RLS enforces that the sender is
// the admin or the item's assigned freelancer. `redirect_to` is the detail
// page to return to (admin or freelancer view).
export async function sendMessage(formData: FormData) {
  const itemId = String(formData.get("item_id"));
  const redirectTo = String(formData.get("redirect_to"));
  const body = String(formData.get("body") ?? "").trim();

  if (!body) redirect(redirectTo);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("messages").insert({
    item_id: itemId,
    sender_id: user.id,
    body,
  });
  if (error) throw new Error(error.message);

  revalidatePath(redirectTo);
  redirect(redirectTo);
}
