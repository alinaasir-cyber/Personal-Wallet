import { LandingPage } from "@/components/landing/LandingPage";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();
  return <LandingPage isAuthenticated={Boolean(session)} />;
}
