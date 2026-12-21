import { getScoutingRepository } from '@/lib/data/repository';
import { runChampionshipSimulation } from '@/lib/analytics/championship';
import { ChampionshipClient } from '@/components/scouting/ChampionshipClient';

export const dynamic = 'force-dynamic';

export default async function CampeonatoPage() {
  const repo = getScoutingRepository();
  const bundle = await repo.getBundle();
  const result = runChampionshipSimulation(bundle, {
    form: 'sea',
    homeAdv: 2.0,
    iterations: 500,
    seed: 202627,
  });

  return <ChampionshipClient initialResult={result} />;
}
