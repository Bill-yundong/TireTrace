import type { SensorData, Alert, AlertThresholds, AlertLevel } from '../types';

export type WorkerMessageType = 
  | 'ANALYZE_SENSOR_DATA'
  | 'ANALYZE_BATCH'
  | 'UPDATE_THRESHOLDS'
  | 'GET_STATISTICS'
  | 'RESET'
  | 'ANALYSIS_COMPLETE'
  | 'BATCH_COMPLETE'
  | 'ERROR';

export interface WorkerMessage {
  type: WorkerMessageType;
  payload?: unknown;
}

export interface AnalyzeSensorDataPayload {
  sensorData: SensorData;
  thresholds: AlertThresholds;
  previousData?: SensorData;
}

export interface AnalyzeBatchPayload {
  sensorDataBatch: SensorData[];
  thresholds: AlertThresholds;
  previousDataMap?: Map<string, SensorData>;
}

export interface AnalysisResult {
  sensorData: SensorData;
  alerts: Alert[];
  statistics: SensorStatistics;
}

export interface BatchAnalysisResult {
  results: AnalysisResult[];
  totalAlerts: number;
  alertCounts: Record<AlertLevel, number>;
}

export interface SensorStatistics {
  pressureDeviation: number;
  temperatureDeviation: number;
  pressureTrend: 'stable' | 'increasing' | 'decreasing';
  temperatureTrend: 'stable' | 'increasing' | 'decreasing';
  isRapidPressureChange: boolean;
  pressureChangeRate: number;
}

export interface UpdateThresholdsPayload {
  thresholds: AlertThresholds;
}

export interface WorkerStatistics {
  totalAnalyzed: number;
  totalAlertsGenerated: number;
  uptime: number;
  lastAnalysisTime: number;
}
