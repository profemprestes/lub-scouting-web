import { redirect } from 'next/navigation';
import { getScoutingRepository } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export default async function MatchupIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const repo = getScoutingRepository();
  const home = await repo.getHomeOverview();
  const slugA = a ?? home.standings[0]?.slug ?? 'aguada';
  const slugB =
    b ??
    home.standings.find((t) => t.slug !== slugA)?.slug ??
    home.standings[1]?.slug ??
    'nacional';
  redirect(`/matchup/${slugA}/${slugB}`);
}
