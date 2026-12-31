import { unstable_rethrow } from "next/navigation";
import type { ActionResult } from "@/app/actions";

/**
 * Runs a server action in the browser. If no answer comes back, as on a dropped connection, this
 * returns an error to show. Left alone, it would replace the whole page and what was typed in it.
 */
export async function attempt(action: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    // A redirect ends without a result.
    return (await action()) ?? {};
  } catch (error) {
    unstable_rethrow(error);
    return { error: "That didn’t go through. Check your connection and try again." };
  }
}
