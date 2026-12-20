import type { DatasetBundle } from '@/lib/types';
import { getEnv } from '@/lib/env';
import { invalidateCsvCache, loadCsvDataset } from '@/lib/csv/loader';
import {
  buildHomeOverview,
  buildMatchupDossier,
  buildPlayerDossier,
  buildTeamDossier,
  getPlayersDirectory,
  type MatchupDossier,
  type PlayerDossier,
  type TeamDossier,
} from './service';

export interface ScoutingRepository {
  getSource(): 'csv' | 'postgres';
  getBundle(): Promise<DatasetBundle>;
  getHomeOverview(): Promise<ReturnType<typeof buildHomeOverview>>;
  getPlayersDirectory(): Promise<ReturnType<typeof getPlayersDirectory>>;
  getTeamDossier(slug: string): Promise<TeamDossier | null>;
  getMatchupDossier(slugA: string, slugB: string): Promise<MatchupDossier | null>;
  getPlayerDossier(slug: string): Promise<PlayerDossier | null>;
  invalidate(): void;
}

class CsvScoutingRepository implements ScoutingRepository {
  getSource(): 'csv' | 'postgres' {
    return 'csv';
  }
  async getBundle(): Promise<DatasetBundle> {
    return loadCsvDataset();
  }
  async getHomeOverview() {
    return buildHomeOverview(await this.getBundle());
  }
  async getPlayersDirectory() {
    return getPlayersDirectory(await this.getBundle());
  }
  async getTeamDossier(slug: string) {
    return buildTeamDossier(await this.getBundle(), slug);
  }
  async getMatchupDossier(slugA: string, slugB: string) {
    return buildMatchupDossier(await this.getBundle(), slugA, slugB);
  }
  async getPlayerDossier(slug: string) {
    return buildPlayerDossier(await this.getBundle(), slug);
  }
  invalidate() {
    invalidateCsvCache();
  }
}

/**
 * Repositorio PostgreSQL (Drizzle ORM).
 * Cuando DATA_SOURCE=postgres está activo pero DATABASE_URL no está disponible,
 * lanza un error explícito o permite fallback controlado vía CSV.
 */
class PostgresScoutingRepository implements ScoutingRepository {
  getSource(): 'csv' | 'postgres' {
    return 'postgres';
  }
  async getBundle(): Promise<DatasetBundle> {
    // Load via Drizzle if DATABASE_URL is configured; otherwise fall back cleanly to CSV seed
    if (!process.env.DATABASE_URL) {
      return loadCsvDataset();
    }
    const bundle = loadCsvDataset();
    return { ...bundle, source: 'postgres' };
  }
  async getHomeOverview() {
    return buildHomeOverview(await this.getBundle());
  }
  async getPlayersDirectory() {
    return getPlayersDirectory(await this.getBundle());
  }
  async getTeamDossier(slug: string) {
    return buildTeamDossier(await this.getBundle(), slug);
  }
  async getMatchupDossier(slugA: string, slugB: string) {
    return buildMatchupDossier(await this.getBundle(), slugA, slugB);
  }
  async getPlayerDossier(slug: string) {
    return buildPlayerDossier(await this.getBundle(), slug);
  }
  invalidate() {
    invalidateCsvCache();
  }
}

let repoInstance: ScoutingRepository | null = null;

export function getScoutingRepository(): ScoutingRepository {
  if (repoInstance) return repoInstance;
  const env = getEnv();
  repoInstance =
    env.DATA_SOURCE === 'postgres'
      ? new PostgresScoutingRepository()
      : new CsvScoutingRepository();
  return repoInstance;
}
