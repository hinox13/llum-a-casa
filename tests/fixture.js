import { hours } from '../js/prices.js'
export function fixture(d) {
  const values = hours(d).map((t, i) => ({
    datetime: new Date(t).toISOString(),
    value:
      [
        112, 95, 89, 80, 74, 86, 106, 131, 164, 150, 106, 84, 66, 54, 49, 58,
        77, 114, 145, 176, 185, 158, 132, 120, 105,
      ][i] * (d.endsWith('19') ? 1 : 0.87),
  }))
  return {
    data: { attributes: { title: 'Mercado peninsular' } },
    included: [
      { id: '600' },
      {
        id: '1001',
        type: 'PVPC',
        attributes: {
          title: 'PVPC',
          magnitude: 'price',
          'last-update': '2026-12-18T20:45:00+01:00',
          values,
        },
      },
    ],
  }
}
