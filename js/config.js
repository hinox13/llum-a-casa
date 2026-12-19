export const config = {
  name: 'Llum',
  locale: 'es-ES',
  zone: 'Europe/Madrid',
  provider:
    'https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real',
  area: {
    geo_trunc: 'electric_system',
    geo_limit: 'peninsular',
    geo_ids: '8741',
  },
  unit: 'c€/kWh', // o €/kWh
  correctionMinutes: 120,
  watchFrom: 20,
  watchMinutes: 5,
  timeoutSeconds: 15,
  retrySeconds: 30,
  night: { enabled: false, from: 23, until: 7, brightness: 0.55 },
  thirds: [1 / 3, 2 / 3],
  flatRangeMWh: 1,
  appliances: { Lavadora: 2, Lavavajillas: 3 },
  wakeLock: true,
  debug: false,
}
