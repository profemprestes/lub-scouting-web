'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { PlayerSimSummary, SimulationResult, SingleSimRun } from '@/lib/analytics/simulator';

interface SimulatorClientProps {
  initialResult: SimulationResult;
}

type SimTab = 'resumen' | 'vsReal' | 'referentes' | 'detalle';
type RunFilter = 'all' | 'home' | 'away' | 'close' | 'ot' | 'blowout';

export function SimulatorClient({ initialResult }: SimulatorClientProps) {
  const [result, setResult] = useState<SimulationResult>(initialResult);
  const [tab, setTab] = useState<SimTab>('resumen');
  const [loading, setLoading] = useState(false);

  // Interactive controls
  const [form, setForm] = useState<'sea' | 'l5'>(initialResult.params.form);
  const [pace, setPace] = useState<number>(initialResult.params.paceBase);
  const [homeAdv, setHomeAdv] = useState<number>(initialResult.params.homeAdv);
  const [adjHome, setAdjHome] = useState<number>(initialResult.params.adjHome);
  const [adjAway, setAdjAway] = useState<number>(initialResult.params.adjAway);
  const [randomRun, setRandomRun] = useState<SingleSimRun | null>(null);

  // Future manual real score (saved to localStorage)
  const storageKey = `lub_sim_real_${initialResult.gameId}`;
  const [manualLocal, setManualLocal] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}') as { local?: string };
      return saved.local ?? '';
    } catch {
      return '';
    }
  });
  const [manualAway, setManualAway] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}') as { away?: string };
      return saved.away ?? '';
    } catch {
      return '';
    }
  });

  // Player histogram selection
  const [playerTeamFilter, setPlayerTeamFilter] = useState<'all' | 'home' | 'away'>('all');
  const allPlayers = useMemo(
    () => [...result.homePlayers, ...result.awayPlayers],
    [result.homePlayers, result.awayPlayers]
  );
  const visiblePlayers = useMemo(() => {
    if (playerTeamFilter === 'home') return result.homePlayers;
    if (playerTeamFilter === 'away') return result.awayPlayers;
    return allPlayers;
  }, [allPlayers, playerTeamFilter, result.awayPlayers, result.homePlayers]);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerSimSummary | null>(
    initialResult.homePlayers[0] ?? initialResult.awayPlayers[0] ?? null
  );

  // Detail 1000 sims filters
  const [runFilter, setRunFilter] = useState<RunFilter>('all');
  const [simSearch, setSimSearch] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const reSimulate = async (overrideSeed?: number) => {
    setLoading(true);
    setRandomRun(null);
    try {
      const seed = overrideSeed ?? Math.floor(Math.random() * 999999);
      const qs = new URLSearchParams({
        form,
        pace: String(pace),
        homeAdv: String(homeAdv),
        adjHome: String(adjHome),
        adjAway: String(adjAway),
        seed: String(seed),
      });
      const res = await fetch(`/api/simular/${result.gameId}?${qs.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as SimulationResult;
        setResult(data);
        setSelectedPlayer(data.homePlayers[0] ?? data.awayPlayers[0] ?? null);
        setPage(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const simulateOneRandom = () => {
    const idx = Math.floor(Math.random() * result.runs.length);
    setRandomRun(result.runs[idx] ?? null);
  };

  const saveManualScore = (l: string, a: string) => {
    setManualLocal(l);
    setManualAway(a);
    try {
      localStorage.setItem(storageKey, JSON.stringify({ local: l, away: a }));
    } catch {
      // ignore storage errors
    }
  };

  const filteredRuns = useMemo(() => {
    const q = simSearch.trim();
    return result.runs.filter((r) => {
      if (q && String(r.sim) !== q) return false;
      if (runFilter === 'home' && r.margin <= 0) return false;
      if (runFilter === 'away' && r.margin >= 0) return false;
      if (runFilter === 'close' && Math.abs(r.margin) > 5) return false;
      if (runFilter === 'ot' && !r.ot) return false;
      if (runFilter === 'blowout' && Math.abs(r.margin) < 15) return false;
      return true;
    });
  }, [result.runs, runFilter, simSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredRuns.length / pageSize));
  const pagedRuns = filteredRuns.slice(page * pageSize, (page + 1) * pageSize);

  const exportCsv = () => {
    const header = 'Sim,Home_Pts,Away_Pts,Margin,Total,OT,Pace,Q1_H,Q2_H,Q3_H,Q4_H,Q1_A,Q2_A,Q3_A,Q4_A\n';
    const body = result.runs
      .map(
        (r) =>
          `${r.sim},${r.homePts},${r.awayPts},${r.margin},${r.total},${r.ot ? 1 : 0},${r.pace},${r.qHome.join(',')},${r.qAway.join(',')}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `simulacion_${result.gameId}_1000.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxHist = Math.max(1, ...result.marginHistogram.map((b) => b.count));

  // Real or manual score comparison
  const cmpLocal = result.realGame
    ? result.realGame.ptsLocal
    : manualLocal.trim()
      ? Number(manualLocal)
      : null;
  const cmpAway = result.realGame
    ? result.realGame.ptsVisitante
    : manualAway.trim()
      ? Number(manualAway)
      : null;
  const hasCmp =
    cmpLocal !== null &&
    cmpAway !== null &&
    Number.isFinite(cmpLocal) &&
    Number.isFinite(cmpAway);
  const cmpMargin = hasCmp ? cmpLocal - cmpAway : 0;
  const cmpTotal = hasCmp ? cmpLocal + cmpAway : 0;
  const cmpWinnerOk =
    hasCmp &&
    ((result.summary.spreadMean >= 0 && cmpMargin > 0) ||
      (result.summary.spreadMean < 0 && cmpMargin < 0));

  return (
    <div className="space-y-4">
      {/* Hero Scoreboard */}
      <section className="hero-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/simulador" className="text-[var(--mute)] hover:text-[var(--accent)] hover:underline">
              ← Partidos
            </Link>
            <span className="text-[var(--mute)]">·</span>
            <span className="font-semibold text-[var(--ink-2)]">{result.fecha}</span>
            {result.sede && <span className="text-[var(--mute)]">· {result.sede}</span>}
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              result.mode === 'backtest'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-[#CCFBF1] text-[#0F766E]'
            }`}
          >
            {result.mode === 'backtest'
              ? `Backtest estricto sin fuga (${result.priorGamesUsed} PJ previos)`
              : `Simulación futura (${result.priorGamesUsed} PJ base)`}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 items-center gap-2 text-center">
          <div>
            <div className="font-display text-xl sm:text-3xl font-extrabold text-[var(--accent)] leading-tight">
              {result.homeTeam}
            </div>
            <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums text-[var(--ink)]">
              {result.summary.homeMeanPts.toFixed(1)}
            </div>
            <div className="text-xs font-bold text-[#0F766E] tabular-nums">
              {result.summary.homeWinPct.toFixed(1)}% victoria
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase text-[var(--mute)]">
              1.000 corridas
            </div>
            <div className="rounded-lg bg-[var(--bg-subtle)] px-2 py-1.5 text-xs font-bold tabular-nums text-[var(--ink)]">
              Spread {result.summary.spreadMean > 0 ? '+' : ''}
              {result.summary.spreadMean.toFixed(1)}
            </div>
            <div className="text-[11px] text-[var(--mute)] tabular-nums">
              Total {result.summary.totalMean.toFixed(1)} ({result.summary.totalP10}–{result.summary.totalP90})
            </div>
            {result.realGame && (
              <div className="rounded bg-[var(--ink)] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                Real: {result.realGame.ptsLocal}–{result.realGame.ptsVisitante}
              </div>
            )}
          </div>

          <div>
            <div className="font-display text-xl sm:text-3xl font-extrabold text-[var(--rival)] leading-tight">
              {result.awayTeam}
            </div>
            <div className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums text-[var(--ink)]">
              {result.summary.awayMeanPts.toFixed(1)}
            </div>
            <div className="text-xs font-bold text-[var(--rival)] tabular-nums">
              {result.summary.awayWinPct.toFixed(1)}% victoria
            </div>
          </div>
        </div>

        {/* Win probability bar */}
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-200">
          <div
            className="bg-[var(--accent)]"
            style={{ width: `${result.summary.homeWinPct}%` }}
          />
          <div
            className="bg-[var(--rival)]"
            style={{ width: `${result.summary.awayWinPct}%` }}
          />
        </div>
      </section>

      {/* Controles Interactivos */}
      <section className="no-print sheet-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
          <div>
            <label className="font-semibold text-[var(--ink-2)]">Base de datos</label>
            <select
              value={form}
              onChange={(e) => setForm(e.target.value as 'sea' | 'l5')}
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[var(--hair)] bg-white px-2.5 font-semibold"
            >
              <option value="sea">Temporada completa</option>
              <option value="l5">Últimos 5 PJ</option>
            </select>
          </div>
          <div>
            <label className="flex justify-between font-semibold text-[var(--ink-2)]">
              <span>Pace</span>
              <span className="tabular-nums">{pace.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min="62"
              max="86"
              step="0.5"
              value={pace}
              onChange={(e) => setPace(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-semibold text-[var(--ink-2)]">
              <span>Localía (pts)</span>
              <span className="tabular-nums">{homeAdv > 0 ? '+' : ''}{homeAdv.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min="0"
              max="6"
              step="0.5"
              value={homeAdv}
              onChange={(e) => setHomeAdv(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-semibold text-[var(--ink-2)]">
              <span>Ajuste Of. {result.homeTeam.split(' ')[0]}</span>
              <span className="tabular-nums">{adjHome > 0 ? '+' : ''}{adjHome}</span>
            </label>
            <input
              type="range"
              min="-8"
              max="8"
              step="1"
              value={adjHome}
              onChange={(e) => setAdjHome(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-semibold text-[var(--ink-2)]">
              <span>Ajuste Of. {result.awayTeam.split(' ')[0]}</span>
              <span className="tabular-nums">{adjAway > 0 ? '+' : ''}{adjAway}</span>
            </label>
            <input
              type="range"
              min="-8"
              max="8"
              step="1"
              value={adjAway}
              onChange={(e) => setAdjAway(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--rival)]"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => reSimulate()}
            disabled={loading}
            className="pressable min-h-[40px] rounded-lg bg-[var(--accent)] px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Simulando...' : 'Re-simular 1.000 corridas'}
          </button>
          <button
            type="button"
            onClick={simulateOneRandom}
            className="pressable min-h-[40px] rounded-lg border border-[var(--hair)] bg-white px-4 text-xs font-semibold text-[var(--ink-2)] cursor-pointer"
          >
            Simular 1 partido aleatorio
          </button>
          {randomRun && (
            <div className="rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--accent)] tabular-nums">
              Sim #{randomRun.sim}: {result.homeTeam} {randomRun.homePts} – {randomRun.awayPts} {result.awayTeam}
              {randomRun.ot ? ' (OT)' : ''}
            </div>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        className="no-print grid grid-cols-2 gap-1 rounded-xl border border-[var(--hair)] bg-white p-1 sm:grid-cols-4"
      >
        {(
          [
            ['resumen', 'Simulador'],
            ['vsReal', 'Predicción vs Real'],
            ['referentes', 'Referentes'],
            ['detalle', 'Detalle 1.000 Sims'],
          ] as Array<[SimTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`pressable min-h-[42px] rounded-lg px-2 text-xs font-bold cursor-pointer ${
              tab === key
                ? 'bg-[var(--accent)] text-white shadow-xs'
                : 'text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Resumen Simulador */}
      {tab === 'resumen' && (
        <div className="grid gap-4 lg:grid-cols-2 panel-reveal">
          <div className="sheet-card p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Distribución de márgenes (Local − Visita)
            </h2>
            <svg viewBox="0 0 560 220" className="mt-3 w-full h-auto" role="img" aria-label="Histograma de márgenes">
              {result.marginHistogram.map((b, i) => {
                const barW = 54;
                const gap = 12;
                const x = 18 + i * (barW + gap);
                const barH = Math.max(4, (b.count / maxHist) * 150);
                const y = 180 - barH;
                return (
                  <g key={b.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="4"
                      fill={b.isHomeWin ? '#0E3A8A' : '#B42318'}
                      fillOpacity="0.88"
                    />
                    <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0B1220">
                      {b.count}
                    </text>
                    <text x={x + barW / 2} y={198} textAnchor="middle" fontSize="9.5" fill="#5D6B82">
                      {b.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="sheet-card overflow-hidden">
            <div className="border-b border-[var(--hair)] px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                Perfil Colectivo Proyectado
              </h2>
            </div>
            <table className="w-full border-collapse text-xs tabular-nums">
              <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                <tr className="border-b border-[var(--hair)]">
                  <th className="px-3 py-2 text-left">Métrica</th>
                  <th className="px-3 py-2 text-right text-[var(--accent)]">{result.homeTeam}</th>
                  <th className="px-3 py-2 text-right text-[var(--rival)]">{result.awayTeam}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hair)]">
                <tr>
                  <td className="px-3 py-2 font-semibold">ORtg proyectado</td>
                  <td className="px-3 py-2 text-right font-bold">{result.teamProjected.home.ortg.toFixed(1)}</td>
                  <td className="px-3 py-2 text-right font-bold">{result.teamProjected.away.ortg.toFixed(1)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">DRtg base</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.home.drtg.toFixed(1)}</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.away.drtg.toFixed(1)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">eFG%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.home.efgPct.toFixed(1)}%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.away.efgPct.toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">TOV%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.home.tovPct.toFixed(1)}%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.away.tovPct.toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">ORB%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.home.orbPct.toFixed(1)}%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.away.orbPct.toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-semibold">FTr</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.home.ftr.toFixed(1)}%</td>
                  <td className="px-3 py-2 text-right">{result.teamProjected.away.ftr.toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Predicción vs Real */}
      {tab === 'vsReal' && (
        <div className="sheet-card p-5 space-y-4 panel-reveal">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
            {result.realGame
              ? 'Validación Backtest sin Fuga de Datos'
              : 'Carga manual del marcador real (guardado en localStorage)'}
          </h2>

          {!result.realGame && (
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-xs font-semibold text-[var(--accent)]">
                  {result.homeTeam}
                </label>
                <input
                  type="number"
                  value={manualLocal}
                  onChange={(e) => saveManualScore(e.target.value, manualAway)}
                  placeholder="Puntos"
                  className="mt-1 block w-28 rounded-lg border border-[var(--hair)] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--rival)]">
                  {result.awayTeam}
                </label>
                <input
                  type="number"
                  value={manualAway}
                  onChange={(e) => saveManualScore(manualLocal, e.target.value)}
                  placeholder="Puntos"
                  className="mt-1 block w-28 rounded-lg border border-[var(--hair)] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          )}

          {hasCmp ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center tabular-nums">
              <div className={`rounded-lg p-3 ${cmpWinnerOk ? 'bg-[#CCFBF1] text-[#0F766E]' : 'bg-[#FEE2E2] text-[#B42318]'}`}>
                <div className="text-[10px] font-bold uppercase">Ganador</div>
                <div className="mt-1 font-display text-2xl font-extrabold">
                  {cmpWinnerOk ? 'Acertado ✓' : 'Fallado'}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
                <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Real vs Proy.</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)]">
                  {cmpLocal}–{cmpAway}
                </div>
                <div className="text-[10px] text-[var(--mute)]">
                  Proy. {result.summary.homeMeanPts.toFixed(1)}–{result.summary.awayMeanPts.toFixed(1)}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
                <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Error Margen</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)]">
                  {cmpMargin - result.summary.spreadMean > 0 ? '+' : ''}
                  {(cmpMargin - result.summary.spreadMean).toFixed(1)}
                </div>
              </div>
              <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
                <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Error Total</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)]">
                  {cmpTotal - result.summary.totalMean > 0 ? '+' : ''}
                  {(cmpTotal - result.summary.totalMean).toFixed(1)}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--mute)]">
              Ingresa el marcador final arriba para evaluar el acierto de la simulación.
            </p>
          )}
        </div>
      )}

      {/* Tab 3: Referentes */}
      {tab === 'referentes' && (
        <div className="space-y-4 panel-reveal">
          {selectedPlayer && (
            <div className="sheet-card p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[var(--ink)] leading-tight">
                    {selectedPlayer.camiseta ? `#${selectedPlayer.camiseta} ` : ''}
                    {selectedPlayer.jugador}
                  </h2>
                  <p className="text-[11px] text-[var(--mute)] tabular-nums">
                    {selectedPlayer.equipo} · {selectedPlayer.pjPrevios} PJ previos · {selectedPlayer.minProj.toFixed(1)} min proy. · Mediana {selectedPlayer.ptsMedian.toFixed(1)} pts · P10–P90: {selectedPlayer.ptsP10}–{selectedPlayer.ptsP90} · Mín–Máx: {selectedPlayer.ptsMin}–{selectedPlayer.ptsMax}
                  </p>
                </div>
                {result.realGame && selectedPlayer.realPts === undefined && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[var(--mute)]">
                    Sin minutos en el partido real
                  </span>
                )}
              </div>

              {/* Comparativa completa de los 6 valores simulados vs reales */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 text-center tabular-nums">
                {[
                  { label: 'PTS', sim: selectedPlayer.ptsMean, real: selectedPlayer.realPts, lowerBetter: false },
                  { label: 'REB', sim: selectedPlayer.rebMean, real: selectedPlayer.realReb, lowerBetter: false },
                  { label: 'AST', sim: selectedPlayer.astMean, real: selectedPlayer.realAst, lowerBetter: false },
                  { label: '3PM', sim: selectedPlayer.p3mMean, real: selectedPlayer.realP3m, lowerBetter: false },
                  { label: 'TOV', sim: selectedPlayer.tovMean, real: selectedPlayer.realTov, lowerBetter: true },
                  { label: 'EFF', sim: selectedPlayer.effMean, real: selectedPlayer.realEff, lowerBetter: false },
                ].map((stat) => {
                  const hasReal = stat.real !== undefined;
                  const diff = hasReal ? stat.real! - stat.sim : 0;
                  const isGood = hasReal ? (stat.lowerBetter ? diff <= 0 : diff >= 0) : false;
                  return (
                    <div
                      key={stat.label}
                      className="rounded-lg border border-[var(--hair)] bg-[var(--bg-subtle)] p-2.5"
                    >
                      <div className="text-[10px] font-bold uppercase text-[var(--mute)]">
                        {stat.label}
                      </div>
                      <div className="mt-1 flex items-baseline justify-center gap-1.5">
                        <span className="font-display text-2xl font-extrabold text-[var(--accent)] leading-none">
                          {stat.sim.toFixed(1)}
                        </span>
                        {hasReal && (
                          <span className="text-xs font-extrabold text-[var(--ink)]">
                            / {stat.real}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--mute)]">
                        {hasReal ? (
                          <span className={`font-bold ${isGood ? 'text-[#0F766E]' : 'text-[#B42318]'}`}>
                            Real Δ {diff > 0 ? '+' : ''}
                            {diff.toFixed(1)}
                          </span>
                        ) : (
                          'Proyectado'
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <svg viewBox="0 0 560 165" className="w-full h-auto" role="img" aria-label="Histograma individual de puntos">
                {(() => {
                  const mx = Math.max(1, ...selectedPlayer.ptsHistogram.map((b) => b.count));
                  return selectedPlayer.ptsHistogram.map((b, i) => {
                    const x = 22 + i * 74;
                    const barH = Math.max(3, (b.count / mx) * 110);
                    const y = 132 - barH;
                    const isReal =
                      selectedPlayer.realPts !== undefined &&
                      (b.start === 30
                        ? selectedPlayer.realPts >= 30
                        : selectedPlayer.realPts >= b.start && selectedPlayer.realPts < b.start + 5);
                    return (
                      <g key={b.bucket}>
                        <rect
                          x={x}
                          y={y}
                          width={58}
                          height={barH}
                          rx="4"
                          fill={isReal ? '#0B1220' : '#0E3A8A'}
                          fillOpacity={isReal ? 1 : 0.78}
                        />
                        <text x={x + 29} y={y - 4} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0B1220">
                          {b.count}
                        </text>
                        <text x={x + 29} y={148} textAnchor="middle" fontSize="9.5" fill={isReal ? '#0B1220' : '#5D6B82'} fontWeight={isReal ? '800' : '500'}>
                          {b.bucket}{isReal ? ' ★' : ''}
                        </text>
                      </g>
                    );
                  });
                })()}
              </svg>
            </div>
          )}

          {/* Filtro por equipo */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex gap-1 rounded-lg border border-[var(--hair)] bg-white p-1">
              {(
                [
                  ['all', `Todos (${allPlayers.length})`],
                  ['home', result.homeTeam.split(' ')[0]],
                  ['away', result.awayTeam.split(' ')[0]],
                ] as Array<['all' | 'home' | 'away', string]>
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPlayerTeamFilter(val)}
                  className={`pressable rounded-md px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    playerTeamFilter === val
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-[var(--mute)]">
              {result.realGame ? 'Formato: Simulado / Real' : 'Toca un jugador para ver su distribución'}
            </span>
          </div>

          <div className="sheet-card overflow-hidden">
            {/* Tarjetas móviles (< md) */}
            <div className="divide-y divide-[var(--hair)] md:hidden">
              {visiblePlayers.map((pl) => {
                const isSel =
                  selectedPlayer?.jugador === pl.jugador &&
                  selectedPlayer?.equipo === pl.equipo;
                return (
                  <button
                    key={`${pl.equipo}-${pl.jugador}`}
                    type="button"
                    onClick={() => setSelectedPlayer(pl)}
                    className={`w-full p-3.5 text-left text-xs tabular-nums cursor-pointer ${
                      isSel ? 'bg-[var(--accent-soft)]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-extrabold text-[var(--ink)]">
                        {pl.camiseta ? `#${pl.camiseta} ` : ''}{pl.jugador}
                      </div>
                      <span className="text-[10px] font-semibold text-[var(--mute)]">
                        {pl.equipo} · {pl.ptsP10}–{pl.ptsP90} pts
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                      {[
                        { l: 'PTS', s: pl.ptsMean, r: pl.realPts },
                        { l: 'REB', s: pl.rebMean, r: pl.realReb },
                        { l: 'AST', s: pl.astMean, r: pl.realAst },
                        { l: '3PM', s: pl.p3mMean, r: pl.realP3m },
                        { l: 'TOV', s: pl.tovMean, r: pl.realTov },
                        { l: 'EFF', s: pl.effMean, r: pl.realEff },
                      ].map((m) => (
                        <div key={m.l} className="rounded bg-[var(--bg-subtle)] px-1.5 py-1">
                          <div className="text-[9px] font-bold uppercase text-[var(--mute)]">{m.l}</div>
                          <div className="font-bold text-[var(--ink)]">
                            <span className="text-[var(--accent)]">{m.s.toFixed(1)}</span>
                            {result.realGame && (
                              <span className="text-[var(--mute)]"> / {m.r ?? '—'}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Tabla completa tablet/desktop (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-xs tabular-nums">
                <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                  <tr className="border-b border-[var(--hair)]">
                    <th className="sticky-col px-3 py-2 text-left">Jugador</th>
                    <th className="px-2 py-2 text-left">Equipo</th>
                    <th className="px-2 py-2 text-right">PTS {result.realGame ? '(S/R)' : ''}</th>
                    <th className="px-2 py-2 text-right">P10–P90</th>
                    <th className="px-2 py-2 text-right">REB {result.realGame ? '(S/R)' : ''}</th>
                    <th className="px-2 py-2 text-right">AST {result.realGame ? '(S/R)' : ''}</th>
                    <th className="px-2 py-2 text-right">3PM {result.realGame ? '(S/R)' : ''}</th>
                    <th className="px-2 py-2 text-right">TOV {result.realGame ? '(S/R)' : ''}</th>
                    <th className="px-3 py-2 text-right">EFF {result.realGame ? '(S/R)' : ''}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hair)]">
                  {visiblePlayers.map((pl) => {
                    const isSel =
                      selectedPlayer?.jugador === pl.jugador &&
                      selectedPlayer?.equipo === pl.equipo;
                    const renderCell = (sim: number, real?: number, bold = false) => (
                      <div className="leading-tight">
                        <span className={bold ? 'font-extrabold text-[var(--accent)]' : 'font-semibold text-[var(--ink-2)]'}>
                          {sim.toFixed(1)}
                        </span>
                        {result.realGame && (
                          <span className={`ml-1 ${bold ? 'font-extrabold text-[var(--ink)]' : 'font-bold text-[var(--ink)]'}`}>
                            / {real ?? '—'}
                          </span>
                        )}
                      </div>
                    );
                    return (
                      <tr
                        key={`${pl.equipo}-${pl.jugador}`}
                        onClick={() => setSelectedPlayer(pl)}
                        className={`cursor-pointer ${isSel ? 'bg-[var(--accent-soft)]' : ''}`}
                      >
                        <td className="sticky-col px-3 py-2 font-semibold text-[var(--ink)] whitespace-nowrap">
                          {pl.camiseta ? `#${pl.camiseta} ` : ''}{pl.jugador}
                        </td>
                        <td className="px-2 py-2 text-[var(--mute)] whitespace-nowrap">{pl.equipo}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">
                          {renderCell(pl.ptsMean, pl.realPts, true)}
                        </td>
                        <td className="px-2 py-2 text-right text-[var(--mute)] whitespace-nowrap">
                          {pl.ptsP10}–{pl.ptsP90}
                        </td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">
                          {renderCell(pl.rebMean, pl.realReb)}
                        </td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">
                          {renderCell(pl.astMean, pl.realAst)}
                        </td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">
                          {renderCell(pl.p3mMean, pl.realP3m)}
                        </td>
                        <td className="px-2 py-2 text-right whitespace-nowrap">
                          {renderCell(pl.tovMean, pl.realTov)}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {renderCell(pl.effMean, pl.realEff, true)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Detalle 1.000 Sims */}
      {tab === 'detalle' && (
        <div className="space-y-4 panel-reveal">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center tabular-nums">
            <div className="sheet-card p-3">
              <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Cerrados (≤5 pts)</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ink)]">
                {result.summary.closeGamesPct.toFixed(1)}%
              </div>
            </div>
            <div className="sheet-card p-3">
              <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Palizas (≥15 pts)</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ink)]">
                {result.summary.blowoutPct.toFixed(1)}%
              </div>
            </div>
            <div className="sheet-card p-3">
              <div className="text-[10px] font-bold uppercase text-[var(--mute)]">Prórrogas (OT)</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ink)]">
                {result.summary.otPct.toFixed(1)}%
              </div>
            </div>
            <div className="sheet-card p-3 flex items-center justify-center">
              <button
                type="button"
                onClick={exportCsv}
                className="pressable rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Descargar CSV (1.000)
              </button>
            </div>
          </div>

          <div className="sheet-card p-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
              Nube de marcadores simulados (Local vs. Visita)
            </h2>
            <svg viewBox="0 0 560 260" className="w-full h-auto" role="img" aria-label="Nube de marcadores">
              <rect x="44" y="16" width="496" height="214" fill="#F7F8FA" stroke="#CBD5E1" />
              {/* Equality diagonal */}
              <line x1="44" y1="230" x2="540" y2="16" stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 3" />
              {result.runs.slice(0, 600).map((r) => {
                const x = 44 + ((Math.max(50, Math.min(120, r.awayPts)) - 50) / 70) * 496;
                const y = 230 - ((Math.max(50, Math.min(120, r.homePts)) - 50) / 70) * 214;
                return (
                  <circle
                    key={r.sim}
                    cx={x}
                    cy={y}
                    r="2.4"
                    fill={r.margin > 0 ? '#0E3A8A' : '#B42318'}
                    fillOpacity="0.38"
                  />
                );
              })}
              {result.realGame && (
                <circle
                  cx={44 + ((Math.max(50, Math.min(120, result.realGame.ptsVisitante)) - 50) / 70) * 496}
                  cy={230 - ((Math.max(50, Math.min(120, result.realGame.ptsLocal)) - 50) / 70) * 214}
                  r="7"
                  fill="#0B1220"
                  stroke="#FACC15"
                  strokeWidth="2"
                />
              )}
              <text x="292" y="250" textAnchor="middle" fontSize="10" fill="#5D6B82">
                Puntos {result.awayTeam} (Visita)
              </text>
              <text
                x="14"
                y="123"
                textAnchor="middle"
                fontSize="10"
                fill="#5D6B82"
                transform="rotate(-90 14 123)"
              >
                Puntos {result.homeTeam} (Local)
              </text>
            </svg>
          </div>

          <div className="sheet-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hair)] px-4 py-2.5">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', 'Todos'],
                    ['home', 'Gana Local'],
                    ['away', 'Gana Visita'],
                    ['close', 'Cerrados'],
                    ['ot', 'OT'],
                    ['blowout', 'Paliza'],
                  ] as Array<[RunFilter, string]>
                ).map(([f, lbl]) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setRunFilter(f);
                      setPage(0);
                    }}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      runFilter === f
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-[var(--bg-page)] text-[var(--ink-2)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={simSearch}
                onChange={(e) => {
                  setSimSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Sim #"
                className="w-24 rounded-md border border-[var(--hair)] px-2 py-1 text-xs tabular-nums"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs tabular-nums">
                <thead className="bg-[var(--bg-subtle)] text-[10px] font-bold uppercase text-[var(--mute)]">
                  <tr className="border-b border-[var(--hair)]">
                    <th className="px-3 py-2 text-left">Sim</th>
                    <th className="px-2 py-2 text-right">{result.homeTeam.split(' ')[0]}</th>
                    <th className="px-2 py-2 text-right">{result.awayTeam.split(' ')[0]}</th>
                    <th className="px-2 py-2 text-right">Dif</th>
                    <th className="px-2 py-2 text-right">Total</th>
                    <th className="px-2 py-2 text-right">Pace</th>
                    <th className="px-3 py-2 text-right">OT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hair)]">
                  {pagedRuns.map((r) => (
                    <tr key={r.sim}>
                      <td className="px-3 py-1.5 font-semibold text-[var(--mute)]">#{r.sim}</td>
                      <td className={`px-2 py-1.5 text-right ${r.margin > 0 ? 'font-bold text-[var(--accent)]' : ''}`}>
                        {r.homePts}
                      </td>
                      <td className={`px-2 py-1.5 text-right ${r.margin < 0 ? 'font-bold text-[var(--rival)]' : ''}`}>
                        {r.awayPts}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {r.margin > 0 ? '+' : ''}{r.margin}
                      </td>
                      <td className="px-2 py-1.5 text-right">{r.total}</td>
                      <td className="px-2 py-1.5 text-right">{r.pace.toFixed(1)}</td>
                      <td className="px-3 py-1.5 text-right">{r.ot ? 'OT' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--hair)] bg-[var(--bg-subtle)] px-4 py-2 text-xs tabular-nums">
              <span>{filteredRuns.length} corridas</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded border border-[var(--hair)] bg-white px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Ant.
                </button>
                <span>
                  {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="rounded border border-[var(--hair)] bg-white px-2.5 py-1 disabled:opacity-40 cursor-pointer"
                >
                  Sig.
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
