import type {
  SensorData,
  TireMetadata,
  Alert,
  TireTrend,
  VehicleInfo,
  FleetInfo,
  BusinessSystem,
  SyncDataType,
} from '../types';

const DB_NAME = 'TireTraceDB';
const DB_VERSION = 1;

export const OBJECT_STORES = {
  SENSOR_DATA: 'sensor_data',
  TIRE_METADATA: 'tire_metadata',
  ALERTS: 'alerts',
  TIRE_TRENDS: 'tire_trends',
  VEHICLE_INFO: 'vehicle_info',
  FLEET_INFO: 'fleet_info',
  SYNC_LOG: 'sync_log',
} as const;

export interface SyncLogEntry {
  id: string;
  timestamp: number;
  sourceSystem: BusinessSystem;
  targetSystem: BusinessSystem;
  dataType: SyncDataType;
  recordCount: number;
  status: 'pending' | 'completed' | 'failed';
  error?: string;
}

let dbInstance: IDBDatabase | null = null;

export async function openDatabase(): Promise<IDBDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(OBJECT_STORES.SENSOR_DATA)) {
        const sensorStore = db.createObjectStore(OBJECT_STORES.SENSOR_DATA, { keyPath: 'id' });
        sensorStore.createIndex('tireId', 'tireId', { unique: false });
        sensorStore.createIndex('vehicleId', 'vehicleId', { unique: false });
        sensorStore.createIndex('fleetId', 'fleetId', { unique: false });
        sensorStore.createIndex('timestamp', 'timestamp', { unique: false });
        sensorStore.createIndex('tireId_timestamp', ['tireId', 'timestamp'], { unique: false });
      }

      if (!db.objectStoreNames.contains(OBJECT_STORES.TIRE_METADATA)) {
        const tireStore = db.createObjectStore(OBJECT_STORES.TIRE_METADATA, { keyPath: 'tireId' });
        tireStore.createIndex('vehicleId', 'vehicleId', { unique: false });
        tireStore.createIndex('status', 'status', { unique: false });
      }

      if (!db.objectStoreNames.contains(OBJECT_STORES.ALERTS)) {
        const alertStore = db.createObjectStore(OBJECT_STORES.ALERTS, { keyPath: 'id' });
        alertStore.createIndex('tireId', 'tireId', { unique: false });
        alertStore.createIndex('vehicleId', 'vehicleId', { unique: false });
        alertStore.createIndex('fleetId', 'fleetId', { unique: false });
        alertStore.createIndex('level', 'level', { unique: false });
        alertStore.createIndex('timestamp', 'timestamp', { unique: false });
        alertStore.createIndex('acknowledged', 'acknowledged', { unique: false });
      }

      if (!db.objectStoreNames.contains(OBJECT_STORES.TIRE_TRENDS)) {
        const trendStore = db.createObjectStore(OBJECT_STORES.TIRE_TRENDS, { keyPath: 'tireId' });
        trendStore.createIndex('vehicleId', 'vehicleId', { unique: false });
      }

      if (!db.objectStoreNames.contains(OBJECT_STORES.VEHICLE_INFO)) {
        const vehicleStore = db.createObjectStore(OBJECT_STORES.VEHICLE_INFO, { keyPath: 'vehicleId' });
        vehicleStore.createIndex('fleetId', 'fleetId', { unique: false });
        vehicleStore.createIndex('status', 'status', { unique: false });
      }

      if (!db.objectStoreNames.contains(OBJECT_STORES.FLEET_INFO)) {
        db.createObjectStore(OBJECT_STORES.FLEET_INFO, { keyPath: 'fleetId' });
      }

      if (!db.objectStoreNames.contains(OBJECT_STORES.SYNC_LOG)) {
        const syncLogStore = db.createObjectStore(OBJECT_STORES.SYNC_LOG, { keyPath: 'id' });
        syncLogStore.createIndex('timestamp', 'timestamp', { unique: false });
        syncLogStore.createIndex('status', 'status', { unique: false });
        syncLogStore.createIndex('sourceSystem', 'sourceSystem', { unique: false });
      }
    };
  });
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export async function addSensorData(data: SensorData): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.SENSOR_DATA, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.SENSOR_DATA);
    const request = store.add(data);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function addSensorDataBatch(data: SensorData[]): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.SENSOR_DATA, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.SENSOR_DATA);
    let completed = 0;
    let failed = false;

    data.forEach((item) => {
      const request = store.add(item);
      request.onsuccess = () => {
        completed++;
        if (completed === data.length && !failed) {
          resolve();
        }
      };
      request.onerror = () => {
        failed = true;
        reject(request.error);
      };
    });

    transaction.onerror = () => reject(transaction.error);
  });
}

export async function getSensorDataByTire(
  tireId: string,
  startTime?: number,
  endTime?: number
): Promise<SensorData[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.SENSOR_DATA, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.SENSOR_DATA);
    const index = store.index('tireId_timestamp');
    
    const results: SensorData[] = [];
    const range = createTimestampRange(tireId, startTime, endTime);
    
    const request = index.openCursor(range);
    
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        results.push(cursor.value);
        cursor.continue();
      } else {
        resolve(results);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

function createTimestampRange(tireId: string, startTime?: number, endTime?: number): IDBKeyRange {
  if (startTime && endTime) {
    return IDBKeyRange.bound([tireId, startTime], [tireId, endTime]);
  } else if (startTime) {
    return IDBKeyRange.lowerBound([tireId, startTime]);
  } else if (endTime) {
    return IDBKeyRange.upperBound([tireId, endTime]);
  }
  return IDBKeyRange.bound([tireId, 0], [tireId, Date.now()]);
}

export async function addTireMetadata(metadata: TireMetadata): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.TIRE_METADATA, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.TIRE_METADATA);
    const request = store.put(metadata);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getTireMetadata(tireId: string): Promise<TireMetadata | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.TIRE_METADATA, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.TIRE_METADATA);
    const request = store.get(tireId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addAlert(alert: Alert): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.ALERTS, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.ALERTS);
    const request = store.add(alert);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getActiveAlerts(levels?: string[]): Promise<Alert[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.ALERTS, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.ALERTS);
    const index = store.index('acknowledged');
    const results: Alert[] = [];
    const request = index.openCursor(IDBKeyRange.only(false));
    
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        const alert: Alert = cursor.value;
        if (!levels || levels.includes(alert.level)) {
          results.push(alert);
        }
        cursor.continue();
      } else {
        resolve(results.sort((a, b) => b.timestamp - a.timestamp));
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function updateAlert(alert: Alert): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.ALERTS, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.ALERTS);
    const request = store.put(alert);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function addOrUpdateTireTrend(trend: TireTrend): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.TIRE_TRENDS, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.TIRE_TRENDS);
    const request = store.put(trend);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getTireTrend(tireId: string): Promise<TireTrend | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.TIRE_TRENDS, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.TIRE_TRENDS);
    const request = store.get(tireId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addOrUpdateVehicleInfo(vehicle: VehicleInfo): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.VEHICLE_INFO, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.VEHICLE_INFO);
    const request = store.put(vehicle);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getAllVehicles(): Promise<VehicleInfo[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.VEHICLE_INFO, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.VEHICLE_INFO);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addOrUpdateFleetInfo(fleet: FleetInfo): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.FLEET_INFO, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.FLEET_INFO);
    const request = store.put(fleet);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getAllFleets(): Promise<FleetInfo[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.FLEET_INFO, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.FLEET_INFO);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addSyncLogEntry(entry: SyncLogEntry): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.SYNC_LOG, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.SYNC_LOG);
    const request = store.add(entry);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getLastSyncTimestamp(sourceSystem: BusinessSystem): Promise<number> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.SYNC_LOG, 'readonly');
    const store = transaction.objectStore(OBJECT_STORES.SYNC_LOG);
    const index = store.index('sourceSystem');
    
    const completedEntries: SyncLogEntry[] = [];
    const request = index.openCursor(IDBKeyRange.only(sourceSystem));
    
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        const entry: SyncLogEntry = cursor.value;
        if (entry.status === 'completed') {
          completedEntries.push(entry);
        }
        cursor.continue();
      } else {
        if (completedEntries.length === 0) {
          resolve(0);
        } else {
          completedEntries.sort((a, b) => b.timestamp - a.timestamp);
          resolve(completedEntries[0].timestamp);
        }
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function clearOldSensorData(beforeTimestamp: number): Promise<number> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(OBJECT_STORES.SENSOR_DATA, 'readwrite');
    const store = transaction.objectStore(OBJECT_STORES.SENSOR_DATA);
    const index = store.index('timestamp');
    let deletedCount = 0;
    
    const range = IDBKeyRange.upperBound(beforeTimestamp);
    const request = index.openCursor(range);
    
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        cursor.delete();
        deletedCount++;
        cursor.continue();
      } else {
        resolve(deletedCount);
      }
    };
    request.onerror = () => reject(request.error);
  });
}
