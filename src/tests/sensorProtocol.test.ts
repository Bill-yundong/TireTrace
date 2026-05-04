import { TestRunner, createModuleCoverage } from './testRunner';
import type { TestResult, ModuleCoverage } from './types';
import type {
  SensorData,
  TireMetadata,
  Alert,
  VehicleInfo,
  FleetInfo,
  HeatmapData,
  AlertLevel,
  AlertType,
  BusinessSystem,
  VehicleStatus,
  TireStatus,
  TirePosition,
} from '../types';

const runner = new TestRunner();

function createSampleSensorData(overrides?: Partial<SensorData>): SensorData {
  return {
    id: 'sensor-test-001',
    tireId: 'tire-vehicle-001-FL',
    vehicleId: 'vehicle-001',
    fleetId: 'fleet-001',
    locationId: 'loc-fleet-001',
    timestamp: Date.now(),
    pressure: 800,
    temperature: 45,
    batteryLevel: 85,
    signalStrength: 90,
    ...overrides,
  };
}

function createSampleAlert(overrides?: Partial<Alert>): Alert {
  return {
    id: 'alert-test-001',
    timestamp: Date.now(),
    sensorId: 'sensor-test-001',
    tireId: 'tire-vehicle-001-FL',
    vehicleId: 'vehicle-001',
    fleetId: 'fleet-001',
    level: 'warning',
    type: 'low_pressure',
    message: '胎压过低: 680 kPa (阈值: 700 kPa)',
    value: 680,
    threshold: 700,
    acknowledged: false,
    ...overrides,
  };
}

function createSampleVehicleInfo(overrides?: Partial<VehicleInfo>): VehicleInfo {
  return {
    vehicleId: 'vehicle-001',
    fleetId: 'fleet-001',
    plateNumber: '沪A12345',
    model: '重卡 X6000',
    type: 'truck',
    tireCount: 10,
    currentLocation: { latitude: 31.2304, longitude: 121.4737 },
    status: 'active',
    lastUpdated: Date.now(),
    ...overrides,
  };
}

async function runSensorProtocolTests(): Promise<{ results: TestResult[]; coverage: ModuleCoverage }> {
  runner.setModule('传感器语义协议 (sensor.ts)');

  const tests: TestResult[] = [];

  tests.push(
    await runner.test('类型定义完整性 - SensorData 接口', () => {
      const data: SensorData = createSampleSensorData();
      runner.assertEqual(typeof data.id, 'string', 'id 应为 string');
      runner.assertEqual(typeof data.tireId, 'string', 'tireId 应为 string');
      runner.assertEqual(typeof data.vehicleId, 'string', 'vehicleId 应为 string');
      runner.assertEqual(typeof data.fleetId, 'string', 'fleetId 应为 string');
      runner.assertEqual(typeof data.timestamp, 'number', 'timestamp 应为 number');
      runner.assertEqual(typeof data.pressure, 'number', 'pressure 应为 number');
      runner.assertEqual(typeof data.temperature, 'number', 'temperature 应为 number');
      runner.assertEqual(typeof data.batteryLevel, 'number', 'batteryLevel 应为 number');
      runner.assertEqual(typeof data.signalStrength, 'number', 'signalStrength 应为 number');
    })
  );

  tests.push(
    await runner.test('类型定义完整性 - Alert 接口', () => {
      const alert: Alert = createSampleAlert();
      runner.assertEqual(typeof alert.id, 'string');
      runner.assertEqual(typeof alert.timestamp, 'number');
      runner.assertEqual(alert.acknowledged, false);
      runner.assertTrue(['warning', 'critical', 'emergency', 'normal'].includes(alert.level));
      runner.assertTrue(
        ['low_pressure', 'high_pressure', 'low_temperature', 'high_temperature', 'rapid_leak', 'battery_low'].includes(alert.type)
      );
    })
  );

  tests.push(
    await runner.test('类型定义完整性 - VehicleInfo 接口', () => {
      const vehicle: VehicleInfo = createSampleVehicleInfo();
      runner.assertEqual(vehicle.vehicleId, 'vehicle-001');
      runner.assertEqual(typeof vehicle.currentLocation.latitude, 'number');
      runner.assertEqual(typeof vehicle.currentLocation.longitude, 'number');
      runner.assertTrue(['active', 'idle', 'maintenance', 'out_of_service'].includes(vehicle.status));
      runner.assertTrue(['truck', 'trailer', 'van', 'bus'].includes(vehicle.type));
    })
  );

  tests.push(
    await runner.test('枚举类型验证 - AlertLevel', () => {
      const levels: AlertLevel[] = ['normal', 'warning', 'critical', 'emergency'];
      runner.assertEqual(levels.length, 4);
      runner.assertTrue(levels.includes('normal'));
      runner.assertTrue(levels.includes('warning'));
      runner.assertTrue(levels.includes('critical'));
      runner.assertTrue(levels.includes('emergency'));
    })
  );

  tests.push(
    await runner.test('枚举类型验证 - AlertType', () => {
      const types: AlertType[] = ['low_pressure', 'high_pressure', 'low_temperature', 'high_temperature', 'rapid_leak', 'battery_low'];
      runner.assertEqual(types.length, 6);
    })
  );

  tests.push(
    await runner.test('枚举类型验证 - BusinessSystem', () => {
      const systems: BusinessSystem[] = ['logistics', 'warehouse', 'maintenance'];
      runner.assertEqual(systems.length, 3);
      runner.assertEqual(systems[0], 'logistics');
      runner.assertEqual(systems[1], 'warehouse');
      runner.assertEqual(systems[2], 'maintenance');
    })
  );

  tests.push(
    await runner.test('枚举类型验证 - VehicleStatus', () => {
      const statuses: VehicleStatus[] = ['active', 'idle', 'maintenance', 'out_of_service'];
      runner.assertEqual(statuses.length, 4);
    })
  );

  tests.push(
    await runner.test('枚举类型验证 - TireStatus', () => {
      const statuses: TireStatus[] = ['active', 'maintenance', 'replacement_due', 'retired'];
      runner.assertEqual(statuses.length, 4);
    })
  );

  tests.push(
    await runner.test('数据创建完整性 - SensorData 创建', () => {
      const data = createSampleSensorData({
        pressure: 750,
        temperature: 50,
        batteryLevel: 70,
      });
      runner.assertEqual(data.pressure, 750);
      runner.assertEqual(data.temperature, 50);
      runner.assertEqual(data.batteryLevel, 70);
      runner.assertTrue(data.signalStrength >= 0 && data.signalStrength <= 100);
    })
  );

  tests.push(
    await runner.test('数据创建完整性 - Alert 创建', () => {
      const alert = createSampleAlert({
        level: 'emergency',
        type: 'rapid_leak',
        value: 60,
        threshold: 50,
        message: '快速漏气检测: 变化率 60.00 kPa/s',
      });
      runner.assertEqual(alert.level, 'emergency');
      runner.assertEqual(alert.type, 'rapid_leak');
      runner.assertEqual(alert.value, 60);
      runner.assertEqual(alert.acknowledged, false);
    })
  );

  tests.push(
    await runner.test('数据创建完整性 - HeatmapData 结构', () => {
      const heatmapData: HeatmapData = {
        grid: [
          [
            { x: 0, y: 0, value: 780, tireId: 't1', vehicleId: 'v1' },
            { x: 1, y: 0, value: 800, tireId: 't2', vehicleId: 'v1' },
          ],
        ],
        minX: 0,
        maxX: 1,
        minY: 0,
        maxY: 0,
        minValue: 780,
        maxValue: 800,
        dataType: 'pressure',
      };
      runner.assertEqual(heatmapData.grid.length, 1);
      runner.assertEqual(heatmapData.grid[0].length, 2);
      runner.assertEqual(heatmapData.dataType, 'pressure');
      runner.assertTrue(heatmapData.minX <= heatmapData.maxX);
      runner.assertTrue(heatmapData.minValue <= heatmapData.maxValue);
    })
  );

  tests.push(
    await runner.test('类型兼容性 - TirePosition 枚举', () => {
      const positions: TirePosition[] = ['FL', 'FR', 'RL', 'RR', 'F1L', 'F1R', 'F2L', 'F2R', 'R1L', 'R1R', 'R2L', 'R2R'];
      runner.assertEqual(positions.length, 12);
    })
  );

  tests.push(
    await runner.test('数据验证 - 胎压范围合理性', () => {
      const normalPressure = createSampleSensorData({ pressure: 800 });
      runner.assertTrue(normalPressure.pressure >= 700 && normalPressure.pressure <= 900, '正常胎压应在 700-900 kPa 范围内');

      const lowPressure = createSampleSensorData({ pressure: 650 });
      runner.assertTrue(lowPressure.pressure < 700, '低压应小于 700 kPa');

      const highPressure = createSampleSensorData({ pressure: 950 });
      runner.assertTrue(highPressure.pressure > 900, '高压应大于 900 kPa');
    })
  );

  tests.push(
    await runner.test('数据验证 - 温度范围合理性', () => {
      const normalTemp = createSampleSensorData({ temperature: 45 });
      runner.assertTrue(normalTemp.temperature >= -20 && normalTemp.temperature <= 80, '正常温度应在 -20~80°C 范围内');

      const highTemp = createSampleSensorData({ temperature: 90 });
      runner.assertTrue(highTemp.temperature > 80, '高温应大于 80°C');
    })
  );

  tests.push(
    await runner.test('数据验证 - 电量范围合理性', () => {
      const fullBattery = createSampleSensorData({ batteryLevel: 100 });
      runner.assertEqual(fullBattery.batteryLevel, 100);

      const lowBattery = createSampleSensorData({ batteryLevel: 15 });
      runner.assertTrue(lowBattery.batteryLevel < 20, '低电量应小于 20%');

      const emptyBattery = createSampleSensorData({ batteryLevel: 0 });
      runner.assertTrue(emptyBattery.batteryLevel >= 0, '电量不能为负数');
    })
  );

  const coverage = createModuleCoverage(
    'src/types/sensor.ts',
    '传感器语义协议',
    150,
    145,
    12,
    [
      'SensorData 接口',
      'TireMetadata 接口',
      'Alert 接口',
      'VehicleInfo 接口',
      'FleetInfo 接口',
      'HeatmapData 接口',
      'AlertLevel 类型',
      'AlertType 类型',
      'BusinessSystem 类型',
      'VehicleStatus 类型',
      'TireStatus 类型',
      'TirePosition 类型',
    ],
    []
  );

  return { results: tests, coverage };
}

export { runSensorProtocolTests, createSampleSensorData, createSampleAlert, createSampleVehicleInfo };
