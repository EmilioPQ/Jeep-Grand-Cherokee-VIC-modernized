// Visible copy for the VIC. Gear letters and transfer-case codes stay as
// codes; everything else on the glass comes through t().

const STORAGE_KEY = 'vic.language';

const STRINGS = {
  en: {
    'fuel': 'FUEL',
    'none': 'No warnings',
    'more': '+{n} more',
    'callout.open': 'Open',
    'callout.fl': 'Driver door',
    'callout.fr': 'Passenger door',
    'callout.rl': 'Rear left door',
    'callout.rr': 'Rear right door',
    'callout.liftgate': 'Liftgate',
    'door.fl': 'Driver door ajar',
    'door.fr': 'Passenger door ajar',
    'door.rl': 'Rear left door ajar',
    'door.rr': 'Rear right door ajar',
    'door.liftgate': 'Liftgate ajar',
    'warn.airbag': 'Airbag',
    'warn.brake': 'Brake',
    'warn.checkGauges': 'Check gauges',
    'warn.seatbelt': 'Seat belt',
    'warn.service4wd': 'Service 4WD',
    'warn.engine': 'Check engine',
    'warn.oil': 'Oil pressure',
    'warn.oilLevel': 'Check oil level',
    'warn.coolant': 'Coolant',
    'warn.coolantLevel': 'Coolant level low',
    'warn.checkBattery': 'Check battery',
    'warn.lowFuel': 'Low fuel',
    'warn.abs': 'ABS',
    'warn.washer': 'Washer level low',
    'warn.washerSensor': 'Washer sensor',
    'warn.coolantSensor': 'Coolant sensor',
    'warn.brakeLamp': 'Brake lamp',
    'warn.rearLamp': 'Rear lamp failure',
    'warn.turnSignal': 'Turn signal on',
    'service.in': 'Service in',
    'service.overdue': 'Service',
    'service.due': 'Due',
    'unit.mi': 'mi',
    'unit.temp': '°F',
    'clock.am': 'AM',
    'clock.pm': 'PM',
    'trip.compass': 'Compass',
    'trip.outside': 'Outside',
    'trip.economy': 'Fuel economy',
    'trip.avg': 'Avg mpg',
    'trip.instant': 'Instant mpg',
    'trip.range': 'Miles to empty',
    'trip.elapsed': 'Elapsed',
    'trip.summary': 'Trip',
    'trip.toEmpty': 'To empty',
    'trip.instantShort': 'Instant',
    'menu.title': 'Trip',
    'menu.compass': 'Compass',
    'menu.economy': 'Fuel economy',
    'menu.range': 'Miles to empty',
    'menu.elapsed': 'Elapsed time',
    'menu.summary': 'Trip',
    'menu.language': 'Language / Idioma',
    'menu.daynight': 'Day/Night',
    'lang.en': 'English',
    'lang.es': 'Español',
    'daynight.auto': 'AUTO',
    'daynight.day': 'DAY',
    'daynight.night': 'NIGHT',
    'tcase.2WD': '2WD',
    'tcase.4PT': '4WD part-time',
    'tcase.4Hi': '4WD high',
    'tcase.N': 'Neutral',
    'tcase.4Lo': '4Lo',
    'aria.vic': 'Vehicle information',
    'aria.tcase': 'Transfer case',
    'aria.trip': 'Trip computer',
    'aria.menu': 'Trip pages',
    'aria.menuBtn': 'Menu',
    'menu.close': 'Close',
  },
  es: {
    'fuel': 'COMB.',
    'none': 'Sin avisos',
    'more': '+{n} más',
    'callout.open': 'Abierta',
    'callout.fl': 'Conductor',
    'callout.fr': 'Pasajero',
    'callout.rl': 'Trasera izq.',
    'callout.rr': 'Trasera der.',
    'callout.liftgate': 'Compuerta',
    'door.fl': 'Puerta del conductor abierta',
    'door.fr': 'Puerta del pasajero abierta',
    'door.rl': 'Puerta trasera izquierda abierta',
    'door.rr': 'Puerta trasera derecha abierta',
    'door.liftgate': 'Compuerta abierta',
    'warn.airbag': 'Bolsa de aire',
    'warn.brake': 'Freno',
    'warn.checkGauges': 'Revisar indicadores',
    'warn.seatbelt': 'Cinturón',
    'warn.service4wd': 'Servicio 4x4',
    'warn.engine': 'Revisar motor',
    'warn.oil': 'Presión de aceite',
    'warn.oilLevel': 'Revisar nivel de aceite',
    'warn.coolant': 'Refrigerante',
    'warn.coolantLevel': 'Nivel de refrigerante bajo',
    'warn.checkBattery': 'Batería',
    'warn.lowFuel': 'Combustible bajo',
    'warn.abs': 'ABS',
    'warn.washer': 'Nivel de líquido limpiaparabrisas',
    'warn.washerSensor': 'Sensor de limpiaparabrisas',
    'warn.coolantSensor': 'Sensor de refrigerante',
    'warn.brakeLamp': 'Luz de freno',
    'warn.rearLamp': 'Falla de luz trasera',
    'warn.turnSignal': 'Direccional encendida',
    'service.in': 'Servicio en',
    'service.overdue': 'Servicio',
    'service.due': 'Ahora',
    'unit.mi': 'mi',
    'unit.temp': '°F',
    'clock.am': 'a. m.',
    'clock.pm': 'p. m.',
    'trip.compass': 'Brújula',
    'trip.outside': 'Afuera',
    'trip.economy': 'Rendimiento',
    'trip.avg': 'Prom. mpg',
    'trip.instant': 'Inst. mpg',
    'trip.range': 'Millas para vacío',
    'trip.elapsed': 'Transcurrido',
    'trip.summary': 'Viaje',
    'trip.toEmpty': 'Para vacío',
    'trip.instantShort': 'Instant.',
    'menu.title': 'Viaje',
    'menu.compass': 'Brújula',
    'menu.economy': 'Rendimiento',
    'menu.range': 'Millas para vacío',
    'menu.elapsed': 'Tiempo transcurrido',
    'menu.summary': 'Viaje',
    'menu.language': 'Language / Idioma',
    'menu.daynight': 'Día/Noche',
    'lang.en': 'English',
    'lang.es': 'Español',
    'daynight.auto': 'AUTO',
    'daynight.day': 'DÍA',
    'daynight.night': 'NOCHE',
    'tcase.2WD': '2WD',
    'tcase.4PT': '4x4 parcial',
    'tcase.4Hi': '4x4 alta',
    'tcase.N': 'Neutral',
    'tcase.4Lo': '4x4 baja',
    'aria.vic': 'Información del vehículo',
    'aria.tcase': 'Caja de transferencia',
    'aria.trip': 'Computadora de viaje',
    'aria.menu': 'Páginas de viaje',
    'aria.menuBtn': 'Menú',
    'menu.close': 'Cerrar',
  },
};

let language = 'en';

export function getLanguage() {
  return language;
}

export function t(key, vars) {
  const table = STRINGS[language] || STRINGS.en;
  let text = table[key] ?? STRINGS.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function setLanguage(code, { persist = true } = {}) {
  const next = code === 'es' ? 'es' : 'en';
  language = next;
  document.documentElement.lang = next === 'es' ? 'es-MX' : 'en';
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* private mode */ }
  }
  return next;
}

export function initLanguage(params) {
  const fromUrl = params?.get?.('lang');
  if (fromUrl === 'es' || fromUrl === 'en') return setLanguage(fromUrl);
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'es' || stored === 'en') return setLanguage(stored);
  } catch { /* private mode */ }
  return setLanguage('en', { persist: false });
}
