import { ColorInterpolator, type ColorPaletteType, type ColorStop } from './colorInterpolator';
import type { HeatmapData, HeatmapCell } from '../types';

export interface HeatmapRendererOptions {
  canvasWidth: number;
  canvasHeight: number;
  cellSize: number;
  radius: number;
  opacity: number;
  palette: ColorPaletteType | ColorStop[];
  useSmoothing: boolean;
  showValues: boolean;
}

const DEFAULT_OPTIONS: HeatmapRendererOptions = {
  canvasWidth: 800,
  canvasHeight: 600,
  cellSize: 40,
  radius: 60,
  opacity: 0.8,
  palette: 'temperature',
  useSmoothing: true,
  showValues: false,
};

export class HeatmapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private options: HeatmapRendererOptions;
  private colorInterpolator: ColorInterpolator;
  private currentData: HeatmapData | null = null;

  constructor(canvas: HTMLCanvasElement, options?: Partial<HeatmapRendererOptions>) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }
    this.ctx = ctx;
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.colorInterpolator = new ColorInterpolator(this.options.palette);
    this.updateCanvasSize();
  }

  private updateCanvasSize(): void {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.options.canvasWidth * dpr;
    this.canvas.height = this.options.canvasHeight * dpr;
    this.canvas.style.width = `${this.options.canvasWidth}px`;
    this.canvas.style.height = `${this.options.canvasHeight}px`;
    this.ctx.scale(dpr, dpr);
  }

  setOptions(options: Partial<HeatmapRendererOptions>): void {
    this.options = { ...this.options, ...options };
    if (options.palette) {
      this.colorInterpolator = new ColorInterpolator(options.palette);
    }
    this.updateCanvasSize();
    if (this.currentData) {
      this.render(this.currentData);
    }
  }

  getOptions(): HeatmapRendererOptions {
    return { ...this.options };
  }

  render(data: HeatmapData): void {
    this.currentData = data;
    this.ctx.clearRect(0, 0, this.options.canvasWidth, this.options.canvasHeight);

    if (data.grid.length === 0) {
      return;
    }

    const xScale = this.options.canvasWidth / (data.maxX - data.minX);
    const yScale = this.options.canvasHeight / (data.maxY - data.minY);

    if (this.options.useSmoothing) {
      this.renderSmoothHeatmap(data, xScale, yScale);
    } else {
      this.renderGridHeatmap(data, xScale, yScale);
    }

    if (this.options.showValues) {
      this.renderValueLabels(data, xScale, yScale);
    }
  }

  private renderSmoothHeatmap(data: HeatmapData, xScale: number, yScale: number): void {
    const points: { x: number; y: number; value: number }[] = [];

    for (const row of data.grid) {
      for (const cell of row) {
        const x = (cell.x - data.minX) * xScale;
        const y = (cell.y - data.minY) * yScale;
        points.push({ x, y, value: cell.value });
      }
    }

    this.drawRadialGradientPoints(points, data.minValue, data.maxValue);
  }

  private drawRadialGradientPoints(
    points: { x: number; y: number; value: number }[],
    minValue: number,
    maxValue: number
  ): void {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = this.options.canvasWidth;
    tempCanvas.height = this.options.canvasHeight;
    const tempCtx = tempCanvas.getContext('2d')!;

    for (const point of points) {
      const normalizedValue = maxValue === minValue 
        ? 0.5 
        : (point.value - minValue) / (maxValue - minValue);

      const alpha = normalizedValue * this.options.opacity;

      const gradient = tempCtx.createRadialGradient(
        point.x, point.y, 0,
        point.x, point.y, this.options.radius
      );

      gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      tempCtx.fillStyle = gradient;
      tempCtx.beginPath();
      tempCtx.arc(point.x, point.y, this.options.radius, 0, Math.PI * 2);
      tempCtx.fill();
    }

    this.applyColorMap(tempCtx, minValue, maxValue);
  }

  private applyColorMap(tempCtx: CanvasRenderingContext2D, _minValue: number, _maxValue: number): void {
    const imageData = tempCtx.getImageData(0, 0, this.options.canvasWidth, this.options.canvasHeight);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;

      if (alpha > 0) {
        const color = this.colorInterpolator.getRGBA(alpha);
        data[i] = color.r;
        data[i + 1] = color.g;
        data[i + 2] = color.b;
        data[i + 3] = Math.round(alpha * 255 * this.options.opacity);
      }
    }

    this.ctx.putImageData(imageData, 0, 0);
  }

  private renderGridHeatmap(data: HeatmapData, xScale: number, yScale: number): void {
    for (const row of data.grid) {
      for (const cell of row) {
        const x = (cell.x - data.minX) * xScale;
        const y = (cell.y - data.minY) * yScale;
        
        const normalizedValue = data.maxValue === data.minValue 
          ? 0.5 
          : (cell.value - data.minValue) / (data.maxValue - data.minValue);

        this.ctx.fillStyle = this.colorInterpolator.getColor(normalizedValue, this.options.opacity);
        this.ctx.fillRect(x, y, this.options.cellSize, this.options.cellSize);
      }
    }
  }

  private renderValueLabels(data: HeatmapData, xScale: number, yScale: number): void {
    this.ctx.font = '12px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    for (const row of data.grid) {
      for (const cell of row) {
        const x = (cell.x - data.minX) * xScale + this.options.cellSize / 2;
        const y = (cell.y - data.minY) * yScale + this.options.cellSize / 2;

        const normalizedValue = data.maxValue === data.minValue 
          ? 0.5 
          : (cell.value - data.minValue) / (data.maxValue - data.minValue);

        this.ctx.fillStyle = normalizedValue > 0.5 ? '#000000' : '#ffffff';
        this.ctx.fillText(cell.value.toFixed(1), x, y);
      }
    }
  }

  renderLegend(): HTMLCanvasElement {
    const legendCanvas = document.createElement('canvas');
    const width = 200;
    const height = 30;
    legendCanvas.width = width;
    legendCanvas.height = height;
    const ctx = legendCanvas.getContext('2d')!;

    for (let i = 0; i < width; i++) {
      const value = i / width;
      ctx.fillStyle = this.colorInterpolator.getColor(value, this.options.opacity);
      ctx.fillRect(i, 0, 1, height);
    }

    ctx.strokeStyle = '#ccc';
    ctx.strokeRect(0, 0, width, height);

    return legendCanvas;
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.options.canvasWidth, this.options.canvasHeight);
    this.currentData = null;
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  static prepareHeatmapData(
    cells: HeatmapCell[],
    dataType: 'pressure' | 'temperature'
  ): HeatmapData {
    if (cells.length === 0) {
      return {
        grid: [],
        minX: 0,
        maxX: 0,
        minY: 0,
        maxY: 0,
        minValue: 0,
        maxValue: 0,
        dataType,
      };
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minValue = Infinity, maxValue = -Infinity;

    for (const cell of cells) {
      minX = Math.min(minX, cell.x);
      maxX = Math.max(maxX, cell.x);
      minY = Math.min(minY, cell.y);
      maxY = Math.max(maxY, cell.y);
      minValue = Math.min(minValue, cell.value);
      maxValue = Math.max(maxValue, cell.value);
    }

    const xRange = maxX - minX;
    const yRange = maxY - minY;
    const gridSize = 10;
    const grid: HeatmapCell[][] = [];

    for (let i = 0; i < gridSize; i++) {
      const row: HeatmapCell[] = [];
      for (let j = 0; j < gridSize; j++) {
        const x = minX + (xRange / (gridSize - 1)) * j;
        const y = minY + (yRange / (gridSize - 1)) * i;
        
        let nearestCell = cells[0];
        let minDist = Infinity;

        for (const cell of cells) {
          const dist = Math.hypot(cell.x - x, cell.y - y);
          if (dist < minDist) {
            minDist = dist;
            nearestCell = cell;
          }
        }

        row.push({
          x,
          y,
          value: nearestCell.value,
          tireId: nearestCell.tireId,
          vehicleId: nearestCell.vehicleId,
        });
      }
      grid.push(row);
    }

    return {
      grid,
      minX,
      maxX,
      minY,
      maxY,
      minValue,
      maxValue,
      dataType,
    };
  }
}
