import { AccountMenu, SideNav, TabBar } from "@/components/app-nav";
import { CurrencyProvider, CurrencySwitch } from "@/components/currency";
import { ExpenseDialogProvider } from "@/components/expense-dialog";
import { getCurrency } from "@/lib/currency";
import { getAllBanks, getTrips } from "@/lib/data";
import { requireUnlockedUser } from "@/lib/session";

// Layouts don't re-run on every navigation, so each page checks access itself as well.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUnlockedUser();
  const [banks, trips, currency] = await Promise.all([getAllBanks(user.id), getTrips(user.id), getCurrency()]);

  return (
    <CurrencyProvider currency={currency}>
      <ExpenseDialogProvider
        banks={banks.map(({ id, name, tripId }) => ({ id, name, tripId }))}
        trips={trips.map(({ id, name, slug }) => ({ id, name, slug }))}
      >
        <div className="flex pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          <SideNav login={user.login} />
          <div className="min-w-0 flex-1">
            <header className="flex flex-wrap items-center justify-between pt-[env(safe-area-inset-top)] pr-2 pl-4 md:hidden">
              <p className="py-3 font-semibold">Expense Tracker</p>
              <div className="flex items-center gap-1">
                <CurrencySwitch />
                <AccountMenu login={user.login} compact />
              </div>
            </header>
            <main tabIndex={-1} className="mx-auto max-w-7xl outline-none px-4 pt-4 pb-28 md:px-10 md:py-8">{children}</main>
          </div>
          <TabBar />
        </div>
      </ExpenseDialogProvider>
    </CurrencyProvider>
  );
}
