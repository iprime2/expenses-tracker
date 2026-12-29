import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Button } from "@/components/ui/button";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  failed: "GitHub sign-in didn't complete. Try again.",
  "not-allowed": "That GitHub account isn't allowed to use this app.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getUser()) redirect("/pin");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <Gate title="Know where your rupees go" description="Every bank, trip and expense in one place.">
      {message && (
        <p role="alert" className="mt-6 text-destructive">
          {message}
        </p>
      )}
      <Button asChild size="lg" className="mt-8 h-11 text-base">
        {/* A plain link: the OAuth route must not be prefetched. */}
        <a href="/api/auth/github">
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="size-5">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.540 2.290 6.530 5.470 7.590.4.070.550-.170.550-.380 0-.190-.010-.820-.010-1.490-2.010.370-2.530-.490-2.690-.940-.090-.230-.480-.940-.820-1.130-.280-.150-.680-.520-.010-.530.630-.010 1.080.580 1.230.820.720 1.210 1.870.870 2.330.660.070-.520.280-.870.510-1.070-1.780-.2-3.640-.890-3.640-3.950 0-.870.310-1.590.820-2.150-.080-.2-.360-1.020.080-2.120 0 0 .670-.210 2.200.820A7.600 7.600 0 0 1 8 4.040c.680 0 1.360.090 2 .270 1.530-1.040 2.200-.820 2.200-.820.440 1.100.160 1.920.080 2.120.510.560.820 1.270.820 2.150 0 3.070-1.870 3.750-3.650 3.950.290.250.540.730.540 1.480 0 1.070-.010 1.930-.010 2.200 0 .210.150.460.550.380A8.010 8.010 0 0 0 16 8c0-4.420-3.580-8-8-8z" />
          </svg>
          Continue with GitHub
        </a>
      </Button>
    </Gate>
  );
}
