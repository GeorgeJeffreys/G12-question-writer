import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { NavBar } from "@/components/NavBar";

export default async function FreelancerLayout({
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

  // Admins use the admin area; everyone else is treated as a freelancer.
  if (profile?.role === "admin") redirect("/admin/items");

  return (
    <div>
      <NavBar
        title="G12++ Writer"
        links={[{ href: "/freelancer/items", label: "My items" }]}
        userLabel={profile?.full_name || profile?.email || ""}
      />
      <main className="mx-auto max-w-4xl px-6 py-8">{children}</main>
    </div>
  );
}
