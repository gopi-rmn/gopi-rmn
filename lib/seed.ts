import type { DraftDelivery, Package } from './types';

// 24 fictional Ottawa-area stops for the in-app demo. Three addresses carry
// more than one package (409 Cooper St gets a second parcel appended in
// seedDemoRoute so it exercises consolidation, not just a pre-merged count),
// and stop #7 is a pickup linked to delivery #12.

export interface DemoStopSeed {
  address: string;
  town: string;
  postal: string;
  lat: number;
  lng: number;
  packageCount: number;
  kind?: 'delivery' | 'pickup';
  linkedIndex?: number; // index (1-based, in this array) of the delivery it precedes
  alias?: string;
  zoneLabel?: string;
}

export const OTTAWA_DEMO_STOPS: DemoStopSeed[] = [
  { address: '118 Somerset St W', town: 'Ottawa', postal: 'K2P 0H2', lat: 45.4126, lng: -75.6956, packageCount: 1, zoneLabel: 'Downtown' },
  { address: '2714 Baseline Rd', town: 'Ottawa', postal: 'K2H 7B7', lat: 45.3467, lng: -75.7889, packageCount: 2, alias: 'Back door', zoneLabel: 'Nepean' },
  { address: '55 Bank St', town: 'Ottawa', postal: 'K1P 5N1', lat: 45.4225, lng: -75.6919, packageCount: 1, zoneLabel: 'Downtown' },
  { address: '409 Cooper St', town: 'Ottawa', postal: 'K2P 0G6', lat: 45.4139, lng: -75.6924, packageCount: 1, zoneLabel: 'Downtown' },
  { address: '1355 Bank St', town: 'Ottawa', postal: 'K1H 8K7', lat: 45.3903, lng: -75.6875, packageCount: 1, zoneLabel: 'Alta Vista' },
  { address: '2210 Gladwin Cres', town: 'Ottawa', postal: 'K1B 5N1', lat: 45.4304, lng: -75.5966, packageCount: 1, zoneLabel: 'Gloucester' },
  { address: '1500 Bank St', town: 'Ottawa', postal: 'K1H 7Z2', lat: 45.3866, lng: -75.6866, packageCount: 1, kind: 'pickup', linkedIndex: 12, zoneLabel: 'Alta Vista' },
  { address: '75 Albert St', town: 'Ottawa', postal: 'K1P 5E7', lat: 45.4212, lng: -75.6975, packageCount: 1, zoneLabel: 'Downtown' },
  { address: '900 Greenbank Rd', town: 'Ottawa', postal: 'K2J 1B5', lat: 45.2944, lng: -75.7717, packageCount: 1, zoneLabel: 'Barrhaven' },
  { address: '3777 Strandherd Dr', town: 'Ottawa', postal: 'K2J 4G7', lat: 45.2734, lng: -75.7517, packageCount: 1, zoneLabel: 'Barrhaven' },
  { address: '240 Sparks St', town: 'Ottawa', postal: 'K1P 5R8', lat: 45.4222, lng: -75.6993, packageCount: 1, zoneLabel: 'Downtown' },
  { address: '1547 Merivale Rd', town: 'Ottawa', postal: 'K2G 3J4', lat: 45.3506, lng: -75.7264, packageCount: 1, zoneLabel: 'Nepean' },
  { address: '117 York St', town: 'Ottawa', postal: 'K1N 5T5', lat: 45.4292, lng: -75.6931, packageCount: 1, zoneLabel: 'ByWard Market' },
  { address: '2210 Riverside Dr', town: 'Ottawa', postal: 'K1H 7X2', lat: 45.3729, lng: -75.6716, packageCount: 1, zoneLabel: 'Alta Vista' },
  { address: '1274 Wellington St W', town: 'Ottawa', postal: 'K1Y 3A9', lat: 45.3978, lng: -75.7273, packageCount: 1, zoneLabel: 'Westboro' },
  { address: '363 Richmond Rd', town: 'Ottawa', postal: 'K2A 0E7', lat: 45.3903, lng: -75.7407, packageCount: 1, zoneLabel: 'Westboro' },
  { address: '2148 Carling Ave', town: 'Ottawa', postal: 'K2A 1H2', lat: 45.3626, lng: -75.7647, packageCount: 1, zoneLabel: 'Nepean' },
  { address: '1980 Ogilvie Rd', town: 'Gloucester', postal: 'K1J 8M4', lat: 45.4315, lng: -75.6135, packageCount: 1, zoneLabel: 'Gloucester' },
  { address: '2210 St Laurent Blvd', town: 'Ottawa', postal: 'K1G 4J8', lat: 45.4102, lng: -75.6299, packageCount: 1, zoneLabel: 'Alta Vista' },
  { address: '145 Loretta Ave N', town: 'Ottawa', postal: 'K1Y 3C7', lat: 45.4023, lng: -75.7241, packageCount: 1, zoneLabel: 'Westboro' },
  { address: '3060 Carling Ave', town: 'Nepean', postal: 'K2H 5A9', lat: 45.3497, lng: -75.8043, packageCount: 1, zoneLabel: 'Nepean' },
  { address: '870 Meadowlands Dr', town: 'Ottawa', postal: 'K2C 3P3', lat: 45.3506, lng: -75.7458, packageCount: 1, zoneLabel: 'Nepean' },
  { address: '20 Colonnade Rd', town: 'Ottawa', postal: 'K2E 7M6', lat: 45.3355, lng: -75.7317, packageCount: 1, zoneLabel: 'Nepean' },
  { address: '4438 Bank St', town: 'Gloucester', postal: 'K1T 3W6', lat: 45.3079, lng: -75.6236, packageCount: 1, zoneLabel: 'Gloucester' },
];

export const OTTAWA_HOME_BASE = { label: '21 Elm St, Ottawa ON', coord: { lat: 45.4098, lng: -75.6913 } };

export function buildDemoDeliveries(): DraftDelivery[] {
  return OTTAWA_DEMO_STOPS.map((s, i) => {
    const packages: Package[] = Array.from({ length: s.packageCount }).map((_, p) => ({
      id: `pkg_${i}_${p}`,
      trackingId: `RP${(1000 + i * 7 + p).toString()}`,
      size: 'M',
      weightKg: 1.2,
      priority: false,
      colour: 'slate',
      colourLabel: 'Unassigned',
    }));
    return {
      id: `demo_${i + 1}`,
      address: s.address,
      town: s.town,
      postal: s.postal,
      coord: { lat: s.lat, lng: s.lng },
      packageCount: s.packageCount,
      alias: s.alias,
      addressVerification: 'verified',
      kind: s.kind ?? 'delivery',
      linkedDeliveryId: s.linkedIndex ? `demo_${s.linkedIndex}` : undefined,
      __packages: packages,
    } as DraftDelivery & { __packages: Package[] };
  });
}
