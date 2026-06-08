<script lang="ts">
  import EChart from './EChart.svelte';
  import type { EChartsOption } from 'echarts';
  import type { SensorData } from '../types';

  export let sensorData: SensorData[] = [];
  export let selectedTireIds: string[] = [];
  export let timeRange: '1h' | '6h' | '24h' = '6h';

  $: chartOption = buildOption(sensorData, selectedTireIds, timeRange);

  function buildOption(data: SensorData[], tireIds: string[], range: string): EChartsOption {
    const now = Date.now();
    const rangeMs: Record<string, number> = {
      '1h': 3600000,
      '6h': 21600000,
      '24h': 86400000,
    };
    const cutoff = now - (rangeMs[range] || rangeMs['6h']);

    const tireGroups = new Map<string, { time: number[]; values: number[] }>();

    for (const d of data) {
      if (d.timestamp < cutoff) continue;
      if (tireIds.length > 0 && !tireIds.includes(d.tireId)) continue;

      if (!tireGroups.has(d.tireId)) {
        tireGroups.set(d.tireId, { time: [], values: [] });
      }
      const group = tireGroups.get(d.tireId)!;
      group.time.push(d.timestamp);
      group.values.push(d.temperature);
    }

    const series: EChartsOption['series'] = [];
    for (const [tireId, group] of tireGroups) {
      const indices = group.time.map((_, i) => i).sort((a, b) => group.time[a] - group.time[b]);
      const position = tireId.split('-').pop() || tireId;
      series.push({
        name: position,
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        data: indices.map(i => [group.time[i], group.values[i]]),
        markLine: {
          silent: true,
          lineStyle: { color: '#ef4444', type: 'dashed' },
          data: [{ yAxis: 75, name: '高温警戒' }],
        },
      });
    }

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          if (!Array.isArray(params)) return '';
          const time = new Date(params[0].data[0]).toLocaleTimeString('zh-CN');
          let html = `<div style="font-weight:600;margin-bottom:4px">${time}</div>`;
          for (const p of params) {
            html += `<div>${p.marker} ${p.seriesName}: <b>${p.data[1].toFixed(1)}</b> °C</div>`;
          }
          return html;
        },
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { fontSize: 11 },
      },
      grid: { left: 60, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'time',
        axisLabel: {
          formatter: (val: number) => new Date(val).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        },
      },
      yAxis: {
        type: 'value',
        name: '°C',
        nameTextStyle: { fontSize: 11 },
        axisLabel: { formatter: '{value}' },
      },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
      ],
      series,
    };
  }
</script>

<EChart option={chartOption} style="width: 100%; height: 350px;" />
