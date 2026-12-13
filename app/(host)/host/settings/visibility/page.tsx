import { redirect } from "next/navigation";

export default function VisibilitySettingsRedirect() {
  redirect("/host/settings/branding");
}
