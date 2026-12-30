import { AccountMenu, SideNav, TabBar } from "@/components/app-nav";
import { ExpenseDialogProvider } from "@/components/expense-dialog";
import { getAllBanks, getTrips } from "@/lib/data";
import { requireUnlockedUser } from "@/lib/session";

// Layouts don't re-run on every navigation, so each page checks access itself as well.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUnlockedUser();
  const [banks, trips] = await Promise.all([getAllBanks(user.id), getTrips(user.id)]);

  return (
    <ExpenseDialogProvider
      banks={banks.map(({ id, name, tripId }) => ({ id, name, tripId }))}
      trips={trips.map(({ id, name, slug }) => ({ id, name, slug }))}
    >
      <div className="mx-auto flex max-w-6xl">
        <SideNav login={user.login} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between pt-[env(safe-area-inset-top)] pr-2 pl-4 md:hidden">
            <p className="py-3 font-semibold">Expense Tracker</p>
            <AccountMenu login={user.login} compact />
          </div>
          <main className="px-4 pt-4 pb-28 md:px-10 md:py-8">{children}</main>
        </div>
        <TabBar />
      </div>
    </ExpenseDialogProvider>
  );
}
