import { redirect } from "next/navigation";

// Participants have no overview page: each role has its own (sidebar → Participants).
// Old links land on the first role.
export default function ParticipantsIndex() {
  redirect("/admin/participants/miners");
}
