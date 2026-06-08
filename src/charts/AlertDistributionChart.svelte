<script lang="ts">
  import EChart from './EChart.svelte';
  import type { EChartsOption } from 'echarts';
  import type { Alert } from '../types';

  export let alerts: Alert[] = [];

  $: chartOption = buildOption(alerts);

  function buildOption(data: Alert[]): EChartsOption {
    const levelMap: Record<string, { name: string; color: string }> = {
      emergency: { name: '紧急', color: '#ef4444' },
      critical: { name: '严重', color: '#f97316' },
      warning: { name: '警告', color: '#eab308' },
      normal: { name: '正常', color: '#22c55e' },
    };

    const levelCounts: Record<string, number> = {};
    const typeCounts: Record<string, number> = {};

    for (const alert of data) {
      levelCounts[alert.level] = (levelCounts[alert.level] || 0) + 1;
      typeCounts[alert.type] = (typeCounts[alert.type] || 0) + 1;
    }

    const pieData = Object.entries(levelCounts).map(([level, count]) => ({
      name: levelMap[level]?.name || level,
      value: count,
      itemStyle: { color: levelMap[level]?.color || '#94a3b8' },
    }));

    const typeNameMap: Record<string, string> = {
      low_pressure: '低压',
      high_pressure: '高压',
      low_temperature: '低温',
      high_temperature: '高温',
      rapid_leak: '快速漏气',
      battery_low: '电量低',
    };

    const barCategories = Object.keys(typeCounts).map(t => typeNameMap[t] || t);
    const barValues = Object.values(typeCounts);
    const barColors = ['#3b82f6', '#8b5cf6', '#06b6d4', '#f97316', '#ef4444', '#64748b'];

    return {
      tooltip: { trigger: 'item' },
      grid: { left: 70, right: 20, top: 20, bottom: 30, containLabel: false },
      series: [
        {
          name: '预警级别',
          type: 'pie',
          radius: ['35%', '60%'],
          center: ['25%', '50%'],
          label: {
            formatter: '{b}\n{c}件',
            fontSize: 11,
          },
          data: pieData,
        },
        {
          name: '预警类型',
          type: 'bar',
          data: barValues.map((v, i) => ({
            value: v,
            itemStyle: { color: barColors[i % barColors.length] },
          })),
          xAxisIndex: 0,
          yAxisIndex: 0,
          barWidth: '50%',
        },
      ],
      xAxis: [
        {
          type: 'category',
          data: barCategories,
          axisLabel: { fontSize: 10, interval: 0, rotate: 20 },
          gridIndex: 0,
          position: 'bottom',
        },
      ],
      yAxis: [
        {
          type: 'value',
          name: '次数',
          nameTextStyle: { fontSize: 11 },
          gridIndex: 0,
        },
      ],
    };
  }
</script>

<EChart option={chartOption} style="width: 100%; height: 350px;" />
