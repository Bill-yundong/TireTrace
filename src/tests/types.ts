export interface TestResult {
  testName: string;
  module: string;
  status: 'passed' | 'failed' | 'skipped';
  duration: number;
  error?: string;
  coverage?: CoverageInfo;
}

export interface CoverageInfo {
  coveredLines: number;
  totalLines: number;
  coveredFunctions: number;
  totalFunctions: number;
}

export interface ModuleCoverage {
  filePath: string;
  moduleName: string;
  lineCoverage: number;
  functionCoverage: number;
  coveredFunctions: string[];
  uncoveredFunctions: string[];
}

export interface TestSuite {
  name: string;
  tests: TestResult[];
  coverage: ModuleCoverage[];
  startTime: number;
  endTime: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
}

export interface IntegrationTestReport {
  project: string;
  version: string;
  testDate: string;
  summary: {
    totalTests: number;
    passed: number;
    failed: number;
    skipped: number;
    totalDuration: number;
  };
  modules: {
    [key: string]: {
      tests: TestResult[];
      coverage: ModuleCoverage;
      status: 'passed' | 'failed' | 'partial';
    };
  };
  testSuites: TestSuite[];
  environment: {
    nodeVersion: string;
    typescriptVersion: string;
    svelteVersion: string;
  };
  issues: string[];
  recommendations: string[];
}

export function createTestResult(
  testName: string,
  module: string,
  status: 'passed' | 'failed' | 'skipped',
  duration: number,
  error?: string
): TestResult {
  return {
    testName,
    module,
    status,
    duration,
    error,
  };
}
