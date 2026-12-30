import { AccountSettingsClient } from "@/components/settings/AccountSettingsClient";
import { requireUser } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await requireUser();

  return <AccountSettingsClient name={user.name} email={user.email} />;
}
