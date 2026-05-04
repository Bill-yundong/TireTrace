import type {
  SensorData,
  Alert,
  AlertThresholds,
  AlertLevel,
  AlertType,
} from '../types';
import type {
  AnalysisResult,
  SensorStatistics,
  BatchAnalysisResult,
  WorkerStatistics,
} from './types';

export class AlertClassifier {
  private thresholds: AlertThresholds;
  private previousDataMap: Map<string, SensorData>;
  private totalAnalyzed: number;
  private totalAlertsGenerated: number;
  private startTime: number;

  constructor(thresholds?: AlertThresholds) {
    this.thresholds = thresholds || this.getDefaultThresholds();
    this.previousDataMap = new Map();
    this.totalAnalyzed = 0;
    this.totalAlertsGenerated = 0;
    this.startTime = Date.now();
  }

  private getDefaultThresholds(): AlertThresholds {
    return {
      minPressure: 700,
      maxPressure: 900,
      minTemperature: -20,
      maxTemperature: 80,
      rapidLeakThreshold: 50,
      lowBatteryThreshold: 20,
    };
  }

  updateThresholds(thresholds: AlertThresholds): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  getThresholds(): AlertThresholds {
    return { ...this.thresholds };
  }

  analyze(sensorData: SensorData): AnalysisResult {
    const alerts: Alert[] = [];
    const previousData = this.previousDataMap.get(sensorData.tireId);
    const statistics = this.calculateStatistics(sensorData, previousData);

    if (sensorData.pressure < this.thresholds.minPressure) {
      alerts.push(this.createAlert(
        sensorData,
        'low_pressure',
        sensorData.pressure,
        this.thresholds.minPressure,
        this.getAlertLevel(sensorData.pressure, this.thresholds.minPressure, 'low')
      ));
    }

    if (sensorData.pressure > this.thresholds.maxPressure) {
      alerts.push(this.createAlert(
        sensorData,
        'high_pressure',
        sensorData.pressure,
        this.thresholds.maxPressure,
        this.getAlertLevel(sensorData.pressure, this.thresholds.maxPressure, 'high')
      ));
    }

    if (sensorData.temperature < this.thresholds.minTemperature) {
      alerts.push(this.createAlert(
        sensorData,
        'low_temperature',
        sensorData.temperature,
        this.thresholds.minTemperature,
        this.getAlertLevel(sensorData.temperature, this.thresholds.minTemperature, 'low')
      ));
    }

    if (sensorData.temperature > this.thresholds.maxTemperature) {
      alerts.push(this.createAlert(
        sensorData,
        'high_temperature',
        sensorData.temperature,
        this.thresholds.maxTemperature,
        this.getAlertLevel(sensorData.temperature, this.thresholds.maxTemperature, 'high')
      ));
    }

    if (statistics.isRapidPressureChange && previousData) {
      alerts.push(this.createAlert(
        sensorData,
        'rapid_leak',
        statistics.pressureChangeRate,
        this.thresholds.rapidLeakThreshold,
        'emergency'
      ));
    }

    if (sensorData.batteryLevel < this.thresholds.lowBatteryThreshold) {
      alerts.push(this.createAlert(
        sensorData,
        'battery_low',
        sensorData.batteryLevel,
        this.thresholds.lowBatteryThreshold,
        'warning'
      ));
    }

    this.previousDataMap.set(sensorData.tireId, sensorData);
    this.totalAnalyzed++;
    this.totalAlertsGenerated += alerts.length;

    return {
      sensorData,
      alerts,
      statistics,
    };
  }

  analyzeBatch(sensorDataBatch: SensorData[]): BatchAnalysisResult {
    const results: AnalysisResult[] = [];
    const alertCounts: Record<AlertLevel, number> = {
      normal: 0,
      warning: 0,
      critical: 0,
      emergency: 0,
    };

    for (const data of sensorDataBatch) {
      const result = this.analyze(data);
      results.push(result);
      
      for (const alert of result.alerts) {
        alertCounts[alert.level]++;
      }
    }

    return {
      results,
      totalAlerts: alertCounts.warning + alertCounts.critical + alertCounts.emergency,
      alertCounts,
    };
  }

  private calculateStatistics(
    current: SensorData,
    previous?: SensorData
  ): SensorStatistics {
    const nominalPressure = (this.thresholds.minPressure + this.thresholds.maxPressure) / 2;
    const nominalTemperature = (this.thresholds.minTemperature + this.thresholds.maxTemperature) / 2;

    const pressureDeviation = ((current.pressure - nominalPressure) / nominalPressure) * 100;
    const temperatureDeviation = ((current.temperature - nominalTemperature) / nominalTemperature) * 100;

    let pressureTrend: 'stable' | 'increasing' | 'decreasing' = 'stable';
    let temperatureTrend: 'stable' | 'increasing' | 'decreasing' = 'stable';
    let isRapidPressureChange = false;
    let pressureChangeRate = 0;

    if (previous) {
      const pressureChange = current.pressure - previous.pressure;
      const temperatureChange = current.temperature - previous.temperature;
      const timeDiff = current.timestamp - previous.timestamp;

      pressureChangeRate = timeDiff > 0 ? (pressureChange / timeDiff) * 1000 : 0;
      
      if (pressureChange > 5) {
        pressureTrend = 'increasing';
      } else if (pressureChange < -5) {
        pressureTrend = 'decreasing';
      }

      if (temperatureChange > 2) {
        temperatureTrend = 'increasing';
      } else if (temperatureChange < -2) {
        temperatureTrend = 'decreasing';
      }

      if (Math.abs(pressureChangeRate) > this.thresholds.rapidLeakThreshold && pressureChange < 0) {
        isRapidPressureChange = true;
      }
    }

    return {
      pressureDeviation,
      temperatureDeviation,
      pressureTrend,
      temperatureTrend,
      isRapidPressureChange,
      pressureChangeRate,
    };
  }

  private createAlert(
    sensorData: SensorData,
    type: AlertType,
    value: number,
    threshold: number,
    level: AlertLevel
  ): Alert {
    const messages: Record<AlertType, string> = {
      low_pressure: `胎压过低: ${value} kPa (阈值: ${threshold} kPa)`,
      high_pressure: `胎压过高: ${value} kPa (阈值: ${threshold} kPa)`,
      low_temperature: `温度过低: ${value}°C (阈值: ${threshold}°C)`,
      high_temperature: `温度过高: ${value}°C (阈值: ${threshold}°C)`,
      rapid_leak: `快速漏气检测: 变化率 ${value.toFixed(2)} kPa/s`,
      battery_low: `传感器电量低: ${value}% (阈值: ${threshold}%)`,
    };

    return {
      id: `alert-${sensorData.tireId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: sensorData.timestamp,
      sensorId: sensorData.id,
      tireId: sensorData.tireId,
      vehicleId: sensorData.vehicleId,
      fleetId: sensorData.fleetId,
      level,
      type,
      message: messages[type],
      value,
      threshold,
      acknowledged: false,
    };
  }

  private getAlertLevel(
    value: number,
    threshold: number,
    direction: 'low' | 'high'
  ): AlertLevel {
    const deviation = direction === 'low' 
      ? threshold - value 
      : value - threshold;
    
    const thresholdRange = Math.abs(threshold * 0.1);

    if (deviation > thresholdRange * 3) {
      return 'emergency';
    } else if (deviation > thresholdRange * 2) {
      return 'critical';
    } else if (deviation > 0) {
      return 'warning';
    }
    return 'normal';
  }

  getStatistics(): WorkerStatistics {
    return {
      totalAnalyzed: this.totalAnalyzed,
      totalAlertsGenerated: this.totalAlertsGenerated,
      uptime: Date.now() - this.startTime,
      lastAnalysisTime: Date.now(),
    };
  }

  reset(): void {
    this.previousDataMap.clear();
    this.totalAnalyzed = 0;
    this.totalAlertsGenerated = 0;
    this.startTime = Date.now();
  }
}
