import { expect, test } from 'vitest';
import { compact } from '../src/lib/compact.js';

test('removes image fields, statistics keys and empty strings but keeps data', () => {
  const input = {
    copyright: 'SR',
    channels: [
      {
        id: 132,
        name: 'P1',
        image: 'https://img',
        color: '31a1bd',
        phone: '',
        liveaudio: { id: 132, url: 'https://stream', statkey: '/app' },
        archived: false,
        count: 0,
      },
    ],
  };
  expect(compact(input)).toEqual({
    channels: [{ id: 132, name: 'P1', liveaudio: { id: 132, url: 'https://stream' }, archived: false, count: 0 }],
  });
  expect(input.channels[0].image).toBe('https://img');
});
