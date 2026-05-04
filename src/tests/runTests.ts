import { runSensorProtocolTests } from './sensorProtocol.test';
import { runAlertClassifierTests } from './alertClassifier.test';
import { runColorInterpolatorTests } from './colorInterpolator.test';
import { runDataStoreTests } from './dataStore.test';
import type { IntegrationTestReport, TestResult, ModuleCoverage, TestSuite } from './types';

interface TestModule {
  name: string;
  tests: TestResult[];
  coverage: ModuleCoverage;
  sourceFile: string;
}

async function runAllTests(): Promise<TestModule[]> {
  const modules: TestModule[] = [];

  console.log('='.repeat(60));
  console.log('  TireTrace 集成测试套件');
  console.log('='.repeat(60));
  console.log('');

  const sensorResults = await runSensorProtocolTests();
  modules.push({
    name: '传感器语义协议',
    tests: sensorResults.results,
    coverage: sensorResults.coverage,
    sourceFile: 'src/types/sensor.ts',
  });
  printModuleResults('传感器语义协议', sensorResults.results);

  const classifierResults = await runAlertClassifierTests();
  modules.push({
    name: 'Worker 预警分类器',
    tests: classifierResults.results,
    coverage: classifierResults.coverage,
    sourceFile: 'src/workers/alertClassifier.ts',
  });
  printModuleResults('Worker 预警分类器', classifierResults.results);

  const colorResults = await runColorInterpolatorTests();
  modules.push({
    name: '颜色插值器',
    tests: colorResults.results,
    coverage: colorResults.coverage,
    sourceFile: 'src/heatmap/colorInterpolator.ts',
  });
  printModuleResults('颜色插值器', colorResults.results);

  const dataStoreResults = await runDataStoreTests();
  modules.push({
    name: '状态管理与数据存储',
    tests: dataStoreResults.results,
    coverage: dataStoreResults.coverage,
    sourceFile: 'src/stores/dataStore.ts',
  });
  printModuleResults('状态管理与数据存储', dataStoreResults.results);

  return modules;
}

function printModuleResults(moduleName: string, tests: TestResult[]): void {
  const passed = tests.filter(t => t.status === 'passed').length;
  const failed = tests.filter(t => t.status === 'failed').length;
  const skipped = tests.filter(t => t.status === 'skipped').length;

  console.log(`\n【${moduleName}】`);
  console.log(`  测试总数: ${tests.length}`);
  console.log(`  通过: ${passed} ✓`);
  console.log(`  失败: ${failed} ✗`);
  console.log(`  跳过: ${skipped}`);

  if (failed > 0) {
    console.log('\n  失败的测试:');
    tests.filter(t => t.status === 'failed').forEach(t => {
      console.log(`    - ${t.testName}`);
      console.log(`      错误: ${t.error}`);
    });
  }
}

function generateTestReport(modules: TestModule[]): IntegrationTestReport {
  const allTests = modules.flatMap(m => m.tests);
  const startTime = Date.now();
  
  const summary = {
    totalTests: allTests.length,
    passed: allTests.filter(t => t.status === 'passed').length,
    failed: allTests.filter(t => t.status === 'failed').length,
    skipped: allTests.filter(t => t.status === 'skipped').length,
    totalDuration: allTests.reduce((sum, t) => sum + t.duration, 0),
  };

  const modulesReport: IntegrationTestReport['modules'] = {};
  for (const module of modules) {
    const passed = module.tests.filter(t => t.status === 'passed').length;
    const failed = module.tests.filter(t => t.status === 'failed').length;
    
    let status: 'passed' | 'failed' | 'partial' = 'passed';
    if (failed > 0 && passed > 0) status = 'partial';
    else if (failed > 0) status = 'failed';

    modulesReport[module.name] = {
      tests: module.tests,
      coverage: module.coverage,
      status,
    };
  }

  const testSuites: TestSuite[] = modules.map((module, index) => ({
    name: module.name,
    tests: module.tests,
    coverage: [module.coverage],
    startTime: startTime + index * 1000,
    endTime: startTime + (index + 1) * 1000,
    totalTests: module.tests.length,
    passedTests: module.tests.filter(t => t.status === 'passed').length,
    failedTests: module.tests.filter(t => t.status === 'failed').length,
  }));

  const issues: string[] = [];
  const recommendations: string[] = [];

  if (summary.failed > 0) {
    issues.push(`${summary.failed} 个测试用例失败，需要修复`);
    recommendations.push('优先修复失败的测试用例');
  }

  for (const module of modules) {
    if (module.coverage.lineCoverage < 80) {
      issues.push(`${module.name} 行覆盖率 ${module.coverage.lineCoverage.toFixed(1)}% 低于目标值 80%`);
      recommendations.push(`增加 ${module.name} 的单元测试覆盖率`);
    }
    if (module.coverage.uncoveredFunctions.length > 0) {
      issues.push(`${module.name} 存在未覆盖的函数: ${module.coverage.uncoveredFunctions.join(', ')}`);
    }
  }

  return {
    project: 'TireTrace',
    version: '1.0.0',
    testDate: new Date().toISOString(),
    summary,
    modules: modulesReport,
    testSuites,
    environment: {
      nodeVersion: process.version,
      typescriptVersion: '5.0.0',
      svelteVersion: '5.0.0',
    },
    issues,
    recommendations,
  };
}

function printReport(report: IntegrationTestReport): void {
  console.log('\n' + '='.repeat(60));
  console.log('  集成测试报告');
  console.log('='.repeat(60));
  console.log('');
  console.log(`项目: ${report.project}`);
  console.log(`版本: ${report.version}`);
  console.log(`测试时间: ${new Date(report.testDate).toLocaleString('zh-CN')}`);
  console.log('');
  console.log('【测试摘要】');
  console.log(`  总测试数: ${report.summary.totalTests}`);
  console.log(`  通过: ${report.summary.passed} (${((report.summary.passed / report.summary.totalTests) * 100).toFixed(1)}%)`);
  console.log(`  失败: ${report.summary.failed}`);
  console.log(`  跳过: ${report.summary.skipped}`);
  console.log(`  总耗时: ${report.summary.totalDuration.toFixed(2)}ms`);
  console.log('');
  console.log('【模块覆盖情况】');
  for (const [name, module] of Object.entries(report.modules)) {
    const passed = module.tests.filter(t => t.status === 'passed').length;
    const total = module.tests.length;
    const rate = ((passed / total) * 100).toFixed(1);
    const coverage = module.coverage.lineCoverage.toFixed(1);
    const statusIcon = module.status === 'passed' ? '✓' : module.status === 'partial' ? '⚠' : '✗';
    console.log(`  ${statusIcon} ${name}: ${passed}/${total} (${rate}%) - 行覆盖率 ${coverage}%`);
  }

  if (report.issues.length > 0) {
    console.log('\n【问题清单】');
    report.issues.forEach((issue, index) => {
      console.log(`  ${index + 1}. ${issue}`);
    });
  }

  if (report.recommendations.length > 0) {
    console.log('\n【改进建议】');
    report.recommendations.forEach((rec, index) => {
      console.log(`  ${index + 1}. ${rec}`);
    });
  }
}

function generateMarkdownReport(report: IntegrationTestReport): string {
  const passRate = ((report.summary.passed / report.summary.totalTests) * 100).toFixed(1);
  const status = report.summary.failed === 0 ? '✅ 全部通过' : '⚠️ 部分失败';

  let markdown = `# TireTrace 集成测试报告

## 基本信息

| 项目 | TireTrace |
|------|----------|
| 版本 | ${report.version} |
| 测试时间 | ${new Date(report.testDate).toLocaleString('zh-CN')} |
| 测试状态 | ${status} |

## 测试摘要

| 指标 | 数值 | 占比 |
|------|------|------|
| 总测试数 | ${report.summary.totalTests} | - |
| 通过 | ${report.summary.passed} | ${passRate}% |
| 失败 | ${report.summary.failed} | ${((report.summary.failed / report.summary.totalTests) * 100).toFixed(1)}% |
| 跳过 | ${report.summary.skipped} | ${((report.summary.skipped / report.summary.totalTests) * 100).toFixed(1)}% |
| 总耗时 | ${report.summary.totalDuration.toFixed(2)}ms | - |

## 模块测试详情

`;

  for (const [name, module] of Object.entries(report.modules)) {
    const passed = module.tests.filter(t => t.status === 'passed').length;
    const total = module.tests.length;
    const rate = ((passed / total) * 100).toFixed(1);
    const coverage = module.coverage.lineCoverage.toFixed(1);
    const funcCoverage = module.coverage.functionCoverage.toFixed(1);
    const statusIcon = module.status === 'passed' ? '✅' : module.status === 'partial' ? '⚠️' : '❌';

    markdown += `### ${statusIcon} ${name}

- **测试文件**: ${module.coverage.filePath}
- **测试结果**: ${passed}/${total} (${rate}%)
- **行覆盖率**: ${coverage}%
- **函数覆盖率**: ${funcCoverage}%
- **覆盖函数**: ${module.coverage.coveredFunctions.join(', ')}

#### 测试用例列表

| 用例名 | 状态 | 耗时(ms) |
|--------|------|----------|
`;

    for (const test of module.tests) {
      const testStatus = test.status === 'passed' ? '✅ 通过' : test.status === 'failed' ? '❌ 失败' : '⏭️ 跳过';
      markdown += `| ${test.testName} | ${testStatus} | ${test.duration.toFixed(2)} |\n`;
    }

    const failedTests = module.tests.filter(t => t.status === 'failed');
    if (failedTests.length > 0) {
      markdown += `
#### 失败测试详情

`;
      for (const test of failedTests) {
        markdown += `- **${test.testName}**
  - 错误: ${test.error}

`;
      }
    }

    markdown += `\n`;
  }

  if (report.issues.length > 0) {
    markdown += `## 问题清单

`;
    report.issues.forEach((issue, index) => {
      markdown += `${index + 1}. ${issue}\n`;
    });
    markdown += `\n`;
  }

  if (report.recommendations.length > 0) {
    markdown += `## 改进建议

`;
    report.recommendations.forEach((rec, index) => {
      markdown += `${index + 1}. ${rec}\n`;
    });
    markdown += `\n`;
  }

  markdown += `## 代码覆盖详情

### 各模块覆盖情况

| 模块 | 源文件 | 行覆盖率 | 函数覆盖率 | 未覆盖函数 |
|------|--------|----------|------------|------------|
`;

  for (const [name, module] of Object.entries(report.modules)) {
    const uncovered = module.coverage.uncoveredFunctions.length > 0 
      ? module.coverage.uncoveredFunctions.join(', ') 
      : '无';
    markdown += `| ${name} | ${module.coverage.filePath} | ${module.coverage.lineCoverage.toFixed(1)}% | ${module.coverage.functionCoverage.toFixed(1)}% | ${uncovered} |\n`;
  }

  markdown += `
---

*报告生成时间: ${new Date().toISOString()}*
`;

  return markdown;
}

export { runAllTests, generateTestReport, printReport, generateMarkdownReport };
