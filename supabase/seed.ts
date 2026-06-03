/**
 * Seed script — run locally with `npm run seed`.
 *
 * Uses the SERVICE ROLE key (bypasses RLS), so it must only ever be run from
 * your machine. It:
 *   1. inserts a few skills,
 *   2. ensures a demo freelancer account exists (writer@example.com),
 *   3. inserts a couple of sample items (one assigned to the demo freelancer,
 *      one left as a draft) — only if no items exist yet.
 *
 * Sample items' `created_by` is set to your admin profile if one exists (i.e.
 * after you've promoted an account to admin); otherwise it's left null.
 */
import "dotenv/config";
import { createAdminClient } from "../src/lib/supabase/admin";

const DEMO_FREELANCER_EMAIL = "writer@example.com";
const DEMO_FREELANCER_PASSWORD = "password123";

const SKILLS = [
  "Algebra",
  "Geometry",
  "Data interpretation",
  "Reading comprehension",
  "Scientific reasoning",
];

async function main() {
  const supabase = createAdminClient();

  // 1. Skills (idempotent on the unique name).
  const { error: skillErr } = await supabase
    .from("skills")
    .upsert(
      SKILLS.map((name) => ({ name })),
      { onConflict: "name", ignoreDuplicates: true },
    );
  if (skillErr) throw skillErr;
  console.log(`✓ skills ensured (${SKILLS.length})`);

  // 2. Demo freelancer account (so there's someone to assign work to).
  let freelancerId: string | null = null;
  const { data: created, error: createErr } =
    await supabase.auth.admin.createUser({
      email: DEMO_FREELANCER_EMAIL,
      password: DEMO_FREELANCER_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Demo Writer" },
    });

  if (created?.user) {
    freelancerId = created.user.id;
    console.log(`✓ created demo freelancer ${DEMO_FREELANCER_EMAIL}`);
  } else {
    // Already exists — look up the profile by email.
    if (createErr) console.log(`• demo freelancer already exists, reusing`);
    const { data: prof } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", DEMO_FREELANCER_EMAIL)
      .maybeSingle();
    freelancerId = prof?.id ?? null;
  }

  // Find an admin (you, after manual promotion) for created_by.
  const { data: admin } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();
  const adminId = admin?.id ?? null;
  if (!adminId) {
    console.log(
      "• no admin profile yet — sample items will have created_by = null. " +
        "Promote an account to admin (see README) for full attribution.",
    );
  }

  // 3. Sample items — only if the table is empty (keeps re-runs clean).
  const { count } = await supabase
    .from("items")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) > 0) {
    console.log(`• items already present (${count}) — skipping sample items`);
    console.log("Done.");
    return;
  }

  const { data: skillRows } = await supabase.from("skills").select("id, name");
  const skillByName = new Map((skillRows ?? []).map((s) => [s.name, s.id]));

  const samples = [
    {
      title: "Linear equations — solve for x",
      question_type: "short_answer" as const,
      required_skill_id: skillByName.get("Algebra") ?? null,
      difficulty_band: "foundation" as const,
      spec: "Write a single-variable linear equation question. Provide the worked solution and the final answer. Target ~2 minutes.",
      assigned_freelancer_id: freelancerId, // -> 'assigned' via trigger
      created_by: adminId,
    },
    {
      title: "Interpret a bar chart of rainfall",
      question_type: "data_interpretation" as const,
      required_skill_id: skillByName.get("Data interpretation") ?? null,
      difficulty_band: "intermediate" as const,
      spec: "Provide a bar chart (as an image in the document) of monthly rainfall and 3 sub-questions of increasing difficulty.",
      assigned_freelancer_id: null, // -> 'draft' via trigger
      created_by: adminId,
    },
  ];

  const { error: itemErr } = await supabase.from("items").insert(samples);
  if (itemErr) throw itemErr;
  console.log(`✓ inserted ${samples.length} sample items`);
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
