"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";

import { clsx } from "@/lib/clsx";
import { Logo } from "@/components/Logo";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { OnlineCount } from "@/components/presence/OnlineCount";
import {
  AdminIcon,
  BrowseIcon,
  ChatIcon,
  CreateIcon,
  ProfileIcon,
  RequestsIcon,
} from "@/components/nav/icons";

type Item = {
  href: string;
  label: string;
  index: string;
  Icon: ComponentType<{ className?: string }>;
  badge?: number;
  stamp?: boolean;
};

/** Numbered like sections of a file, not like a generic app menu. */
const ITEMS: Omit<Item, "badge" | "stamp">[] = [
  { href: "/browse", label: "Browse", index: "01", Icon: BrowseIcon },
  { href: "/create", label: "Post", index: "02", Icon: CreateIcon },
  { href: "/requests", label: "Requests", index: "03", Icon: RequestsIcon },
  { href: "/chat", label: "Chat", index: "04", Icon: ChatIcon },
  { href: "/profile", label: "Profile", index: "05", Icon: ProfileIcon },
];

function useItems(
  pending: number,
  isAdmin: boolean,
  isVerified: boolean,
): Item[] {
  const items: Item[] = ITEMS.map((item) => {
    if (item.href === "/requests") return { ...item, badge: pending };
    if (item.href === "/profile") return { ...item, stamp: isVerified };
    return item;
  });
  if (isAdmin) {
    items.push({
      href: "/admin",
      label: "Queue",
      index: "06",
      Icon: AdminIcon,
    });
  }
  return items;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Count({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto inline-flex min-w-5 items-center justify-center bg-accent px-1.5 font-mono text-[0.625rem] font-bold text-white tabular">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export function SideNav({
  pendingRequests,
  isAdmin,
  isVerified,
}: {
  pendingRequests: number;
  isAdmin: boolean;
  isVerified: boolean;
}) {
  const pathname = usePathname();
  const items = useItems(pendingRequests, isAdmin, isVerified);

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-3 py-7 md:flex"
    >
      <Link href="/browse" className="mb-9 px-2">
        <Logo />
      </Link>

      <div className="flex flex-col gap-0.5">
        {items.map(({ href, label, index, Icon, badge, stamp }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "group relative flex items-center gap-3 px-3 py-2.5",
                "font-mono text-micro font-semibold tracking-[0.16em] uppercase",
                "transition-[background,color] duration-150",
                active
                  ? "bg-accent/12 text-accent-lite"
                  : "text-faint hover:bg-white/[0.03] hover:text-paper",
              )}
            >
              {/* Active marker: a solid bar in the left gutter. */}
              <span
                className={clsx(
                  "absolute inset-y-1.5 left-0 w-0.5 transition-all duration-200",
                  active
                    ? "bg-accent shadow-[0_0_12px_var(--color-accent)]"
                    : "bg-transparent group-hover:bg-line",
                )}
              />
              <span className="w-4 shrink-0 text-[0.625rem] text-faint tabular">
                {index}
              </span>
              <Icon className="size-4" />
              {label}
              {stamp && <VerifiedSeal size={14} breathe={false} />}
              <Count count={badge ?? 0} />
            </Link>
          );
        })}
      </div>

      <OnlineCount />
    </nav>
  );
}

export function BottomNav({
  pendingRequests,
  isAdmin,
  isVerified,
}: {
  pendingRequests: number;
  isAdmin: boolean;
  isVerified: boolean;
}) {
  const pathname = usePathname();
  const items = useItems(pendingRequests, isAdmin, isVerified);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/92 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="flex">
        {items.map(({ href, label, Icon, badge, stamp }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2",
                  "transition-colors duration-150",
                  active ? "text-accent-lite" : "text-faint",
                )}
              >
                {active && (
                  <span className="absolute inset-x-5 top-0 h-0.5 bg-accent shadow-[0_0_12px_var(--color-accent)]" />
                )}
                <span className="relative">
                  <Icon className="size-5" />
                  {stamp && (
                    <span className="absolute -top-1.5 -right-2.5">
                      <VerifiedSeal size={11} breathe={false} />
                    </span>
                  )}
                  {(badge ?? 0) > 0 && (
                    <span className="absolute -top-1.5 -right-2 inline-flex min-w-4 items-center justify-center bg-accent px-1 font-mono text-[0.5625rem] font-bold text-white tabular">
                      {badge! > 9 ? "9+" : badge}
                    </span>
                  )}
                </span>
                <span className="font-mono text-[0.5625rem] tracking-[0.12em] uppercase">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
