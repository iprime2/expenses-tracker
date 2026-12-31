import "server-only";
import { cookies } from "next/headers";
import type { Currency } from "./constants";
import { formatMoney, isCurrency } from "./format";
import { getUser } from "./session";

// Set only while the switch shows another currency than the user's default. It has no Max-Age and
// unlocking clears it, so the app always opens in the default.
const SHOWN_COOKIE = "shown-currency";

/** The currency amounts are shown in: the one picked with the switch, or else the user's default. */
export async function getCurrency(): Promise<Currency> {
  const shown = (await cookies()).get(SHOWN_COOKIE)?.value;
  return isCurrency(shown) ? shown : ((await getUser())?.defaultCurrency ?? "NPR");
}

/** Shows another currency on this device until the next unlock. */
export async function showCurrency(currency: Currency) {
  (await cookies()).set(SHOWN_COOKIE, currency, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

/** Goes back to the user's default. */
export async function showDefaultCurrency() {
  (await cookies()).delete(SHOWN_COOKIE);
}

/** Formats NPR amounts in the chosen currency. Client components use `useCurrency` instead. */
export async function getMoney() {
  const currency = await getCurrency();
  return (npr: number, options?: { whole?: boolean }) => formatMoney(npr, currency, options);
}
