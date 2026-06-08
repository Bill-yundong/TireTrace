<script lang="ts">
  import EChart from './EChart.svelte';
  import type { EChartsOption } from 'echarts';
  import type { TireMetadata } from '../types';

  export let tireMetadata: TireMetadata[] = [];

  $: chartOption = buildOption(tireMetadata);

  function buildOption(tires: TireMetadata[]): EChartsOption {
    const displayTires = tires.slice(0, 20);

    const categories = displayTires.map(t => {
      const pos = t.position;
      const vid = t.vehicleId.replace('vehicle-', 'V');
      return `${vid}-${pos}`;
    });

    const usageData = displayTires.map(t => {
      const pct = Math.min(100, (t.currentKm / t.expectedLifespanKm) * 100);
      return pct;
    });

    const remainData = displayTires.map(t => {
      const pct = Math.min(100, (t.currentKm / t.expectedLifespanKm) * 100);
      return Math.max(0, 100 - pct);
    });

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return '';
          const idx = params[0].dataIndex;
          const tire = displayTires[idx];
          if (!tire) return '';
          const pct = ((tire.currentKm / tire.expectedLifespanKm) * 100).toFixed(1);
          return `<div style="font-weight:600;margin-bottom:4px">${tire.brand} ${tire.model}</div>
            <div>位置: ${tire.position}</div>
            <div>已行驶: ${(tire.currentKm / 1000).toFixed(0)}k km</div>
            <div>预期寿命: ${(tire.expectedLifespanKm / 1000).toFixed(0)}k km</div>
            <div>使用率: <b>${pct}%</b></div>
            <div>状态: ${tire.status}</div>`;
        },
      },
      legend: {
        bottom: 0,
        data: ['已使用', '剩余'],
        textStyle: { fontSize: 11 },
      },
      grid: { left: 100, right: 30, top: 10, bottom: 35 },
      xAxis: {
        type: 'value',
        max: 100,
        axisLabel: { formatter: '{value}%' },
      },
      yAxis: {
        type: 'category',
        data: categories,
        axisLabel: { fontSize: 10 },
        inverse: true,
      },
      series: [
        {
          name: '已使用',
          type: 'bar',
          stack: 'lifecycle',
          data: usageData.map(v => ({
            value: v,
            itemStyle: {
              color: v > 80 ? '#ef4444' : v > 50 ? '#f59e0b' : '#22c55e',
            },
          })),
          barWidth: '60%',
        },
        {
          name: '剩余',
          type: 'bar',
          stack: 'lifecycle',
          data: remainData,
          itemStyle: { color: '#e2e8f0' },
          barWidth: '60%',
        },
      ],
    };
  }
</script>

<EChart option={chartOption} style="width: 100%; height: 400px;" />
