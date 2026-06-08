export type SensorId = string;
export type TireId = string;
export type VehicleId = string;
export type FleetId = string;
export type LocationId = string;
export type BusinessSystem = 'logistics' | 'warehouse' | 'maintenance' | 'analytics';
export type AlertLevel = 'normal' | 'warning' | 'critical' | 'emergency';

export interface SensorData {
  id: SensorId;
  tireId: TireId;
  vehicleId: VehicleId;
  fleetId: FleetId;
  locationId: LocationId;
  timestamp: number;
  pressure: number;
  temperature: number;
  batteryLevel: number;
  signalStrength: number;
}

export interface TireMetadata {
  tireId: TireId;
  vehicleId: VehicleId;
  position: TirePosition;
  brand: string;
  model: string;
  manufactureDate: string;
  initialPressure: number;
  maxPressure: number;
  minPressure: number;
  maxTemperature: number;
  expectedLifespanKm: number;
  currentKm: number;
  status: TireStatus;
}

export type TirePosition = 'FL' | 'FR' | 'RL' | 'RR' | 'F1L' | 'F1R' | 'F2L' | 'F2R' | 'R1L' | 'R1R' | 'R2L' | 'R2R';

export type TireStatus = 'active' | 'maintenance' | 'replacement_due' | 'retired';

export interface Alert {
  id: string;
  timestamp: number;
  sensorId: SensorId;
  tireId: TireId;
  vehicleId: VehicleId;
  fleetId: FleetId;
  level: AlertLevel;
  type: AlertType;
  message: string;
  value: number;
  threshold: number;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: number;
}

export type AlertType = 'low_pressure' | 'high_pressure' | 'low_temperature' | 'high_temperature' | 'rapid_leak' | 'battery_low';

export interface AlertThresholds {
  minPressure: number;
  maxPressure: number;
  minTemperature: number;
  maxTemperature: number;
  rapidLeakThreshold: number;
  lowBatteryThreshold: number;
}

export interface TrendDataPoint {
  timestamp: number;
  pressure: number;
  temperature: number;
}

export interface TireTrend {
  tireId: TireId;
  vehicleId: VehicleId;
  pressureTrend: TrendDataPoint[];
  temperatureTrend: TrendDataPoint[];
  startTimestamp: number;
  endTimestamp: number;
}

export interface VehicleInfo {
  vehicleId: VehicleId;
  fleetId: FleetId;
  plateNumber: string;
  model: string;
  type: VehicleType;
  tireCount: number;
  currentLocation: Geolocation;
  status: VehicleStatus;
  lastUpdated: number;
}

export type VehicleType = 'truck' | 'trailer' | 'van' | 'bus';

export type VehicleStatus = 'active' | 'idle' | 'maintenance' | 'out_of_service';

export interface Geolocation {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
}

export interface FleetInfo {
  fleetId: FleetId;
  name: string;
  region: string;
  vehicleCount: number;
  activeAlerts: number;
  lastSync: number;
}

export interface HeatmapData {
  grid: HeatmapCell[][];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minValue: number;
  maxValue: number;
  dataType: 'pressure' | 'temperature';
}

export interface HeatmapCell {
  x: number;
  y: number;
  value: number;
  tireId?: TireId;
  vehicleId?: VehicleId;
}

export interface DataSyncPacket {
  packetId: string;
  sourceSystem: BusinessSystem;
  targetSystem: BusinessSystem;
  timestamp: number;
  dataType: SyncDataType;
  payload: SyncPayload;
  checksum: string;
}

export type SyncDataType = 'sensor_data' | 'alerts' | 'tire_metadata' | 'trend_data' | 'sync_request';

export type SyncPayload = 
  | { type: 'sensor_data'; data: SensorData[] }
  | { type: 'alerts'; data: Alert[] }
  | { type: 'tire_metadata'; data: TireMetadata[] }
  | { type: 'trend_data'; data: TireTrend[] }
  | { type: 'sync_request'; since: number; dataTypes: SyncDataType[] };
