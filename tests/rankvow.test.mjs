import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES, KNOWN_GAMES, DEFAULT_GAME, ranksFor, ranksDescending, rankIndex, isRank, maxPlayersNeeded, isSquadGame, rankIntensity, formatRankRange } from '../src/lib/ranks.ts';
import { challengeFor, needsChallengeShot, challengeSummary } from '../src/lib/challenge.ts';
import { hammingDistance } from '../src/lib/image-hash.ts';

test('active games and legacy ladder remain distinct', () => {
  assert.deepEqual([...GAMES], ['Tekken 8', 'Valorant']);
  assert.equal(DEFAULT_GAME, 'Tekken 8');
  assert.ok(KNOWN_GAMES.includes('Apex Legends'));
  assert.ok(!GAMES.includes('Apex Legends'));
});

test('each known ladder is ordered, unique and uses one-based indexes', () => {
  for (const game of KNOWN_GAMES) {
    const ladder = ranksFor(game);
    assert.equal(new Set(ladder).size, ladder.length);
    ladder.forEach((rank, i) => assert.equal(rankIndex(game, rank), i + 1));
    assert.equal(rankIndex(game, 'not a rank'), 0);
    assert.equal(isRank(game, null), false);
    assert.deepEqual(ranksDescending(game), [...ladder].reverse());
  }
});

test('client rank ladders match the current SQL definition', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0012_valorant.sql', import.meta.url), 'utf8');
  const implementation = sql.slice(sql.indexOf('create or replace function public.rank_index'), sql.indexOf('$fn$;', sql.indexOf('create or replace function public.rank_index')));
  const arrays = [...implementation.matchAll(/array\s*\[([\s\S]*?)\]::text\[\]/g)].map(match => [...match[1].matchAll(/'([^']+)'/g)].map(x => x[1]));
  assert.equal(arrays.length, 3);
  ['Tekken 8', 'Valorant', 'Apex Legends'].forEach((game, i) => assert.deepEqual([...ranksFor(game)], arrays[i]));
});

test('matchmaking capacity respects game mechanics', () => {
  assert.equal(maxPlayersNeeded('Tekken 8'), 1);
  assert.equal(isSquadGame('Tekken 8'), false);
  assert.equal(maxPlayersNeeded('Valorant'), 4);
  assert.equal(isSquadGame('Valorant'), true);
  assert.equal(maxPlayersNeeded('Apex Legends'), 2);
  assert.equal(formatRankRange('Radiant', 'Radiant'), 'Radiant');
  assert.equal(rankIntensity('Valorant', 'Radiant'), 'elite');
});

test('verification instructions use the appropriate game-specific format', () => {
  const code = 'ABC234';
  assert.deepEqual(challengeFor('Tekken 8', code), {kind:'text', code, value:'RV-ABC234'});
  assert.deepEqual(challengeFor('Valorant', code), {kind:'crosshair', code, value:'RV-ABC234'});
  assert.equal(needsChallengeShot('Tekken 8'), false);
  assert.equal(needsChallengeShot('Valorant'), true);
  const legacy = challengeFor('Apex Legends', code);
  assert.equal(legacy.kind, 'trackers');
  assert.equal(new Set(legacy.value).size, 3);
  assert.deepEqual(challengeFor('Apex Legends', code), legacy);
  assert.equal(challengeSummary('Tekken 8', null), 'No challenge on file');
});

test('valid 64-bit average hashes compare by bit distance', () => {
  assert.equal(hammingDistance('0000000000000000','0000000000000000'), 0);
  assert.equal(hammingDistance('0000000000000000','ffffffffffffffff'), 64);
  assert.equal(hammingDistance('0000000000000000','0000000000000001'), 1);
  assert.equal(hammingDistance('0','00'), Number.MAX_SAFE_INTEGER);
});
