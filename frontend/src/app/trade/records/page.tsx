import { redirect } from "next/navigation";

/** Trade records now live under Reports & Analytics; old links keep working. */
export default async function TradeRecordsRedirect({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  redirect(q ? `/trade/reports/records?q=${encodeURIComponent(q)}` : "/trade/reports/records");
}
