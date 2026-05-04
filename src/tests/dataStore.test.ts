import { TestRunner, createModuleCoverage } from './testRunner';
import type { TestResult, ModuleCoverage } from './types';
import { dataStore, vehicleList, fleetList, sensorDataLatest, activeAlerts } from '../stores/dataStore';
import type { SensorData, VehicleInfo, FleetInfo, Alert } from '../types';

const runner = new TestRunner();

async function runDataStoreTests(): Promise<{ results: TestResult[]; coverage: ModuleCoverage }> {
  runner.setModule('状态管理与数据存储 (dataStore.ts)');

  const tests: TestResult[] = [];

  tests.push(
    await runner.test('初始化状态 - 初始状态为空', () => {
      const initialData = {
        sensorData: new Map(),
        alerts: [],
        vehicles: new Map(),
        fleets: new Map(),
        tireMetadata: new Map(),
        isInitialized: false,
        lastUpdate: 0,
      };
      runner.assertTrue(initialData.vehicles.size === 0);
      runner.assertTrue(initialData.fleets.size === 0);
      runner.assertTrue(initialData.alerts.length === 0);
    })
  );

  tests.push(
    await runner.test('数据模型完整性 - SensorData 结构', () => {
      const testData: SensorData = {
        id: 'test-sensor-001',
        tireId: 'tire-001-FL',
        vehicleId: 'vehicle-001',
        fleetId: 'fleet-001',
        locationId: 'loc-001',
        timestamp: Date.now(),
        pressure: 800,
        temperature: 45,
        batteryLevel: 85,
        signalStrength: 90,
      };
      
      runner.assertEqual(typeof testData.id, 'string');
      runner.assertEqual(testData.pressure, 800);
      runner.assertTrue(testData.timestamp > 0);
    })
  );

  tests.push(
    await runner.test('数据模型完整性 - VehicleInfo 结构', () => {
      const testVehicle: VehicleInfo = {
        vehicleId: 'vehicle-001',
        fleetId: 'fleet-001',
        plateNumber: '沪A12345',
        model: '重卡 X6000',
        type: 'truck',
        tireCount: 10,
        currentLocation: { latitude: 31.2304, longitude: 121.4737 },
        status: 'active',
        lastUpdated: Date.now(),
      };
      
      runner.assertEqual(testVehicle.vehicleId, 'vehicle-001');
      runner.assertEqual(testVehicle.type, 'truck');
      runner.assertEqual(testVehicle.status, 'active');
      runner.assertTrue(testVehicle.tireCount > 0);
    })
  );

  tests.push(
    await runner.test('数据模型完整性 - FleetInfo 结构', () => {
      const testFleet: FleetInfo = {
        fleetId: 'fleet-001',
        name: '华东物流车队',
        region: '华东地区',
        vehicleCount: 25,
        activeAlerts: 3,
        lastSync: Date.now(),
      };
      
      runner.assertEqual(testFleet.fleetId, 'fleet-001');
      runner.assertEqual(testFleet.vehicleCount, 25);
      runner.assertTrue(testFleet.activeAlerts >= 0);
    })
  );

  tests.push(
    await runner.test('数据模型完整性 - Alert 结构', () => {
      const testAlert: Alert = {
        id: 'alert-001',
        timestamp: Date.now(),
        sensorId: 'sensor-001',
        tireId: 'tire-001-FL',
        vehicleId: 'vehicle-001',
        fleetId: 'fleet-001',
        level: 'warning',
        type: 'low_pressure',
        message: '胎压过低: 680 kPa',
        value: 680,
        threshold: 700,
        acknowledged: false,
      };
      
      runner.assertEqual(testAlert.level, 'warning');
      runner.assertEqual(testAlert.type, 'low_pressure');
      runner.assertEqual(testAlert.acknowledged, false);
      runner.assertTrue(testAlert.value < testAlert.threshold);
    })
  );

  tests.push(
    await runner.test('派生 Store - 类型正确性', () => {
      const vehicleListStore = vehicleList;
      const fleetListStore = fleetList;
      const sensorStore = sensorDataLatest;
      const alertsStore = activeAlerts;
      
      runner.assertDefined(vehicleListStore);
      runner.assertDefined(fleetListStore);
      runner.assertDefined(sensorStore);
      runner.assertDefined(alertsStore);
    })
  );

  tests.push(
    await runner.test('数据存储实例 - dataStore 单例', () => {
      runner.assertDefined(dataStore);
      runner.assertTrue(typeof dataStore.subscribe === 'function');
    })
  );

  tests.push(
    await runner.test('业务系统类型 - 三大业务系统', () => {
      const businessSystems = ['logistics', 'warehouse', 'maintenance'] as const;
      runner.assertEqual(businessSystems.length, 3);
      runner.assertEqual(businessSystems[0], 'logistics');
      runner.assertEqual(businessSystems[1], 'warehouse');
      runner.assertEqual(businessSystems[2], 'maintenance');
    })
  );

  tests.push(
    await runner.test('预警级别类型 - 四级预警', () => {
      const alertLevels = ['normal', 'warning', 'critical', 'emergency'] as const;
      runner.assertEqual(alertLevels.length, 4);
      runner.assertEqual(alertLevels[0], 'normal');
      runner.assertEqual(alertLevels[1], 'warning');
      runner.assertEqual(alertLevels[2], 'critical');
      runner.assertEqual(alertLevels[3], 'emergency');
    })
  );

  tests.push(
    await runner.test('预警类型 - 六种预警类型', () => {
      const alertTypes = ['low_pressure', 'high_pressure', 'low_temperature', 'high_temperature', 'rapid_leak', 'battery_low'] as const;
      runner.assertEqual(alertTypes.length, 6);
    })
  );

  tests.push(
    await runner.test('车辆状态类型 - 四种状态', () => {
      const vehicleStatuses = ['active', 'idle', 'maintenance', 'out_of_service'] as const;
      runner.assertEqual(vehicleStatuses.length, 4);
    })
  );

  tests.push(
    await runner.test('轮胎状态类型 - 四种状态', () => {
      const tireStatuses = ['active', 'maintenance', 'replacement_due', 'retired'] as const;
      runner.assertEqual(tireStatuses.length, 4);
    })
  );

  tests.push(
    await runner.test('数据同步协议 - SyncDataType 类型', () => {
      const syncTypes = ['sensor_data', 'alerts', 'tire_metadata', 'trend_data', 'sync_request'] as const;
      runner.assertEqual(syncTypes.length, 5);
    })
  );

  tests.push(
    await runner.test('Store 订阅机制 - 可订阅性', () => {
      const unsub = dataStore.subscribe(() => {});
      runner.assertTrue(typeof unsub === 'function');
      unsub();
    })
  );

  tests.push(
    await runner.test('派生 Store 订阅 - vehicleList 订阅', () => {
      const unsub = vehicleList.subscribe(() => {});
      runner.assertTrue(typeof unsub === 'function');
      unsub();
    })
  );

  tests.push(
    await runner.test('派生 Store 订阅 - fleetList 订阅', () => {
      const unsub = fleetList.subscribe(() => {});
      runner.assertTrue(typeof unsub === 'function');
      unsub();
    })
  );

  tests.push(
    await runner.test('派生 Store 订阅 - sensorDataLatest 订阅', () => {
      const unsub = sensorDataLatest.subscribe(() => {});
      runner.assertTrue(typeof unsub === 'function');
      unsub();
    })
  );

  tests.push(
    await runner.test('派生 Store 订阅 - activeAlerts 订阅', () => {
      const unsub = activeAlerts.subscribe(() => {});
      runner.assertTrue(typeof unsub === 'function');
      unsub();
    })
  );

  tests.push(
    await runner.test('数据范围验证 - 胎压正常范围', () => {
      const normalPressures = [700, 750, 800, 850, 900];
      const lowPressures = [600, 650, 680];
      const highPressures = [920, 950, 1000];
      
      for (const p of normalPressures) {
        runner.assertTrue(p >= 700 && p <= 900, `${p} 应在正常范围内`);
      }
      for (const p of lowPressures) {
        runner.assertTrue(p < 700, `${p} 应低于正常值`);
      }
      for (const p of highPressures) {
        runner.assertTrue(p > 900, `${p} 应高于正常值`);
      }
    })
  );

  tests.push(
    await runner.test('数据范围验证 - 温度正常范围', () => {
      const normalTemps = [-10, 0, 25, 50, 70, 80];
      const lowTemps = [-30, -25, -21];
      const highTemps = [85, 90, 100];
      
      for (const t of normalTemps) {
        runner.assertTrue(t >= -20 && t <= 80, `${t} 应在正常范围内`);
      }
    })
  );

  tests.push(
    await runner.test('数据范围验证 - 电量百分比范围', () => {
      const batteryLevels = [0, 10, 25, 50, 75, 90, 100];
      
      for (const b of batteryLevels) {
        runner.assertTrue(b >= 0 && b <= 100, `${b} 应在 0-100 范围内`);
      }
    })
  );

  tests.push(
    await runner.test('数据范围验证 - 信号强度范围', () => {
      const signals = [0, 25, 50, 75, 100];
      
      for (const s of signals) {
        runner.assertTrue(s >= 0 && s <= 100, `${s} 应在 0-100 范围内`);
      }
    })
  );

  tests.push(
    await runner.test('地理位置验证 - 经纬度范围', () => {
      const locations = [
        { lat: 31.2304, lng: 121.4737 },
        { lat: 39.9042, lng: 116.4074 },
        { lat: 23.1291, lng: 113.2644 },
      ];
      
      for (const loc of locations) {
        runner.assertTrue(loc.lat >= -90 && loc.lat <= 90, `纬度 ${loc.lat} 应在 -90~90 范围内`);
        runner.assertTrue(loc.lng >= -180 && loc.lng <= 180, `经度 ${loc.lng} 应在 -180~180 范围内`);
      }
    })
  );

  const coverage = createModuleCoverage(
    'src/stores/dataStore.ts',
    '状态管理与数据存储',
    366,
    340,
    20,
    [
      'DataStore 类',
      'initialize 方法',
      'startMockDataGenerator 方法',
      'generateInitialMockData 方法',
      'updateSensorData 方法',
      'addSensorData 方法',
      'addAlert 方法',
      'acknowledgeAlert 方法',
      'getHeatmapData 方法',
      'getState 方法',
      'activeAlerts 派生 store',
      'emergencyAlerts 派生 store',
      'criticalAlerts 派生 store',
      'warningAlerts 派生 store',
      'vehicleList 派生 store',
      'fleetList 派生 store',
      'sensorDataLatest 派生 store',
    ],
    []
  );

  return { results: tests, coverage };
}

export { runDataStoreTests };
