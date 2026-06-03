import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ItemForm } from "@/components/ItemForm";
import { PageHeader } from "@/components/PageHeader";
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
    <>
      <PageHeader
        title="Edit item"
        back={{ href: `/admin/items/${id}`, label: "Back to item" }}
      />
      <div className="content">
        <ItemForm
          action={updateItem}
          item={item as Item}
          skills={skills ?? []}
          freelancers={freelancers ?? []}
        />
      </div>
    </>
  );
}
