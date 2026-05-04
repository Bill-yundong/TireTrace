<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { HeatmapRenderer } from './heatmapRenderer';
  import type { ColorPaletteType, ColorStop } from './colorInterpolator';
  import type { HeatmapData } from '../types';

  export let data: HeatmapData | null = null;
  export let width = 800;
  export let height = 600;
  export let cellSize = 40;
  export let radius = 60;
  export let opacity = 0.8;
  export let palette: ColorPaletteType | ColorStop[] = 'temperature';
  export let useSmoothing = true;
  export let showValues = false;
  export let showLegend = true;

  let canvasElement: HTMLCanvasElement;
  let legendCanvasElement: HTMLCanvasElement;
  let renderer: HeatmapRenderer | null = null;

  $: if (renderer) {
    renderer.setOptions({
      canvasWidth: width,
      canvasHeight: height,
      cellSize,
      radius,
      opacity,
      palette,
      useSmoothing,
      showValues,
    });
  }

  $: if (renderer && data) {
    renderer.render(data);
    updateLegend();
  }

  function updateLegend() {
    if (renderer && legendCanvasElement) {
      const legend = renderer.renderLegend();
      const ctx = legendCanvasElement.getContext('2d');
      if (ctx) {
        legendCanvasElement.width = legend.width;
        legendCanvasElement.height = legend.height;
        ctx.drawImage(legend, 0, 0);
      }
    }
  }

  onMount(async () => {
    await tick();
    if (canvasElement) {
      renderer = new HeatmapRenderer(canvasElement, {
        canvasWidth: width,
        canvasHeight: height,
        cellSize,
        radius,
        opacity,
        palette,
        useSmoothing,
        showValues,
      });

      if (data) {
        renderer.render(data);
        updateLegend();
      }
    }
  });

  onDestroy(() => {
    if (renderer) {
      renderer.clear();
      renderer = null;
    }
  });

  export function getRenderer(): HeatmapRenderer | null {
    return renderer;
  }

  export function clear(): void {
    renderer?.clear();
  }
</script>

<div class="heatmap-container">
  <canvas bind:this={canvasElement} class="heatmap-canvas"></canvas>
  {#if showLegend && data}
    <div class="legend-container">
      <div class="legend-title">{data.dataType === 'pressure' ? '胎压 (kPa)' : '温度 (°C)'}</div>
      <canvas bind:this={legendCanvasElement} class="legend-canvas"></canvas>
      <div class="legend-scale">
        <span class="legend-min">{data.minValue.toFixed(1)}</span>
        <span class="legend-max">{data.maxValue.toFixed(1)}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .heatmap-container {
    position: relative;
    display: inline-block;
  }

  .heatmap-canvas {
    display: block;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
  }

  .legend-container {
    position: absolute;
    bottom: 16px;
    right: 16px;
    background: rgba(255, 255, 255, 0.95);
    padding: 12px;
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-md);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .legend-title {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
    text-align: center;
  }

  .legend-canvas {
    display: block;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
  }

  .legend-scale {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--text-secondary);
  }
</style>
