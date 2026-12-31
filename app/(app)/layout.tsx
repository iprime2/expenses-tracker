import { cookies } from "next/headers";
import { AccountMenu, SideNav, TabBar } from "@/components/app-nav";
import { BalancesProvider, BalancesToggle } from "@/components/balances";
import { CurrencyProvider, CurrencySwitch } from "@/components/currency";
import { ExpenseDialogProvider } from "@/components/expense-dialog";
import { HIDE_BALANCES_COOKIE } from "@/lib/constants";
import { getCurrency } from "@/lib/currency";
import { getAllBanks, getPastNames, getTrips } from "@/lib/data";
import { requireUnlockedUser } from "@/lib/session";

// Layouts don't re-run on every navigation, so each page checks access itself as well.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUnlockedUser();
  const [banks, trips, names, currency, store] = await Promise.all([
    getAllBanks(user.id),
    getTrips(user.id),
    getPastNames(user.id),
    getCurrency(),
    cookies(),
  ]);

  return (
    <CurrencyProvider currency={currency} defaultCurrency={user.defaultCurrency}>
      <BalancesProvider hidden={store.has(HIDE_BALANCES_COOKIE)}>
        <ExpenseDialogProvider
          banks={banks.map(({ id, name, color, tripId }) => ({ id, name, color, tripId }))}
          trips={trips.map(({ id, name, slug }) => ({ id, name, slug }))}
          names={names}
        >
          <div className="flex pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
            <SideNav login={user.login} />
            <div className="relative min-w-0 flex-1">
              {/* Shares its row with the page's own title: see PageHeader. */}
              <header className="absolute top-[env(safe-area-inset-top)] right-1 z-10 flex h-13 items-center gap-0.5 max-[359px]:right-0 max-[359px]:gap-0 md:hidden">
                <CurrencySwitch />
                <BalancesToggle compact />
                <AccountMenu login={user.login} compact />
              </header>
              {/* The bottom bar is 56 px and its button rises 14 above it. */}
              <main
                tabIndex={-1}
                className="mx-auto max-w-7xl px-4 pt-[env(safe-area-inset-top)] pb-[calc(56px+env(safe-area-inset-bottom)+32px)] outline-none md:px-10 md:py-8"
              >
                {children}
              </main>
            </div>
            <TabBar />
          </div>
        </ExpenseDialogProvider>
      </BalancesProvider>
    </CurrencyProvider>
  );
}
