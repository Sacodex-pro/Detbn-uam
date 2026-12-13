
import type { Metadata } from "next";
import GoudiReminder from "@/components/goudi-al-jumaa/goudi-reminder";

export const metadata: Metadata = {
  title: "Goudi al jumaa",
  description: "Rendez-vous spirituel hebdomadaire du jeudi à 21h.",
};

export default function Page() {
  return <GoudiReminder />;
}
