import { notFound } from 'next/navigation';
import { getScoutingRepository } from '@/lib/data/repository';
import { runMonteCarloSimulation } from '@/lib/analytics/simulator';
import { SimulatorClient } from '@/components/scouting/SimulatorClient';

export const dynamic = 'force-dynamic';

export default async function SimuladorGamePage({
  params,
}: {
  params: Promise<{ partidoId: string }>;
}) {
  const { partidoId } = await params;
  const id = Number(partidoId);
  if (!Number.isFinite(id) || id <= 0) notFound();

  const repo = getScoutingRepository();
  const bundle = await repo.getBundle();
  const result = runMonteCarloSimulation(bundle, {
    gameId: id,
    iterations: 1000,
    homeAdv: 2.0,
    form: 'sea',
  });

  if (!result) notFound();

  return <SimulatorClient initialResult={result} />;
}
