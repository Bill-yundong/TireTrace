<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Heatmap } from '../heatmap';
  import { dataStore, fleetList, vehicleList, sensorDataLatest } from '../stores';
  import type { HeatmapData, FleetInfo, VehicleInfo, SensorData } from '../types';

  let pressureHeatmap: HeatmapData | null = null;
  let temperatureHeatmap: HeatmapData | null = null;
  let selectedFleet: string | null = null;
  let lastUpdate = Date.now();

  let fleetData: FleetInfo[] = [];
  let vehicleData: VehicleInfo[] = [];
  let sensorData: SensorData[] = [];

  let unsubFleet: (() => void) | null = null;
  let unsubVehicle: (() => void) | null = null;
  let unsubSensor: (() => void) | null = null;

  onMount(() => {
    updateHeatmaps();
    
    unsubFleet = fleetList.subscribe((v) => {
      fleetData = v;
      updateHeatmaps();
    });
    unsubVehicle = vehicleList.subscribe((v) => {
      vehicleData = v;
      updateHeatmaps();
    });
    unsubSensor = sensorDataLatest.subscribe((v) => {
      sensorData = v;
      updateHeatmaps();
      lastUpdate = Date.now();
    });
  });

  onDestroy(() => {
    unsubFleet?.();
    unsubVehicle?.();
    unsubSensor?.();
  });

  function updateHeatmaps() {
    pressureHeatmap = dataStore.getHeatmapData('pressure', selectedFleet || undefined);
    temperatureHeatmap = dataStore.getHeatmapData('temperature', selectedFleet || undefined);
  }

  function handleFleetChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    selectedFleet = target.value === 'all' ? null : target.value;
    updateHeatmaps();
  }

  function formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
</script>

<div class="dashboard">
  <header class="page-header">
    <div class="header-left">
      <h1 class="page-title">系统总览</h1>
      <p class="page-subtitle">实时监控跨车队、多地域的轮胎状态</p>
    </div>
    <div class="header-right">
      <div class="update-info">
        <span class="update-label">最后更新</span>
        <span class="update-time">{formatTime(lastUpdate)}</span>
      </div>
      <select class="fleet-select" on:change={handleFleetChange}>
        <option value="all">全部车队</option>
        {#each fleetData as fleet}
          <option value={fleet.fleetId} selected={selectedFleet === fleet.fleetId}>
            {fleet.name}
          </option>
        {/each}
      </select>
    </div>
  </header>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-icon">🚛</div>
      <div class="stat-content">
        <div class="stat-value">{vehicleData.length}</div>
        <div class="stat-label">车辆总数</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon">🛞</div>
      <div class="stat-content">
        <div class="stat-value">{sensorData.length}</div>
        <div class="stat-label">监测轮胎</div>
      </div>
    </div>
    <div class="stat-card warning">
      <div class="stat-icon">⚠️</div>
      <div class="stat-content">
        <div class="stat-value">{sensorData.filter(d => d.pressure < 720).length}</div>
        <div class="stat-label">胎压异常</div>
      </div>
    </div>
    <div class="stat-card info">
      <div class="stat-icon">📍</div>
      <div class="stat-content">
        <div class="stat-value">{fleetData.length}</div>
        <div class="stat-label">覆盖车队</div>
      </div>
    </div>
  </div>

  <div class="heatmap-section">
    <div class="heatmap-card">
      <div class="card-header">
        <h2 class="card-title">胎压热力图</h2>
        <span class="card-subtitle">单位: kPa</span>
      </div>
      <div class="heatmap-container">
        {#if pressureHeatmap}
          <Heatmap
            data={pressureHeatmap}
            width={700}
            height={350}
            palette="pressure"
            radius={70}
            opacity={0.85}
          />
        {/if}
      </div>
    </div>

    <div class="heatmap-card">
      <div class="card-header">
        <h2 class="card-title">温度热力图</h2>
        <span class="card-subtitle">单位: °C</span>
      </div>
      <div class="heatmap-container">
        {#if temperatureHeatmap}
          <Heatmap
            data={temperatureHeatmap}
            width={700}
            height={350}
            palette="temperature"
            radius={70}
            opacity={0.85}
          />
        {/if}
      </div>
    </div>
  </div>

  <div class="grid-row">
    <div class="data-card">
      <div class="card-header">
        <h2 class="card-title">车辆概览</h2>
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>车牌号</th>
              <th>车型</th>
              <th>轮胎数</th>
              <th>状态</th>
              <th>位置</th>
            </tr>
          </thead>
          <tbody>
            {#each vehicleData.slice(0, 8) as vehicle}
              <tr>
                <td class="plate">{vehicle.plateNumber}</td>
                <td>{vehicle.model}</td>
                <td>{vehicle.tireCount}</td>
                <td>
                  <span class="status-badge {vehicle.status}">
                    {vehicle.status === 'active' ? '运行中' : vehicle.status === 'idle' ? '待命中' : '维保中'}
                  </span>
                </td>
                <td class="location">
                  {vehicle.currentLocation.latitude.toFixed(2)}°N, {vehicle.currentLocation.longitude.toFixed(2)}°E
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <div class="data-card">
      <div class="card-header">
        <h2 class="card-title">实时传感器数据</h2>
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>轮胎位置</th>
              <th>胎压 (kPa)</th>
              <th>温度 (°C)</th>
              <th>电量 (%)</th>
            </tr>
          </thead>
          <tbody>
            {#each sensorData.slice(0, 10) as data}
              <tr>
                <td class="tire-pos">{data.tireId.split('-').pop()}</td>
                <td class="{data.pressure < 720 || data.pressure > 880 ? 'warning-value' : ''}">
                  {data.pressure.toFixed(1)}
                </td>
                <td class="{data.temperature > 75 ? 'warning-value' : ''}">
                  {data.temperature.toFixed(1)}
                </td>
                <td>
                  <div class="battery-bar">
                    <div 
                      class="battery-fill {data.batteryLevel < 30 ? 'low' : data.batteryLevel < 60 ? 'medium' : 'high'}"
                      style="width: {data.batteryLevel}%"
                    />
                  </div>
                  <span class="battery-text">{data.batteryLevel.toFixed(0)}</span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>

<style>
  .dashboard {
    min-height: 100%;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1.5rem;
  }

  .page-title {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0 0 0.25rem 0;
  }

  .page-subtitle {
    font-size: 0.875rem;
    color: var(--text-secondary);
    margin: 0;
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .update-info {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-size: 0.75rem;
  }

  .update-label {
    color: var(--text-secondary);
  }

  .update-time {
    color: var(--text-primary);
    font-weight: 600;
  }

  .fleet-select {
    padding: 0.5rem 1rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: var(--card-bg);
    color: var(--text-primary);
    font-size: 0.875rem;
    cursor: pointer;
    min-width: 150px;
  }

  .fleet-select:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  .stat-card {
    background: var(--card-bg);
    border-radius: var(--radius-lg);
    padding: 1.25rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: var(--shadow-sm);
    border: 1px solid var(--border-color);
  }

  .stat-icon {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(37, 99, 235, 0.1);
    border-radius: var(--radius-md);
    font-size: 1.5rem;
  }

  .stat-card.warning .stat-icon {
    background: rgba(245, 158, 11, 0.1);
  }

  .stat-card.info .stat-icon {
    background: rgba(16, 185, 129, 0.1);
  }

  .stat-value {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 1.2;
  }

  .stat-label {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .heatmap-section {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
    margin-bottom: 1.5rem;
  }

  .heatmap-card,
  .data-card {
    background: var(--card-bg);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
    border: 1px solid var(--border-color);
    overflow: hidden;
  }

  .card-header {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid var(--border-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .card-title {
    font-size: 1rem;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
  }

  .card-subtitle {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .heatmap-container {
    padding: 1rem;
    display: flex;
    justify-content: center;
  }

  .grid-row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }

  .table-container {
    overflow-x: auto;
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }

  .data-table th,
  .data-table td {
    padding: 0.75rem 1rem;
    text-align: left;
    border-bottom: 1px solid var(--border-color);
  }

  .data-table th {
    background: rgba(248, 250, 252, 0.5);
    font-weight: 600;
    color: var(--text-secondary);
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .data-table tbody tr:hover {
    background: rgba(37, 99, 235, 0.02);
  }

  .data-table tbody tr:last-child td {
    border-bottom: none;
  }

  .plate {
    font-weight: 600;
    color: var(--primary-color);
  }

  .status-badge {
    display: inline-block;
    padding: 0.25rem 0.75rem;
    border-radius: 9999px;
    font-size: 0.7rem;
    font-weight: 500;
  }

  .status-badge.active {
    background: rgba(16, 185, 129, 0.1);
    color: #059669;
  }

  .status-badge.idle {
    background: rgba(148, 163, 184, 0.1);
    color: #64748b;
  }

  .status-badge.maintenance {
    background: rgba(245, 158, 11, 0.1);
    color: #d97706;
  }

  .location {
    font-size: 0.75rem;
    color: var(--text-secondary);
    font-family: 'SF Mono', Monaco, monospace;
  }

  .tire-pos {
    font-weight: 600;
    color: var(--primary-color);
  }

  .warning-value {
    color: var(--danger-color);
    font-weight: 600;
  }

  .battery-bar {
    width: 60px;
    height: 8px;
    background: var(--border-color);
    border-radius: 4px;
    overflow: hidden;
    display: inline-block;
    margin-right: 0.5rem;
  }

  .battery-fill {
    height: 100%;
    border-radius: 4px;
    transition: width 0.3s ease;
  }

  .battery-fill.high {
    background: var(--success-color);
  }

  .battery-fill.medium {
    background: var(--warning-color);
  }

  .battery-fill.low {
    background: var(--danger-color);
  }

  .battery-text {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }
</style>
