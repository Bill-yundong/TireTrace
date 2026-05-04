import type { TestResult, ModuleCoverage } from './types';

export class TestRunner {
  private results: TestResult[] = [];
  private currentModule: string = '';

  setModule(moduleName: string): void {
    this.currentModule = moduleName;
  }

  async test(
    name: string,
    testFn: () => void | Promise<void>
  ): Promise<TestResult> {
    const startTime = performance.now();
    
    try {
      await testFn();
      const duration = performance.now() - startTime;
      const result = {
        testName: name,
        module: this.currentModule,
        status: 'passed' as const,
        duration,
      };
      this.results.push(result);
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      const result = {
        testName: name,
        module: this.currentModule,
        status: 'failed' as const,
        duration,
        error: error instanceof Error ? error.message : String(error),
      };
      this.results.push(result);
      return result;
    }
  }

  assertEqual(actual: unknown, expected: unknown, message?: string): void {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(
        `${message || 'Assertion failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  assertTrue(value: boolean, message?: string): void {
    if (!value) {
      throw new Error(message || 'Assertion failed: expected true');
    }
  }

  assertFalse(value: boolean, message?: string): void {
    if (value) {
      throw new Error(message || 'Assertion failed: expected false');
    }
  }

  assertDefined<T>(value: T | undefined | null, message?: string): T {
    if (value === undefined || value === null) {
      throw new Error(message || 'Assertion failed: expected value to be defined');
    }
    return value;
  }

  assertThrows(fn: () => void, message?: string): void {
    try {
      fn();
      throw new Error(message || 'Assertion failed: expected function to throw');
    } catch {
    }
  }

  getResults(): TestResult[] {
    return [...this.results];
  }

  clearResults(): void {
    this.results = [];
  }
}

export function createModuleCoverage(
  filePath: string,
  moduleName: string,
  totalLines: number,
  coveredLines: number,
  totalFunctions: number,
  coveredFunctions: string[],
  uncoveredFunctions: string[]
): ModuleCoverage {
  return {
    filePath,
    moduleName,
    lineCoverage: totalLines > 0 ? (coveredLines / totalLines) * 100 : 100,
    functionCoverage: totalFunctions > 0 ? (coveredFunctions.length / totalFunctions) * 100 : 100,
    coveredFunctions,
    uncoveredFunctions,
  };
}
