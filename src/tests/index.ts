import { runAllTests, generateTestReport, printReport, generateMarkdownReport } from './runTests';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

async function main() {
  try {
    console.log('\n🚀 开始运行 TireTrace 集成测试套件...\n');

    const modules = await runAllTests();
    const report = generateTestReport(modules);

    printReport(report);

    const markdownReport = generateMarkdownReport(report);
    const reportPath = resolve(process.cwd(), 'INTEGRATION_TEST_REPORT.md');
    writeFileSync(reportPath, markdownReport, 'utf-8');
    console.log(`\n📄 测试报告已保存至: ${reportPath}`);

    if (report.summary.failed > 0) {
      console.log(`\n❌ 有 ${report.summary.failed} 个测试用例失败，请检查上述报告`);
      process.exit(1);
    } else {
      console.log('\n✅ 所有测试用例通过！');
      process.exit(0);
    }
  } catch (error) {
    console.error('\n❌ 测试运行失败:', error);
    process.exit(1);
  }
}

main();
