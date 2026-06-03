import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

type NavLink = { href: string; label: string };

export function NavBar({
  title,
  links,
  userLabel,
}: {
  title: string;
  links: NavLink[];
  userLabel: string;
}) {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-6">
          <span className="font-semibold">{title}</span>
          <nav className="flex gap-4 text-sm">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-gray-600 hover:text-gray-900">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">{userLabel}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
