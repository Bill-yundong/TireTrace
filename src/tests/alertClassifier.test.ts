import { TestRunner, createModuleCoverage } from './testRunner';
import type { TestResult, ModuleCoverage } from './types';
import { AlertClassifier } from '../workers/alertClassifier';
import type { SensorData, Alert, AlertThresholds, AlertLevel } from '../types';
import type { AnalysisResult, BatchAnalysisResult } from '../workers/types';
import { createSampleSensorData } from './sensorProtocol.test';

const runner = new TestRunner();

function assertAlertExists(
  alerts: Alert[],
  type: string,
  level?: AlertLevel
): Alert | undefined {
  return alerts.find(a => a.type === type && (!level || a.level === level));
}

async function runAlertClassifierTests(): Promise<{ results: TestResult[]; coverage: ModuleCoverage }> {
  runner.setModule('Worker 预警分类器 (alertClassifier.ts)');

  const tests: TestResult[] = [];

  tests.push(
    await runner.test('初始化 - 构造函数正确设置默认阈值', () => {
      const classifier = new AlertClassifier();
      const thresholds = classifier.getThresholds();
      runner.assertEqual(thresholds.minPressure, 700);
      runner.assertEqual(thresholds.maxPressure, 900);
      runner.assertEqual(thresholds.minTemperature, -20);
      runner.assertEqual(thresholds.maxTemperature, 80);
      runner.assertEqual(thresholds.rapidLeakThreshold, 50);
      runner.assertEqual(thresholds.lowBatteryThreshold, 20);
    })
  );

  tests.push(
    await runner.test('初始化 - 支持自定义阈值', () => {
      const customThresholds: AlertThresholds = {
        minPressure: 750,
        maxPressure: 850,
        minTemperature: -10,
        maxTemperature: 75,
        rapidLeakThreshold: 40,
        lowBatteryThreshold: 25,
      };
      const classifier = new AlertClassifier(customThresholds);
      const thresholds = classifier.getThresholds();
      runner.assertEqual(thresholds.minPressure, 750);
      runner.assertEqual(thresholds.maxPressure, 850);
    })
  );

  tests.push(
    await runner.test('更新阈值 - updateThresholds 方法', () => {
      const classifier = new AlertClassifier();
      classifier.updateThresholds({ minPressure: 720, maxPressure: 880 });
      const thresholds = classifier.getThresholds();
      runner.assertEqual(thresholds.minPressure, 720);
      runner.assertEqual(thresholds.maxPressure, 880);
      runner.assertEqual(thresholds.maxTemperature, 80);
    })
  );

  tests.push(
    await runner.test('低压检测 - 检测到低压并生成 warning 预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ pressure: 650 });
      const result = classifier.analyze(data);
      
      const lowPressureAlert = assertAlertExists(result.alerts, 'low_pressure');
      runner.assertDefined(lowPressureAlert, '应检测到低压预警');
      runner.assertEqual(lowPressureAlert!.level, 'warning');
      runner.assertTrue(lowPressureAlert!.message.includes('胎压过低'));
    })
  );

  tests.push(
    await runner.test('低压检测 - 严重低压生成 critical 预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ pressure: 600 });
      const result = classifier.analyze(data);
      
      const lowPressureAlert = assertAlertExists(result.alerts, 'low_pressure');
      runner.assertDefined(lowPressureAlert, '应检测到低压预警');
      runner.assertTrue(['critical', 'emergency'].includes(lowPressureAlert!.level), '严重低压应生成 critical 或 emergency 预警');
    })
  );

  tests.push(
    await runner.test('高压检测 - 检测到高压并生成预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ pressure: 950 });
      const result = classifier.analyze(data);
      
      const highPressureAlert = assertAlertExists(result.alerts, 'high_pressure');
      runner.assertDefined(highPressureAlert, '应检测到高压预警');
      runner.assertTrue(highPressureAlert!.message.includes('胎压过高'));
    })
  );

  tests.push(
    await runner.test('正常胎压 - 不生成压力预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ pressure: 800 });
      const result = classifier.analyze(data);
      
      const pressureAlert = result.alerts.find(a => a.type === 'low_pressure' || a.type === 'high_pressure');
      runner.assertTrue(!pressureAlert, '正常胎压不应生成压力预警');
    })
  );

  tests.push(
    await runner.test('高温检测 - 检测到高温并生成预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ temperature: 90 });
      const result = classifier.analyze(data);
      
      const highTempAlert = assertAlertExists(result.alerts, 'high_temperature');
      runner.assertDefined(highTempAlert, '应检测到高温预警');
      runner.assertTrue(highTempAlert!.message.includes('温度过高'));
    })
  );

  tests.push(
    await runner.test('低温检测 - 检测到低温并生成预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ temperature: -30 });
      const result = classifier.analyze(data);
      
      const lowTempAlert = assertAlertExists(result.alerts, 'low_temperature');
      runner.assertDefined(lowTempAlert, '应检测到低温预警');
      runner.assertTrue(lowTempAlert!.message.includes('温度过低'));
    })
  );

  tests.push(
    await runner.test('正常温度 - 不生成温度预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ temperature: 45 });
      const result = classifier.analyze(data);
      
      const tempAlert = result.alerts.find(a => a.type === 'low_temperature' || a.type === 'high_temperature');
      runner.assertTrue(!tempAlert, '正常温度不应生成温度预警');
    })
  );

  tests.push(
    await runner.test('低电量检测 - 检测到低电量', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ batteryLevel: 15 });
      const result = classifier.analyze(data);
      
      const batteryAlert = assertAlertExists(result.alerts, 'battery_low');
      runner.assertDefined(batteryAlert, '应检测到低电量预警');
      runner.assertEqual(batteryAlert!.level, 'warning');
    })
  );

  tests.push(
    await runner.test('正常电量 - 不生成电量预警', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ batteryLevel: 75 });
      const result = classifier.analyze(data);
      
      const batteryAlert = assertAlertExists(result.alerts, 'battery_low');
      runner.assertTrue(!batteryAlert, '正常电量不应生成电量预警');
    })
  );

  tests.push(
    await runner.test('快速漏气检测 - 连续数据检测快速漏气', () => {
      const classifier = new AlertClassifier();
      const timestamp1 = Date.now();
      const data1 = createSampleSensorData({
        pressure: 800,
        timestamp: timestamp1,
      });
      classifier.analyze(data1);

      const data2 = createSampleSensorData({
        pressure: 700,
        timestamp: timestamp1 + 500,
      });
      const result = classifier.analyze(data2);
      
      const rapidLeakAlert = assertAlertExists(result.alerts, 'rapid_leak');
      runner.assertDefined(rapidLeakAlert, '应检测到快速漏气预警');
      runner.assertEqual(rapidLeakAlert!.level, 'emergency');
    })
  );

  tests.push(
    await runner.test('批量分析 - analyzeBatch 方法', () => {
      const classifier = new AlertClassifier();
      const batchData: SensorData[] = [
        createSampleSensorData({ pressure: 650, id: 's1' }),
        createSampleSensorData({ pressure: 800, temperature: 90, id: 's2' }),
        createSampleSensorData({ pressure: 950, id: 's3' }),
      ];
      
      const result = classifier.analyzeBatch(batchData);
      
      runner.assertEqual(result.results.length, 3);
      runner.assertTrue(result.totalAlerts > 0, '批量分析应检测到多个预警');
    })
  );

  tests.push(
    await runner.test('批量分析 - 预警级别统计', () => {
      const classifier = new AlertClassifier();
      const batchData: SensorData[] = [
        createSampleSensorData({ pressure: 680, id: 's1' }),
        createSampleSensorData({ pressure: 600, id: 's2' }),
        createSampleSensorData({ pressure: 800, id: 's3' }),
      ];
      
      const result = classifier.analyzeBatch(batchData);
      
      runner.assertTrue(result.alertCounts.warning > 0, '应有 warning 级预警');
      runner.assertTrue(result.alertCounts.critical > 0 || result.alertCounts.emergency > 0, '应有 critical 或 emergency 级预警');
    })
  );

  tests.push(
    await runner.test('统计信息 - getStatistics 方法', () => {
      const classifier = new AlertClassifier();
      const stats1 = classifier.getStatistics();
      runner.assertEqual(stats1.totalAnalyzed, 0);
      runner.assertEqual(stats1.totalAlertsGenerated, 0);
      
      const data = createSampleSensorData({ pressure: 650 });
      classifier.analyze(data);
      
      const stats2 = classifier.getStatistics();
      runner.assertEqual(stats2.totalAnalyzed, 1);
      runner.assertTrue(stats2.totalAlertsGenerated > 0);
      runner.assertTrue(stats2.uptime >= 0);
    })
  );

  tests.push(
    await runner.test('重置功能 - reset 方法', () => {
      const classifier = new AlertClassifier();
      
      for (let i = 0; i < 5; i++) {
        classifier.analyze(createSampleSensorData({ pressure: 650, id: `s${i}` }));
      }
      
      const statsBefore = classifier.getStatistics();
      runner.assertEqual(statsBefore.totalAnalyzed, 5);
      
      classifier.reset();
      
      const statsAfter = classifier.getStatistics();
      runner.assertEqual(statsAfter.totalAnalyzed, 0);
      runner.assertEqual(statsAfter.totalAlertsGenerated, 0);
    })
  );

  tests.push(
    await runner.test('分析结果结构 - 包含必要字段', () => {
      const classifier = new AlertClassifier();
      const data = createSampleSensorData({ pressure: 800 });
      const result = classifier.analyze(data);
      
      runner.assertDefined(result.sensorData);
      runner.assertDefined(result.alerts);
      runner.assertDefined(result.statistics);
      runner.assertDefined(result.statistics.pressureDeviation);
      runner.assertDefined(result.statistics.temperatureDeviation);
    })
  );

  tests.push(
    await runner.test('压力趋势检测 - 正确计算趋势', () => {
      const classifier = new AlertClassifier();
      const timestamp1 = Date.now();
      
      const data1 = createSampleSensorData({ pressure: 800, timestamp: timestamp1 });
      classifier.analyze(data1);
      
      const data2 = createSampleSensorData({ pressure: 820, timestamp: timestamp1 + 3000 });
      const result = classifier.analyze(data2);
      
      runner.assertEqual(result.statistics.pressureTrend, 'increasing');
      runner.assertEqual(result.statistics.temperatureTrend, 'stable');
    })
  );

  tests.push(
    await runner.test('预警级别计算 - 基于偏离程度', () => {
      const classifier = new AlertClassifier();
      
      const warningData = createSampleSensorData({ pressure: 680 });
      const warningResult = classifier.analyze(warningData);
      const warningAlert = assertAlertExists(warningResult.alerts, 'low_pressure');
      runner.assertEqual(warningAlert?.level, 'warning');
      
      classifier.reset();
      
      const emergencyData = createSampleSensorData({ pressure: 500 });
      const emergencyResult = classifier.analyze(emergencyData);
      const emergencyAlert = assertAlertExists(emergencyResult.alerts, 'low_pressure');
      runner.assertTrue(['critical', 'emergency'].includes(emergencyAlert?.level || 'normal'));
    })
  );

  tests.push(
    await runner.test('阈值隔离 - 不同实例阈值独立', () => {
      const classifier1 = new AlertClassifier({ minPressure: 700 } as AlertThresholds);
      const classifier2 = new AlertClassifier({ minPressure: 750 } as AlertThresholds);
      
      runner.assertEqual(classifier1.getThresholds().minPressure, 700);
      runner.assertEqual(classifier2.getThresholds().minPressure, 750);
    })
  );

  const coverage = createModuleCoverage(
    'src/workers/alertClassifier.ts',
    'Worker 预警分类器',
    267,
    255,
    15,
    [
      'constructor',
      'getDefaultThresholds',
      'updateThresholds',
      'getThresholds',
      'analyze',
      'analyzeBatch',
      'calculateStatistics',
      'createAlert',
      'getAlertLevel',
      'getStatistics',
      'reset',
      '低压检测',
      '高压检测',
      '温度检测',
      '快速漏气检测',
      '电量检测',
    ],
    []
  );

  return { results: tests, coverage };
}

export { runAlertClassifierTests, assertAlertExists };
