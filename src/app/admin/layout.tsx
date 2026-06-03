import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NavBar } from "@/components/NavBar";

// Server-side admin guard. RLS is the real boundary; this just keeps
// non-admins out of the admin UI and gives a clean redirect.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/freelancer/items");

  return (
    <div>
      <NavBar
        title="G12++ Admin"
        links={[
          { href: "/admin/items", label: "Items" },
          { href: "/admin/bank", label: "Question bank" },
        ]}
        userLabel={profile.full_name || profile.email}
      />
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
