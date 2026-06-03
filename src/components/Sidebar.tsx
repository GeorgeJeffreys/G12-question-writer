"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";
import { Avatar } from "./Avatar";
import { signOut } from "@/app/auth/actions";

type Role = "admin" | "freelancer";

const NAV: Record<Role, { href: string; label: string; icon: IconName; match: string }[]> = {
  admin: [
    { href: "/admin/items", label: "Items", icon: "list", match: "/admin/items" },
    { href: "/admin/bank", label: "Question bank", icon: "bank", match: "/admin/bank" },
    { href: "/admin/writers", label: "Writers", icon: "users", match: "/admin/writers" },
  ],
  freelancer: [
    { href: "/freelancer/items", label: "My items", icon: "list", match: "/freelancer/items" },
  ],
};

export function Sidebar({
  role,
  userName,
  userRole,
}: {
  role: Role;
  userName: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const items = NAV[role];

  const parts = userName.split(" ");
  const shortName =
    parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0] || userName;

  return (
    <aside className="nav">
      <div className="nav__brand">
        <div className="nav__mark">G</div>
        <div>
          <div className="nav__brandtxt">G12++</div>
          <div className="nav__brandsub">
            {role === "admin" ? "Question pipeline" : "Writer workspace"}
          </div>
        </div>
      </div>

      {items.map((it) => {
        const active = pathname.startsWith(it.match);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={"nav__item" + (active ? " nav__item--on" : "")}
          >
            <Icon name={it.icon} />
            <span>{it.label}</span>
          </Link>
        );
      })}

      <div className="nav__spacer" />

      <div className="nav__user">
        <Avatar name={userName || userRole} />
        <div className="min-w-0 flex-1">
          <div className="nav__uname">{shortName}</div>
          <div className="nav__urole">{userRole}</div>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            title="Sign out"
            className="iconbtn"
            style={{ width: 28, height: 28 }}
          >
            <Icon name="ext" size={15} />
          </button>
        </form>
      </div>
    </aside>
  );
}
