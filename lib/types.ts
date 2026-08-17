// Data model — mirrors Build Bible Chapter 02 field-for-field so the mobile
// app and the future cloud tables line up without translation.

export interface Coord {
  lat: number;
  lng: number;
}

export interface LabeledPoint {
  label: string;
  coord: Coord;
}

export interface Profile {
  name: string;
  vehicle: string;
  homeBase?: LabeledPoint;
  onboarded: boolean;
  theme: 'light' | 'dark' | 'system';
}

export type RouteStatus = 'draft' | 'optimized' | 'in_progress' | 'complete';
export type StopStatus = 'pending' | 'delivered' | 'failed' | 'skipped';
export type AddressVerification = 'verified' | 'needs_review' | 'manual';
export type StopKind = 'delivery' | 'pickup';
export type Priority = 'normal' | 'high' | 'urgent';
export type EndMode = 'same' | 'different' | 'open' | 'home_base' | 'highway';
export type RouteStrategy =
  | 'fastest'
  | 'shortest'
  | 'fuel'
  | 'business_first'
  | 'apartment_first'
  | 'apartment_last'
  | 'rural_first';
export type MapsProvider = 'google' | 'apple';
export type OrgColour = 'red' | 'amber' | 'green' | 'blue' | 'violet' | 'slate';

export const STOP_COLOURS = [
  { name: 'Red', hex: '#dc2626' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Green', hex: '#16a34a' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Purple', hex: '#7c3aed' },
  { name: 'Gray', hex: '#6b7280' },
] as const;

export interface Package {
  id: string;
  trackingId: string;
  size: 'S' | 'M' | 'L' | 'XL';
  weightKg: number;
  priority: boolean;
  colour: OrgColour;
  colourLabel: string;
  position?: string;
  zoneId?: string;
  positionId?: string;
  note?: string;
}

export interface Stop {
  id: string;
  seq: number;
  address: string;
  town: string;
  postal: string;
  province?: string;
  coord: Coord;
  window?: { start: string; end: string };
  packages: Package[];
  status: StopStatus;
  failureReason?: string;
  arrivedAt?: string;
  completedAt?: string;
  proof?: { photo?: string; signature?: string };
  confidence?: number;
  addressVerification?: AddressVerification;
  placeId?: string;
  formattedAddress?: string;
  note?: string;
  addedMidRoute?: boolean;
  unit?: string;
  alias?: string;
  priority?: Priority;
  zoneId?: string;
  positionId?: string;
  kind?: StopKind;
  linkedDeliveryStopId?: string;
  customColor?: string;
  phone?: string;
  serviceTimeMin?: number;
  recurringWeekdays?: number[];
}

export interface DeliveryZone {
  id: string;
  name: string;
  colour: OrgColour;
  label: string;
  basis: 'postal' | 'postal_prefix' | 'town' | 'sequence' | 'manual';
  match?: string;
}

export const DEFAULT_ZONE: DeliveryZone = {
  id: 'zone_default',
  name: 'Unassigned',
  colour: 'slate',
  label: '—',
  basis: 'manual',
};

export interface VehiclePositionRecord {
  id: string;
  name: string;
  colour: OrgColour;
  label: string;
}

export const DEFAULT_POSITIONS: VehiclePositionRecord[] = [
  { id: 'pos_front', name: 'Front', colour: 'blue', label: 'F' },
  { id: 'pos_passenger', name: 'Passenger seat', colour: 'amber', label: 'P' },
  { id: 'pos_left', name: 'Left side', colour: 'violet', label: 'L' },
  { id: 'pos_right', name: 'Right side', colour: 'green', label: 'R' },
  { id: 'pos_middle', name: 'Middle', colour: 'slate', label: 'M' },
  { id: 'pos_rear', name: 'Rear / Back', colour: 'red', label: 'B' },
];

export interface RoutePreferences {
  avoidHighways: boolean;
  avoidTolls: boolean;
  windowStart: string;
  windowEnd: string;
  mapsProvider: MapsProvider;
  endMode?: EndMode;
  startDateTime?: string;
  optimizationEnabled?: boolean;
  strategy?: RouteStrategy;
  respectTimeWindows?: boolean;
  ruralBeforeDark?: boolean;
  avoidDifficultLefts?: boolean;
  rightSideDelivery?: boolean;
}

export const DEFAULT_PREFERENCES: RoutePreferences = {
  avoidHighways: false,
  avoidTolls: false,
  windowStart: '08:00',
  windowEnd: '18:00',
  mapsProvider: 'google',
  endMode: 'same',
  optimizationEnabled: true,
  strategy: 'fastest',
  respectTimeWindows: true,
};

export interface RouteOptimizationDiagnostics {
  matrixSource: 'google_routes_matrix' | 'google_route_optimization' | 'unavailable';
  validCount: number;
  unresolved: { id: string; address: string; reason: string }[];
  duplicatesConsolidated: number;
  originalKm: number | null;
  originalMin: number | null;
  optimizedKm: number;
  optimizedMin: number;
  improvementPasses: number;
  keptOriginal: boolean;
  violations: string[];
  computedAt: string;
  endpointMode?: EndMode;
  selectedEndTarget?: LabeledPoint;
  pickupPrecedenceViolations?: number;
}

export interface RouteHealthWarning {
  id: string;
  severity: 'info' | 'warning';
  message: string;
}

export interface DaySummary {
  odometerStart?: number;
  odometerEnd?: number;
  fuelCost?: number;
  fuelLitres?: number;
  pay?: number;
  notes?: string;
  finalizedAt?: string;
}

export interface RoutePlan {
  id: string;
  name: string;
  createdAt: string;
  status: RouteStatus;
  start: LabeledPoint;
  end: LabeledPoint;
  stops: Stop[];
  preferences: RoutePreferences;
  health: RouteHealthWarning[];
  summary?: DaySummary;
  optimization?: RouteOptimizationDiagnostics;
  dropStopId?: string | null;
}

export interface AddressPoint {
  label: string;
  town?: string;
  postal?: string;
  province?: string;
  coord: Coord;
  verification?: AddressVerification;
  placeId?: string;
  formattedAddress?: string;
}

export interface DraftDelivery {
  id: string;
  address: string;
  town: string;
  postal: string;
  coord: Coord;
  packageCount: number;
  note?: string;
  unit?: string;
  alias?: string;
  colour?: string;
  colourLabel?: string;
  priority?: Priority;
  province?: string;
  addressVerification?: AddressVerification;
  placeId?: string;
  formattedAddress?: string;
  zoneId?: string;
  positionId?: string;
  kind?: StopKind;
  linkedDeliveryId?: string;
  phone?: string;
  serviceTimeMin?: number;
  recurringWeekdays?: number[];
  customColor?: string;
}

export interface RouteDraft {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  start: AddressPoint | null;
  end: AddressPoint | null;
  endMode: EndMode;
  endCorridorId?: string;
  deliveries: DraftDelivery[];
  firstRoleResolved: boolean;
  preferences: RoutePreferences;
}

export type QueuedActionKind = 'delivered' | 'failed' | 'skipped' | 'proof';

export interface QueuedAction {
  id: string;
  createdAt: string;
  kind: QueuedActionKind;
  routeId: string;
  stopId: string;
  payload?: unknown;
}

export interface ProofUpload {
  id: string;
  routeId: string;
  stopId: string;
  kind: 'photo' | 'signature';
  fileName: string;
  sizeKb: number;
  createdAt: string;
  status: 'queued' | 'uploading' | 'uploaded' | 'error';
  progress: number;
  error?: string;
  uploadedAt?: string;
}

export type DeliveryEventKind =
  | 'arrived'
  | 'delivered'
  | 'failed'
  | 'skipped'
  | 'revisited'
  | 'navigated'
  | 'manual_reorder'
  | 'reoptimized';

export interface DeliveryEvent {
  id: string;
  routeId: string;
  stopId?: string;
  addressKey?: string;
  placeId?: string;
  kind: DeliveryEventKind;
  at: string;
  weekday: number;
  seqAtEvent?: number;
  seqBefore?: number;
  seqAfter?: number;
  dwellMs?: number;
  followedOptimizedOrder?: boolean;
}

export interface RecurringStop {
  id: string;
  addressKey: string;
  address: string;
  town?: string;
  postal?: string;
  province?: string;
  coord: Coord;
  placeId?: string;
  weekdays: number[];
  packageCount: number;
  serviceTimeMin: number;
  alias?: string;
  note?: string;
  paused: boolean;
  createdAt: string;
  dismissedOn?: string;
}

export interface OrganizerTemplate {
  id: string;
  name: string;
  groupBy: 'sequence' | 'postal' | 'town' | 'zone' | 'position';
  createdAt: string;
}

export interface LearningSettings {
  enabled: boolean;
  recurringThreshold: number;
  recurringWindowDays: number;
  maxEvents: number;
  maxEventAgeDays: number;
}

export const DEFAULT_LEARNING: LearningSettings = {
  enabled: true,
  recurringThreshold: 3,
  recurringWindowDays: 28,
  maxEvents: 5000,
  maxEventAgeDays: 90,
};

export const EstimateSource = {
  OVERRIDE: 'override',
  LEARNED: 'learned',
  DRIVER_AVG: 'driver_avg',
  DEFAULT: 'default',
} as const;
export type EstimateSourceType = (typeof EstimateSource)[keyof typeof EstimateSource];

export const DEFAULT_SERVICE_TIME_MIN = 5;
export const FALLBACK_SPEED_KMH = 32;
