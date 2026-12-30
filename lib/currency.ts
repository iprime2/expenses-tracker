import "server-only";
import { cookies } from "next/headers";
import type { Currency } from "./constants";
import { formatMoney, isCurrency } from "./format";

const CURRENCY_COOKIE = "currency";
const ONE_YEAR = 365 * 24 * 60 * 60;

/** The currency amounts are shown in on this device. */
export async function getCurrency(): Promise<Currency> {
  const value = (await cookies()).get(CURRENCY_COOKIE)?.value;
  return isCurrency(value) ? value : "NPR";
}

export async function saveCurrency(currency: Currency) {
  (await cookies()).set(CURRENCY_COOKIE, currency, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ONE_YEAR,
  });
}

/** Formats NPR amounts in the chosen currency. Client components use `useCurrency` instead. */
export async function getMoney() {
  const currency = await getCurrency();
  return (npr: number, options?: { whole?: boolean }) => formatMoney(npr, currency, options);
}
