import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ItemForm } from "@/components/ItemForm";
import { updateItem } from "@/app/admin/actions";
import type { Item } from "@/lib/supabase/types";

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: item }, { data: skills }, { data: freelancers }] =
    await Promise.all([
      supabase.from("items").select("*").eq("id", id).single(),
      supabase.from("skills").select("*").order("name"),
      supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("role", "freelancer")
        .order("full_name"),
    ]);

  if (!item) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit item</h1>
      <ItemForm
        action={updateItem}
        item={item as Item}
        skills={skills ?? []}
        freelancers={freelancers ?? []}
      />
    </div>
  );
}
