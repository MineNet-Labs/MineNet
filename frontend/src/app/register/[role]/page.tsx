import { notFound } from "next/navigation";
import { ROLES, roleBySlug } from "../roles";
import { ApplyForm } from "./ApplyForm";

export function generateStaticParams() {
  return ROLES.map((r) => ({ role: r.slug }));
}

/** Registration for one role: organisation, contact, licence, documents and a review. */
export default async function RegisterRolePage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!roleBySlug(role)) notFound();
  return <ApplyForm slug={role} />;
}
