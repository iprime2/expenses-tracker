"use client";

import { ChartNoAxesColumn, CircleUserRound, Landmark, Lock, LogOut, Luggage, Plus, ReceiptText, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { lockApp, signOut } from "@/app/actions";
import { CurrencySwitch } from "@/components/currency";
import { useExpenseDialog } from "@/components/expense-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Overview", icon: ChartNoAxesColumn },
  { href: "/expenses", label: "Expenses", icon: ReceiptText },
  { href: "/trips", label: "Trips", icon: Luggage },
  { href: "/banks", label: "Banks", icon: Landmark },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

/** Left rail on wide screens. */
export function SideNav({ login }: { login: string }) {
  const isActive = useIsActive();
  const { add } = useExpenseDialog();
  return (
    <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 flex-col border-r px-3 py-5 md:flex">
      <p className="px-3 text-lg font-semibold">Expense Tracker</p>
      <Button size="lg" className="mt-6 justify-start text-base" onClick={() => add()}>
        <Plus /> Add expense
      </Button>
      <nav aria-label="Main" className="mt-6 grid gap-1">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-md px-3 text-muted-foreground transition-colors hover:text-foreground",
              isActive(href) && "bg-secondary text-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden /> {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto grid gap-3">
        <CurrencySwitch />
        <AccountMenu login={login} />
      </div>
    </aside>
  );
}

/** Bottom bar on phones, with Add in the middle where a thumb reaches it. */
export function TabBar() {
  const isActive = useIsActive();
  const { add } = useExpenseDialog();
  const tabs = LINKS.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground",
        isActive(href) && "text-foreground",
      )}
    >
      <Icon className={cn("size-6", isActive(href) && "text-primary")} aria-hidden /> {label}
    </Link>
  ));
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        {tabs.slice(0, 2)}
        <button
          type="button"
          onClick={() => add()}
          aria-label="Add expense"
          className="m-auto grid size-12 place-items-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Plus className="size-6" aria-hidden />
        </button>
        {tabs.slice(2)}
      </div>
    </nav>
  );
}

export function AccountMenu({ login, compact = false }: { login: string; compact?: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={compact ? "icon-lg" : "lg"}
          disabled={pending}
          aria-label={compact ? "Account" : undefined}
          className={cn("text-muted-foreground", !compact && "w-full justify-start px-3")}
        >
          <CircleUserRound className="size-5" />
          {!compact && <span className="truncate">{login}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={compact ? "end" : "start"} className="min-w-44">
        {compact && <DropdownMenuLabel>{login}</DropdownMenuLabel>}
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => startTransition(() => lockApp())}>
          <Lock /> Lock
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => startTransition(() => signOut())}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
