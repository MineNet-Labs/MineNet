import { notFound } from "next/navigation";
import { ParticipantsView } from "@/components/admin/ParticipantsView";
import { ROLE_PAGES, rolePage } from "@/lib/adminRoles";

/** One page per participant role (the Participants group in the sidebar). */
export function generateStaticParams() {
  return ROLE_PAGES.map((r) => ({ role: r.slug }));
}

export default async function RoleParticipantsPage({ params }: PageProps<"/admin/participants/[role]">) {
  const { role } = await params;
  const page = rolePage(role);
  if (!page) notFound();
  return <ParticipantsView only={page.role} />;
}
