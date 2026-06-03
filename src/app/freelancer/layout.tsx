import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/Sidebar";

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
    <div className="shell shell--slim">
      <Sidebar
        role="freelancer"
        userName={profile?.full_name || profile?.email || ""}
        userRole="Question writer"
      />
      <div className="main">{children}</div>
    </div>
  );
}
