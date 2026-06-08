import { writable, derived, type Readable, type Writable } from 'svelte/store';
import type {
  SensorData,
  Alert,
  TireMetadata,
  VehicleInfo,
  FleetInfo,
  HeatmapData,
  HeatmapCell,
  VehicleStatus,
} from '../types';
import {
  addSensorData,
  addAlert,
  getActiveAlerts,
  getAllVehicles,
  getAllFleets,
  openDatabase,
} from '../data';
import { HeatmapRenderer } from '../heatmap';

interface DataStoreState {
  sensorData: Map<string, SensorData>;
  alerts: Alert[];
  vehicles: Map<string, VehicleInfo>;
  fleets: Map<string, FleetInfo>;
  tireMetadata: Map<string, TireMetadata>;
  isInitialized: boolean;
  lastUpdate: number;
}

const initialState: DataStoreState = {
  sensorData: new Map(),
  alerts: [],
  vehicles: new Map(),
  fleets: new Map(),
  tireMetadata: new Map(),
  isInitialized: false,
  lastUpdate: 0,
};

class DataStore {
  private store: Writable<DataStoreState>;
  private initialized = false;

  constructor() {
    this.store = writable(initialState);
  }

  get subscribe() {
    return this.store.subscribe;
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      await openDatabase();
      
      const vehicles = await getAllVehicles();
      const fleets = await getAllFleets();
      const alerts = await getActiveAlerts();

      const vehiclesMap = new Map(vehicles.map(v => [v.vehicleId, v]));
      const fleetsMap = new Map(fleets.map(f => [f.fleetId, f]));

      this.store.update(state => ({
        ...state,
        vehicles: vehiclesMap,
        fleets: fleetsMap,
        alerts,
        isInitialized: true,
        lastUpdate: Date.now(),
      }));

      this.initialized = true;
      this.startMockDataGenerator();
    } catch (error) {
      console.error('Failed to initialize data store:', error);
    }
  }

  private startMockDataGenerator(): void {
    this.generateInitialMockData();
    
    setInterval(() => {
      this.updateSensorData();
    }, 3000);
  }

  private generateInitialMockData(): void {
    const fleets: FleetInfo[] = [
      { fleetId: 'fleet-001', name: '华东物流车队', region: '华东地区', vehicleCount: 25, activeAlerts: 3, lastSync: Date.now() },
      { fleetId: 'fleet-002', name: '华南快运车队', region: '华南地区', vehicleCount: 18, activeAlerts: 1, lastSync: Date.now() },
      { fleetId: 'fleet-003', name: '华北干线车队', region: '华北地区', vehicleCount: 32, activeAlerts: 5, lastSync: Date.now() },
    ];

    const vehicleTypes = ['truck', 'trailer', 'van'] as const;
    const vehicles: VehicleInfo[] = [];
    const tirePositions = ['FL', 'FR', 'RL', 'RR', 'R1L', 'R1R', 'R2L', 'R2R'] as const;
    const tireMetadataList: TireMetadata[] = [];
    const sensorDataList: SensorData[] = [];

    for (let v = 0; v < 15; v++) {
      const fleetIndex = v % 3;
      const fleetId = fleets[fleetIndex].fleetId;
      const vehicleId = `vehicle-${String(v + 1).padStart(3, '0')}`;
      const plateNumber = `沪A${String(Math.floor(Math.random() * 100000)).padStart(5, '0')}`;
      
      const vehicle: VehicleInfo = {
        vehicleId,
        fleetId,
        plateNumber,
        model: ['重卡 X6000', '牵引车 FH460', '厢式货车 J6L'][fleetIndex],
        type: vehicleTypes[fleetIndex],
        tireCount: [6, 10, 4][fleetIndex],
        currentLocation: {
          latitude: 31.2304 + (Math.random() - 0.5) * 10,
          longitude: 121.4737 + (Math.random() - 0.5) * 10,
        },
        status: ['active', 'idle', 'active'][fleetIndex] as VehicleStatus,
        lastUpdated: Date.now(),
      };
      vehicles.push(vehicle);

      const usedPositions = tirePositions.slice(0, vehicle.tireCount);
      for (let t = 0; t < vehicle.tireCount; t++) {
        const tireId = `tire-${vehicleId}-${usedPositions[t]}`;
        const sensorId = `sensor-${tireId}`;

        const tireMetadata: TireMetadata = {
          tireId,
          vehicleId,
          position: usedPositions[t],
          brand: ['米其林', '普利司通', '马牌', '固特异'][t % 4],
          model: ['X Line Energy', 'R150 Ecopia', 'Conti EcoPlus HD3', 'KMAX S'][t % 4],
          manufactureDate: '2023-0' + (1 + (t % 9)).toString(),
          initialPressure: 800,
          maxPressure: 950,
          minPressure: 700,
          maxTemperature: 80,
          expectedLifespanKm: 150000,
          currentKm: Math.floor(Math.random() * 100000),
          status: 'active',
        };
        tireMetadataList.push(tireMetadata);

        const basePressure = 750 + Math.random() * 100;
        const baseTemperature = 40 + Math.random() * 20;

        for (let i = 0; i < 50; i++) {
          const sensorData: SensorData = {
            id: `${sensorId}-${Date.now() - i * 300000}`,
            tireId,
            vehicleId,
            fleetId,
            locationId: `loc-${fleetId}`,
            timestamp: Date.now() - i * 300000,
            pressure: Math.max(650, Math.min(950, basePressure + (Math.random() - 0.5) * 30 + Math.sin(i / 5) * 15)),
            temperature: Math.max(20, Math.min(90, baseTemperature + (Math.random() - 0.5) * 10 + Math.cos(i / 8) * 5)),
            batteryLevel: 85 + Math.random() * 15,
            signalStrength: 70 + Math.random() * 30,
          };
          sensorDataList.push(sensorData);
        }
      }
    }

    const vehiclesMap = new Map(vehicles.map(v => [v.vehicleId, v]));
    const fleetsMap = new Map(fleets.map(f => [f.fleetId, f]));
    const tireMetadataMap = new Map(tireMetadataList.map(t => [t.tireId, t]));
    const sensorDataMap = new Map(sensorDataList.map(s => [s.id, s]));

    const mockAlerts: Alert[] = [];
    const alertTypes = ['low_pressure', 'high_pressure', 'high_temperature', 'rapid_leak', 'battery_low'] as const;
    const alertLevels = ['warning', 'critical', 'emergency'] as const;
    const alertMessages: Record<string, string> = {
      low_pressure: '胎压过低',
      high_pressure: '胎压过高',
      high_temperature: '温度过高',
      rapid_leak: '快速漏气',
      battery_low: '传感器电量不足',
    };

    for (let i = 0; i < 20; i++) {
      const tire = tireMetadataList[i % tireMetadataList.length];
      const vehicle = vehicles.find(v => v.vehicleId === tire.vehicleId)!;
      const type = alertTypes[i % alertTypes.length];
      const level = alertLevels[i % alertLevels.length];

      mockAlerts.push({
        id: `alert-${String(i + 1).padStart(3, '0')}`,
        timestamp: Date.now() - Math.floor(Math.random() * 86400000),
        sensorId: `sensor-${tire.tireId}`,
        tireId: tire.tireId,
        vehicleId: tire.vehicleId,
        fleetId: vehicle.fleetId,
        level,
        type,
        message: `${alertMessages[type]} - ${tire.position}`,
        value: type === 'low_pressure' ? 680 + Math.random() * 30
             : type === 'high_pressure' ? 900 + Math.random() * 50
             : type === 'high_temperature' ? 78 + Math.random() * 15
             : type === 'rapid_leak' ? 5 + Math.random() * 10
             : 15 + Math.random() * 10,
        threshold: type === 'low_pressure' ? 720
                 : type === 'high_pressure' ? 880
                 : type === 'high_temperature' ? 75
                 : type === 'rapid_leak' ? 5
                 : 20,
        acknowledged: i > 15,
      });
    }

    this.store.update(state => ({
      ...state,
      vehicles: vehiclesMap,
      fleets: fleetsMap,
      tireMetadata: tireMetadataMap,
      sensorData: sensorDataMap,
      alerts: mockAlerts,
      lastUpdate: Date.now(),
    }));
  }

  private updateSensorData(): void {
    this.store.update(state => {
      const newSensorData = new Map(state.sensorData);
      
      for (const [, tireMetadata] of state.tireMetadata) {
        const existingData = Array.from(newSensorData.values())
          .filter(d => d.tireId === tireMetadata.tireId)
          .sort((a, b) => b.timestamp - a.timestamp)[0];

        const basePressure = existingData ? existingData.pressure : 800;
        const baseTemperature = existingData ? existingData.temperature : 45;
        
        const newData: SensorData = {
          id: `sensor-${tireMetadata.tireId}-${Date.now()}`,
          tireId: tireMetadata.tireId,
          vehicleId: tireMetadata.vehicleId,
          fleetId: state.vehicles.get(tireMetadata.vehicleId)?.fleetId || 'fleet-001',
          locationId: `loc-${state.vehicles.get(tireMetadata.vehicleId)?.fleetId || 'fleet-001'}`,
          timestamp: Date.now(),
          pressure: Math.max(600, Math.min(1000, basePressure + (Math.random() - 0.5) * 20)),
          temperature: Math.max(-10, Math.min(95, baseTemperature + (Math.random() - 0.5) * 5)),
          batteryLevel: Math.max(10, Math.min(100, (existingData?.batteryLevel || 90) - Math.random() * 0.1)),
          signalStrength: Math.max(30, Math.min(100, (existingData?.signalStrength || 80) + (Math.random() - 0.5) * 5)),
        };

        newSensorData.set(newData.id, newData);
      }

      return {
        ...state,
        sensorData: newSensorData,
        lastUpdate: Date.now(),
      };
    });
  }

  addSensorData(data: SensorData): void {
    addSensorData(data).catch(console.error);
    this.store.update(state => {
      const newMap = new Map(state.sensorData);
      newMap.set(data.id, data);
      return { ...state, sensorData: newMap, lastUpdate: Date.now() };
    });
  }

  addAlert(alert: Alert): void {
    addAlert(alert).catch(console.error);
    this.store.update(state => ({
      ...state,
      alerts: [alert, ...state.alerts],
      lastUpdate: Date.now(),
    }));
  }

  acknowledgeAlert(alertId: string, userId: string): void {
    this.store.update(state => {
      const alert = state.alerts.find(a => a.id === alertId);
      if (alert) {
        alert.acknowledged = true;
        alert.acknowledgedBy = userId;
        alert.acknowledgedAt = Date.now();
      }
      return { ...state, lastUpdate: Date.now() };
    });
  }

  getHeatmapData(dataType: 'pressure' | 'temperature', fleetId?: string): HeatmapData {
    const state = this.getState();
    const cells: HeatmapCell[] = [];

    const sensorDataList = Array.from(state.sensorData.values())
      .filter(d => !fleetId || d.fleetId === fleetId)
      .sort((a, b) => b.timestamp - a.timestamp);

    const tireLatestData = new Map<string, SensorData>();
    for (const data of sensorDataList) {
      if (!tireLatestData.has(data.tireId)) {
        tireLatestData.set(data.tireId, data);
      }
    }

    let cellIndex = 0;
    for (const [vehicleId, vehicle] of state.vehicles) {
      if (fleetId && vehicle.fleetId !== fleetId) continue;

      const tires = Array.from(state.tireMetadata.values())
        .filter(t => t.vehicleId === vehicleId);

      const gridX = cellIndex % 5;
      const gridY = Math.floor(cellIndex / 5);

      for (const tire of tires) {
        const latestData = tireLatestData.get(tire.tireId);
        if (!latestData) continue;

        const positionOffset = this.getPositionOffset(tire.position);
        
        cells.push({
          x: gridX * 2 + positionOffset.x,
          y: gridY * 2 + positionOffset.y,
          value: dataType === 'pressure' ? latestData.pressure : latestData.temperature,
          tireId: tire.tireId,
          vehicleId,
        });
      }
      cellIndex++;
    }

    return HeatmapRenderer.prepareHeatmapData(cells, dataType);
  }

  private getPositionOffset(position: string): { x: number; y: number } {
    const offsets: Record<string, { x: number; y: number }> = {
      'FL': { x: 0, y: 0 },
      'FR': { x: 1, y: 0 },
      'RL': { x: 0, y: 1 },
      'RR': { x: 1, y: 1 },
      'F1L': { x: 0, y: 0 },
      'F1R': { x: 1, y: 0 },
      'F2L': { x: 0, y: 0.3 },
      'F2R': { x: 1, y: 0.3 },
      'R1L': { x: 0, y: 1 },
      'R1R': { x: 1, y: 1 },
      'R2L': { x: 0, y: 1.3 },
      'R2R': { x: 1, y: 1.3 },
    };
    return offsets[position] || { x: 0, y: 0 };
  }

  private getState(): DataStoreState {
    let state: DataStoreState = initialState;
    this.store.subscribe(s => { state = s; })();
    return state;
  }
}

export const dataStore = new DataStore();

export const activeAlerts = derived<Readable<DataStoreState>, Alert[]>(
  dataStore,
  ($store) => $store.alerts.filter(a => !a.acknowledged)
);

export const emergencyAlerts = derived(
  activeAlerts,
  ($alerts) => $alerts.filter(a => a.level === 'emergency')
);

export const criticalAlerts = derived(
  activeAlerts,
  ($alerts) => $alerts.filter(a => a.level === 'critical')
);

export const warningAlerts = derived(
  activeAlerts,
  ($alerts) => $alerts.filter(a => a.level === 'warning')
);

export const vehicleList = derived(
  dataStore,
  ($store) => Array.from($store.vehicles.values())
);

export const fleetList = derived(
  dataStore,
  ($store) => Array.from($store.fleets.values())
);

export const sensorDataLatest = derived(
  dataStore,
  ($store) => {
    const latest = new Map<string, SensorData>();
    for (const data of $store.sensorData.values()) {
      const existing = latest.get(data.tireId);
      if (!existing || data.timestamp > existing.timestamp) {
        latest.set(data.tireId, data);
      }
    }
    return Array.from(latest.values());
  }
);
