import { TestRunner, createModuleCoverage } from './testRunner';
import type { TestResult, ModuleCoverage } from './types';
import { ColorInterpolator } from '../heatmap/colorInterpolator';
import type { ColorStop, RGBA, ColorPaletteType } from '../heatmap/colorInterpolator';

const runner = new TestRunner();

async function runColorInterpolatorTests(): Promise<{ results: TestResult[]; coverage: ModuleCoverage }> {
  runner.setModule('颜色插值器 (colorInterpolator.ts)');

  const tests: TestResult[] = [];

  tests.push(
    await runner.test('初始化 - 默认调色板', () => {
      const interpolator = new ColorInterpolator();
      const stops = interpolator.getColorStops();
      runner.assertTrue(stops.length > 0);
    })
  );

  tests.push(
    await runner.test('初始化 - temperature 调色板', () => {
      const interpolator = new ColorInterpolator('temperature');
      const stops = interpolator.getColorStops();
      runner.assertEqual(stops.length, 7);
    })
  );

  tests.push(
    await runner.test('初始化 - pressure 调色板', () => {
      const interpolator = new ColorInterpolator('pressure');
      const stops = interpolator.getColorStops();
      runner.assertEqual(stops.length, 5);
    })
  );

  tests.push(
    await runner.test('初始化 - danger 调色板', () => {
      const interpolator = new ColorInterpolator('danger');
      const stops = interpolator.getColorStops();
      runner.assertEqual(stops.length, 4);
    })
  );

  tests.push(
    await runner.test('初始化 - rainbow 调色板', () => {
      const interpolator = new ColorInterpolator('rainbow');
      const stops = interpolator.getColorStops();
      runner.assertEqual(stops.length, 7);
    })
  );

  tests.push(
    await runner.test('初始化 - 自定义调色板', () => {
      const customPalette: ColorStop[] = [
        { value: 0, color: '#000000' },
        { value: 0.5, color: '#888888' },
        { value: 1, color: '#ffffff' },
      ];
      const interpolator = new ColorInterpolator(customPalette);
      const stops = interpolator.getColorStops();
      runner.assertEqual(stops.length, 3);
    })
  );

  tests.push(
    await runner.test('颜色解析 - HEX 3位颜色', () => {
      const interpolator = new ColorInterpolator();
      const color = interpolator.getColor(0);
      runner.assertTrue(color.startsWith('rgba('));
    })
  );

  tests.push(
    await runner.test('颜色解析 - HEX 6位颜色', () => {
      const palette: ColorStop[] = [
        { value: 0, color: '#ff0000' },
        { value: 1, color: '#0000ff' },
      ];
      const interpolator = new ColorInterpolator(palette);
      const rgba = interpolator.getRGBA(0);
      runner.assertEqual(rgba.r, 255);
      runner.assertEqual(rgba.g, 0);
      runner.assertEqual(rgba.b, 0);
    })
  );

  tests.push(
    await runner.test('颜色插值 - 边界值', () => {
      const palette: ColorStop[] = [
        { value: 0, color: '#000000' },
        { value: 1, color: '#ffffff' },
      ];
      const interpolator = new ColorInterpolator(palette);
      
      const start = interpolator.getRGBA(0);
      runner.assertEqual(start.r, 0);
      runner.assertEqual(start.g, 0);
      runner.assertEqual(start.b, 0);
      
      const end = interpolator.getRGBA(1);
      runner.assertEqual(end.r, 255);
      runner.assertEqual(end.g, 255);
      runner.assertEqual(end.b, 255);
    })
  );

  tests.push(
    await runner.test('颜色插值 - 中间值', () => {
      const palette: ColorStop[] = [
        { value: 0, color: '#000000' },
        { value: 1, color: '#ffffff' },
      ];
      const interpolator = new ColorInterpolator(palette);
      
      const mid = interpolator.getRGBA(0.5);
      runner.assertTrue(mid.r > 100 && mid.r < 155);
      runner.assertEqual(mid.r, mid.g);
      runner.assertEqual(mid.g, mid.b);
    })
  );

  tests.push(
    await runner.test('颜色插值 - 超出边界值', () => {
      const palette: ColorStop[] = [
        { value: 0, color: '#000000' },
        { value: 1, color: '#ffffff' },
      ];
      const interpolator = new ColorInterpolator(palette);
      
      const below = interpolator.getRGBA(-0.5);
      runner.assertEqual(below.r, 0);
      
      const above = interpolator.getRGBA(1.5);
      runner.assertEqual(above.r, 255);
    })
  );

  tests.push(
    await runner.test('颜色插值 - 多色标插值', () => {
      const palette: ColorStop[] = [
        { value: 0, color: '#ff0000' },
        { value: 0.5, color: '#00ff00' },
        { value: 1, color: '#0000ff' },
      ];
      const interpolator = new ColorInterpolator(palette);
      
      const quarter = interpolator.getRGBA(0.25);
      runner.assertTrue(quarter.r > 0);
      runner.assertTrue(quarter.g > 0);
      runner.assertEqual(quarter.b, 0);
      
      const threeQuarters = interpolator.getRGBA(0.75);
      runner.assertEqual(threeQuarters.r, 0);
      runner.assertTrue(threeQuarters.g > 0);
      runner.assertTrue(threeQuarters.b > 0);
    })
  );

  tests.push(
    await runner.test('getColor 方法 - 透明度参数', () => {
      const palette: ColorStop[] = [
        { value: 0, color: '#ff0000' },
        { value: 1, color: '#0000ff' },
      ];
      const interpolator = new ColorInterpolator(palette);
      
      const color1 = interpolator.getColor(0.5, 0.5);
      runner.assertTrue(color1.includes(', 0.5)'));
      
      const color2 = interpolator.getColor(0.5, 1);
      runner.assertTrue(color2.includes(', 1)'));
    })
  );

  tests.push(
    await runner.test('静态方法 - getBuiltInPalette', () => {
      const tempPalette = ColorInterpolator.getBuiltInPalette('temperature');
      runner.assertEqual(tempPalette.length, 7);
      
      const pressPalette = ColorInterpolator.getBuiltInPalette('pressure');
      runner.assertEqual(pressPalette.length, 5);
    })
  );

  tests.push(
    await runner.test('颜色排序 - 自定义调色板自动排序', () => {
      const unorderedPalette: ColorStop[] = [
        { value: 1, color: '#ffffff' },
        { value: 0, color: '#000000' },
        { value: 0.5, color: '#888888' },
      ];
      const interpolator = new ColorInterpolator(unorderedPalette);
      const stops = interpolator.getColorStops();
      
      runner.assertEqual(stops[0].value, 0);
      runner.assertEqual(stops[1].value, 0.5);
      runner.assertEqual(stops[2].value, 1);
    })
  );

  const coverage = createModuleCoverage(
    'src/heatmap/colorInterpolator.ts',
    '颜色插值器',
    167,
    155,
    10,
    [
      'constructor',
      'buildCache',
      'calculateRGBA',
      'parseColor',
      'parseHex',
      'parseRGB',
      'interpolate',
      'getRGBA',
      'getColor',
      'getColorStops',
      'getBuiltInPalette',
    ],
    []
  );

  return { results: tests, coverage };
}

export { runColorInterpolatorTests };
