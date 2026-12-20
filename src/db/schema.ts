import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const games = pgTable('games', {
  id: integer('id').primaryKey(),
  fecha: text('fecha').notNull(),
  seasonSortKey: integer('season_sort_key').notNull().default(1001),
  fase: text('fase').notNull().default('Clasificatorio LUB 26/27'),
  sede: text('sede').notNull().default(''),
  homeTeam: text('home_team').notNull(),
  homeCode: text('home_code').notNull().default(''),
  homeScore: integer('home_score').notNull(),
  awayTeam: text('away_team').notNull(),
  awayCode: text('away_code').notNull().default(''),
  awayScore: integer('away_score').notNull(),
  homeCoach: text('home_coach').notNull().default(''),
  awayCoach: text('away_coach').notNull().default(''),
  q1Home: integer('q1_home').notNull().default(0),
  q1Away: integer('q1_away').notNull().default(0),
  q2Home: integer('q2_home').notNull().default(0),
  q2Away: integer('q2_away').notNull().default(0),
  q3Home: integer('q3_home').notNull().default(0),
  q3Away: integer('q3_away').notNull().default(0),
  q4Home: integer('q4_home').notNull().default(0),
  q4Away: integer('q4_away').notNull().default(0),
  otHome: integer('ot_home').notNull().default(0),
  otAway: integer('ot_away').notNull().default(0),
  isOt: boolean('is_ot').notNull().default(false),
  leadChanges: integer('lead_changes').notNull().default(0),
  ties: integer('ties').notNull().default(0),
  referee1: text('referee_1').notNull().default(''),
  referee2: text('referee_2').notNull().default(''),
  referee3: text('referee_3').notNull().default(''),
  sourceUrl: text('source_url').notNull().default(''),
  rawJson: jsonb('raw_json'),
  syncedAt: timestamp('synced_at').defaultNow().notNull(),
});

export const teamGameStats = pgTable(
  'team_game_stats',
  {
    id: serial('id').primaryKey(),
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    fecha: text('fecha').notNull(),
    team: text('team').notNull(),
    code: text('code').notNull().default(''),
    opponent: text('opponent').notNull(),
    isHome: boolean('is_home').notNull(),
    won: boolean('won').notNull(),
    pts: integer('pts').notNull(),
    ptsRival: integer('pts_rival').notNull(),
    fgm: integer('fgm').notNull().default(0),
    fga: integer('fga').notNull().default(0),
    p2m: integer('p2m').notNull().default(0),
    p2a: integer('p2a').notNull().default(0),
    p3m: integer('p3m').notNull().default(0),
    p3a: integer('p3a').notNull().default(0),
    ftm: integer('ftm').notNull().default(0),
    fta: integer('fta').notNull().default(0),
    ro: integer('ro').notNull().default(0),
    rd: integer('rd').notNull().default(0),
    rebTot: integer('reb_tot').notNull().default(0),
    rebTeam: integer('reb_team').notNull().default(0),
    ast: integer('ast').notNull().default(0),
    tov: integer('tov').notNull().default(0),
    stl: integer('stl').notNull().default(0),
    blk: integer('blk').notNull().default(0),
    pf: integer('pf').notNull().default(0),
    pfr: integer('pfr').notNull().default(0),
    ptsPaint: integer('pts_paint').notNull().default(0),
    ptsOffTov: integer('pts_off_tov').notNull().default(0),
    ptsSecondChance: integer('pts_second_chance').notNull().default(0),
    ptsFastbreak: integer('pts_fastbreak').notNull().default(0),
    ptsBench: integer('pts_bench').notNull().default(0),
    maxLead: integer('max_lead').notNull().default(0),
    maxRun: integer('max_run').notNull().default(0),
    minLeading: doublePrecision('min_leading').notNull().default(0),
    estPossessions: doublePrecision('est_possessions').notNull().default(0),
    efgPct: doublePrecision('efg_pct').notNull().default(0),
    tsPct: doublePrecision('ts_pct').notNull().default(0),
    ortg: doublePrecision('ortg').notNull().default(0),
    drtg: doublePrecision('drtg').notNull().default(0),
    eff: integer('eff').notNull().default(0),
  },
  (t) => [uniqueIndex('team_game_stats_game_team_idx').on(t.gameId, t.team)]
);

export const playerGameStats = pgTable(
  'player_game_stats',
  {
    id: serial('id').primaryKey(),
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    fecha: text('fecha').notNull(),
    team: text('team').notNull(),
    opponent: text('opponent').notNull(),
    isHome: boolean('is_home').notNull(),
    playerName: text('player_name').notNull(),
    jersey: text('jersey').notNull().default(''),
    position: text('position').notNull().default(''),
    isStarter: boolean('is_starter').notNull().default(false),
    minutesDec: doublePrecision('minutes_dec').notNull().default(0),
    pts: integer('pts').notNull().default(0),
    fgm: integer('fgm').notNull().default(0),
    fga: integer('fga').notNull().default(0),
    p2m: integer('p2m').notNull().default(0),
    p2a: integer('p2a').notNull().default(0),
    p3m: integer('p3m').notNull().default(0),
    p3a: integer('p3a').notNull().default(0),
    ftm: integer('ftm').notNull().default(0),
    fta: integer('fta').notNull().default(0),
    orb: integer('orb').notNull().default(0),
    drb: integer('drb').notNull().default(0),
    reb: integer('reb').notNull().default(0),
    ast: integer('ast').notNull().default(0),
    tov: integer('tov').notNull().default(0),
    stl: integer('stl').notNull().default(0),
    blk: integer('blk').notNull().default(0),
    blkRec: integer('blk_rec').notNull().default(0),
    pf: integer('pf').notNull().default(0),
    pfr: integer('pfr').notNull().default(0),
    plusMinus: integer('plus_minus').notNull().default(0),
    eff: integer('eff').notNull().default(0),
    efgPct: doublePrecision('efg_pct').notNull().default(0),
    tsPct: doublePrecision('ts_pct').notNull().default(0),
  },
  (t) => [
    uniqueIndex('player_game_stats_game_team_player_idx').on(
      t.gameId,
      t.team,
      t.playerName
    ),
  ]
);

export const shots = pgTable(
  'shots',
  {
    id: serial('id').primaryKey(),
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    actionNumber: integer('action_number').notNull(),
    fecha: text('fecha').notNull(),
    team: text('team').notNull(),
    defenderTeam: text('defender_team').notNull().default(''),
    playerShort: text('player_short').notNull().default(''),
    playerFull: text('player_full').notNull().default(''),
    jersey: text('jersey').notNull().default(''),
    period: integer('period').notNull().default(1),
    shotType: text('shot_type').notNull(),
    subtype: text('subtype').notNull().default(''),
    made: boolean('made').notNull(),
    x: doublePrecision('x').notNull(),
    y: doublePrecision('y').notNull(),
    zone: text('zone').notNull(),
    distM: doublePrecision('dist_m').notNull(),
    shotPoints: integer('shot_points').notNull(),
  },
  (t) => [uniqueIndex('shots_game_action_idx').on(t.gameId, t.actionNumber)]
);

export const pbpEvents = pgTable(
  'pbp_events',
  {
    id: serial('id').primaryKey(),
    gameId: integer('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    actionNumber: integer('action_number').notNull(),
    period: integer('period').notNull(),
    clock: text('clock').notNull(),
    scoreHome: integer('score_home').notNull().default(0),
    scoreAway: integer('score_away').notNull().default(0),
    lead: integer('lead').notNull().default(0),
    team: text('team').notNull().default(''),
    playerShort: text('player_short').notNull().default(''),
    jersey: text('jersey').notNull().default(''),
    action: text('action').notNull(),
    subtype: text('subtype').notNull().default(''),
    success: integer('success').notNull().default(0),
    qualifiers: text('qualifiers').notNull().default(''),
  },
  (t) => [uniqueIndex('pbp_game_action_idx').on(t.gameId, t.actionNumber)]
);

export const teamSanctions = pgTable('team_sanctions', {
  team: text('team').primaryKey(),
  pointsDelta: integer('points_delta').notNull().default(0),
  note: text('note').notNull().default('Sanción administrativa FUBB'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const syncLogs = pgTable('sync_logs', {
  id: serial('id').primaryKey(),
  source: text('source').notNull(),
  status: text('status').notNull(),
  gamesProcessed: integer('games_processed').notNull().default(0),
  message: text('message').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
