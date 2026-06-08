<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as echarts from 'echarts';
  import type { EChartsOption, ECharts } from 'echarts';

  export let option: EChartsOption = {};
  export let style: string = 'width: 100%; height: 400px;';
  export let theme: string | object = '';

  let container: HTMLDivElement;
  let chart: ECharts | null = null;

  $: if (chart && option) {
    chart.setOption(option, true);
  }

  function handleResize() {
    chart?.resize();
  }

  onMount(() => {
    chart = echarts.init(container, theme || undefined);
    if (option) {
      chart.setOption(option);
    }
    window.addEventListener('resize', handleResize);
  });

  onDestroy(() => {
    window.removeEventListener('resize', handleResize);
    if (chart) {
      chart.dispose();
      chart = null;
    }
  });

  export function getChart(): ECharts | null {
    return chart;
  }
</script>

<div bind:this={container} class="echart-container" {style}></div>

<style>
  .echart-container {
    min-height: 200px;
  }
</style>
