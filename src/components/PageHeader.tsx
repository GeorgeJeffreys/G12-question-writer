import Link from "next/link";
import { Icon } from "./Icon";

// The topbar: optional back link, title + subtitle, and right-aligned actions.
export function PageHeader({
  title,
  sub,
  back,
  actions,
}: {
  title: string;
  sub?: string;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}) {
  return (
    <header className="topbar">
      {back && (
        <Link href={back.href} className="topbar__back">
          <Icon name="back" size={14} />
          {back.label}
        </Link>
      )}
      <div>
        <div className="topbar__title">{title}</div>
        {sub && <div className="topbar__sub">{sub}</div>}
      </div>
      <div className="topbar__sp" />
      {actions}
    </header>
  );
}
