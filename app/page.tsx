import { redirect } from "next/navigation";
import { DEFAULT_TRIP } from "@/lib/constants";

// The overall tracker will live here. Until then the trip is the home page.
export default function Home() {
  redirect(`/trips/${DEFAULT_TRIP.slug}`);
}
