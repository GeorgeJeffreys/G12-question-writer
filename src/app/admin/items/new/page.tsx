import { createClient } from "@/lib/supabase/server";
import { ItemForm } from "@/components/ItemForm";
import { createItem } from "@/app/admin/actions";

export default async function NewItemPage() {
  const supabase = await createClient();

  const [{ data: skills }, { data: freelancers }] = await Promise.all([
    supabase.from("skills").select("*").order("name"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "freelancer")
      .order("full_name"),
  ]);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">New item</h1>
      <ItemForm
        action={createItem}
        skills={skills ?? []}
        freelancers={freelancers ?? []}
      />
    </div>
  );
}
