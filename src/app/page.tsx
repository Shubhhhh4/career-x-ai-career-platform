import { getCurrentUser } from "@/lib/auth";
import { ensureCatalogSeeded } from "@/lib/ensure-seed";
import { LandingClient } from "@/components/landing/landing-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureCatalogSeeded();
  const user = await getCurrentUser();

  return (
    <LandingClient
      isAuthenticated={Boolean(user)}
      userName={user?.name}
    />
  );
}
