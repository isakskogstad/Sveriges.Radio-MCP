import { describe, expect, test } from 'vitest';
import { rankByRelevance, scoreMatch } from '../src/lib/search.js';

const programs = [
  { name: 'P3 Nyheter', description: 'Nyheter för unga' },
  { name: 'Dokumentär i P1', description: 'Berättelser ur verkligheten' },
  { name: 'P3 Dokumentär', description: 'Sveriges största dokumentärpodd' },
  { name: 'Vetenskapsradion Historia', description: 'Program om historia' },
  { name: 'Konflikt', description: 'Utrikesmagasin med dokumentär ton' },
];

const rank = (query: string) =>
  rankByRelevance(
    programs,
    query,
    (p) => p.name,
    (p) => p.description
  ).map((p) => p.name);

describe('rankByRelevance', () => {
  test('ranks exact name matches first', () => {
    expect(rank('p3 dokumentär')[0]).toBe('P3 Dokumentär');
  });

  test('ranks name matches above description-only matches', () => {
    expect(rank('dokumentär')).toEqual(['Dokumentär i P1', 'P3 Dokumentär', 'Konflikt']);
  });

  test('requires every word of a multi-word query to match', () => {
    expect(rank('p3 historia')).toEqual([]);
    expect(rank('vetenskapsradion historia')).toEqual(['Vetenskapsradion Historia']);
  });

  test('returns nothing when nothing matches', () => {
    expect(rank('finns inte')).toEqual([]);
  });
});

describe('scoreMatch', () => {
  test('is case-insensitive and ignores empty queries', () => {
    expect(scoreMatch('EKOT', 'Ekot')).toBeGreaterThan(0);
    expect(scoreMatch('   ', 'Ekot')).toBe(0);
  });
});
