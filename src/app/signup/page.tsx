import Link from "next/link";
import { signUp } from "@/app/auth/actions";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="nav__mark" style={{ width: 28, height: 28 }}>
          G
        </div>
        <div>
          <div className="text-wf-lg font-medium">G12++</div>
          <div className="text-wf-xs text-wf-text3">Question pipeline</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel__bd">
          <h1 className="mb-1 text-xl font-medium">Create account</h1>
          <p className="mb-5 text-wf-sm text-wf-text2">
            New accounts start as freelancers.
          </p>

          {error && (
            <p className="callout mb-4 text-wf-base">
              <span className="callout__body">{error}</span>
            </p>
          )}

          <form action={signUp} className="stack" style={{ gap: 14 }}>
            <div>
              <label className="mb-1.5 block text-wf-base font-medium">Full name</label>
              <input type="text" name="full_name" required className="field" />
            </div>
            <div>
              <label className="mb-1.5 block text-wf-base font-medium">Email</label>
              <input type="email" name="email" required className="field" />
            </div>
            <div>
              <label className="mb-1.5 block text-wf-base font-medium">Password</label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                className="field"
              />
            </div>
            <button type="submit" className="btn btn--primary" style={{ height: 36 }}>
              Sign up
            </button>
          </form>
        </div>
      </div>

      <p className="mt-4 text-center text-wf-base text-wf-text2">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-wf-accent">
          Sign in
        </Link>
      </p>
    </main>
  );
}
