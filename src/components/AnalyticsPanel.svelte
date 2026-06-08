<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { PressureTrendChart, TemperatureTrendChart, AlertDistributionChart, TireLifecycleChart } from '../charts';
  import ReportExport from './ReportExport.svelte';
  import { dataStore, fleetList, vehicleList, sensorDataLatest, activeAlerts } from '../stores';
  import type { FleetInfo, VehicleInfo, SensorData, Alert, TireMetadata } from '../types';

  let fleetData: FleetInfo[] = [];
  let vehicleData: VehicleInfo[] = [];
  let allSensorData: SensorData[] = [];
  let alertData: Alert[] = [];
  let tireMetadataList: TireMetadata[] = [];

  let selectedFleet: string = 'all';
  let selectedVehicle: string = 'all';
  let timeRange: '1h' | '6h' | '24h' = '6h';

  let chartsContainer: HTMLElement;

  let unsubFleet: (() => void) | null = null;
  let unsubVehicle: (() => void) | null = null;
  let unsubSensor: (() => void) | null = null;
  let unsubAlerts: (() => void) | null = null;
  let unsubStore: (() => void) | null = null;

  onMount(() => {
    unsubFleet = fleetList.subscribe(v => { fleetData = v; });
    unsubVehicle = vehicleList.subscribe(v => { vehicleData = v; });
    unsubSensor = sensorDataLatest.subscribe(v => { allSensorData = v; });
    unsubAlerts = activeAlerts.subscribe(v => { alertData = v; });
    unsubStore = dataStore.subscribe(state => {
      tireMetadataList = Array.from(state.tireMetadata.values());
      allSensorData = Array.from(state.sensorData.values());
    });
  });

  onDestroy(() => {
    unsubFleet?.();
    unsubVehicle?.();
    unsubSensor?.();
    unsubAlerts?.();
    unsubStore?.();
  });

  $: filteredVehicles = selectedFleet === 'all'
    ? vehicleData
    : vehicleData.filter(v => v.fleetId === selectedFleet);

  $: filteredSensorData = allSensorData.filter(d => {
    if (selectedFleet !== 'all' && d.fleetId !== selectedFleet) return false;
    if (selectedVehicle !== 'all' && d.vehicleId !== selectedVehicle) return false;
    return true;
  });

  $: filteredAlerts = alertData.filter(a => {
    if (selectedFleet !== 'all' && a.fleetId !== selectedFleet) return false;
    if (selectedVehicle !== 'all' && a.vehicleId !== selectedVehicle) return false;
    return true;
  });

  $: filteredTireMetadata = tireMetadataList.filter(t => {
    if (selectedVehicle !== 'all' && t.vehicleId !== selectedVehicle) return false;
    if (selectedFleet !== 'all') {
      const vehicle = vehicleData.find(v => v.vehicleId === t.vehicleId);
      if (!vehicle || vehicle.fleetId !== selectedFleet) return false;
    }
    return true;
  });

  $: selectedTireIds = [] as string[];

  function handleFleetChange(e: Event) {
    selectedFleet = (e.target as HTMLSelectElement).value;
    selectedVehicle = 'all';
  }

  function handleVehicleChange(e: Event) {
    selectedVehicle = (e.target as HTMLSelectElement).value;
  }

  function handleTimeRangeChange(range: '1h' | '6h' | '24h') {
    timeRange = range;
  }
</script>

<div class="analytics-panel">
  <header class="panel-header">
    <div class="header-left">
      <div class="system-badge">📈</div>
      <div>
        <h1 class="panel-title">数据分析中心</h1>
        <p class="panel-subtitle">胎压温度趋势、预警分析与轮胎生命周期管理</p>
      </div>
    </div>
    <div class="header-right">
      <ReportExport
        containerEl={chartsContainer}
        sensorData={filteredSensorData}
        alerts={filteredAlerts}
        tireMetadata={filteredTireMetadata}
      />
    </div>
  </header>

  <div class="filter-bar">
    <div class="filter-group">
      <div class="filter-item">
        <label class="filter-label">车队</label>
        <select class="filter-select" on:change={handleFleetChange} value={selectedFleet}>
          <option value="all">全部车队</option>
          {#each fleetData as fleet}
            <option value={fleet.fleetId}>{fleet.name}</option>
          {/each}
        </select>
      </div>
      <div class="filter-item">
        <label class="filter-label">车辆</label>
        <select class="filter-select" on:change={handleVehicleChange} value={selectedVehicle}>
          <option value="all">全部车辆</option>
          {#each filteredVehicles as vehicle}
            <option value={vehicle.vehicleId}>{vehicle.plateNumber} ({vehicle.model})</option>
          {/each}
        </select>
      </div>
    </div>
    <div class="time-range-group">
      <span class="filter-label">时间范围</span>
      <div class="time-btns">
        <button
          class="time-btn {timeRange === '1h' ? 'active' : ''}"
          on:click={() => handleTimeRangeChange('1h')}>1小时</button>
        <button
          class="time-btn {timeRange === '6h' ? 'active' : ''}"
          on:click={() => handleTimeRangeChange('6h')}>6小时</button>
        <button
          class="time-btn {timeRange === '24h' ? 'active' : ''}"
          on:click={() => handleTimeRangeChange('24h')}>24小时</button>
      </div>
    </div>
  </div>

  <div class="charts-area" bind:this={chartsContainer}>
    <div class="chart-row">
      <div class="chart-card">
        <div class="card-header">
          <h3 class="card-title">胎压趋势</h3>
          <span class="unit-tag">kPa</span>
        </div>
        <div class="chart-body">
          <PressureTrendChart
            sensorData={filteredSensorData}
            {selectedTireIds}
            {timeRange}
          />
        </div>
      </div>

      <div class="chart-card">
        <div class="card-header">
          <h3 class="card-title">温度趋势</h3>
          <span class="unit-tag">°C</span>
        </div>
        <div class="chart-body">
          <TemperatureTrendChart
            sensorData={filteredSensorData}
            {selectedTireIds}
            {timeRange}
          />
        </div>
      </div>
    </div>

    <div class="chart-row">
      <div class="chart-card">
        <div class="card-header">
          <h3 class="card-title">预警分布</h3>
          <span class="count-tag">{filteredAlerts.length} 条预警</span>
        </div>
        <div class="chart-body">
          <AlertDistributionChart alerts={filteredAlerts} />
        </div>
      </div>

      <div class="chart-card">
        <div class="card-header">
          <h3 class="card-title">轮胎生命周期</h3>
          <span class="count-tag">{filteredTireMetadata.length} 个轮胎</span>
        </div>
        <div class="chart-body">
          <TireLifecycleChart tireMetadata={filteredTireMetadata} />
        </div>
      </div>
    </div>

    <div class="summary-row">
      <div class="summary-card">
        <div class="summary-icon blue">🛞</div>
        <div class="summary-info">
          <div class="summary-value">{filteredSensorData.length}</div>
          <div class="summary-label">监测轮胎数</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-icon green">✅</div>
        <div class="summary-info">
          <div class="summary-value">
            {filteredSensorData.filter(d => d.pressure >= 720 && d.pressure <= 880 && d.temperature <= 75).length}
          </div>
          <div class="summary-label">状态正常</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-icon orange">⚠️</div>
        <div class="summary-info">
          <div class="summary-value">{filteredAlerts.length}</div>
          <div class="summary-label">活跃预警</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-icon red">🔴</div>
        <div class="summary-info">
          <div class="summary-value">
            {filteredTireMetadata.filter(t => (t.currentKm / t.expectedLifespanKm) > 0.8).length}
          </div>
          <div class="summary-label">接近更换</div>
        </div>
      </div>
      <div class="summary-card">
        <div class="summary-icon purple">📊</div>
        <div class="summary-info">
          <div class="summary-value">
            {filteredSensorData.length > 0
              ? (filteredSensorData.reduce((s, d) => s + d.pressure, 0) / filteredSensorData.length).toFixed(0)
              : '—'}
          </div>
          <div class="summary-label">平均胎压 kPa</div>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .analytics-panel {
    min-height: 100%;
  }

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--border-color);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .system-badge {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);
    border-radius: var(--radius-lg);
    font-size: 1.5rem;
  }

  .panel-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0 0 0.25rem 0;
  }

  .panel-subtitle {
    font-size: 0.875rem;
    color: var(--text-secondary);
    margin: 0;
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .filter-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 1.5rem;
    background: var(--card-bg);
    padding: 1rem 1.25rem;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-color);
    box-shadow: var(--shadow-sm);
  }

  .filter-group {
    display: flex;
    gap: 1rem;
  }

  .filter-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .filter-label {
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .filter-select {
    padding: 0.5rem 2rem 0.5rem 0.75rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: white;
    color: var(--text-primary);
    font-size: 0.875rem;
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 0.5rem center;
    background-size: 16px;
    min-width: 160px;
  }

  .filter-select:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }

  .time-range-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    align-items: flex-end;
  }

  .time-btns {
    display: flex;
    gap: 0.25rem;
    background: var(--bg-color);
    padding: 0.25rem;
    border-radius: var(--radius-md);
  }

  .time-btn {
    padding: 0.375rem 0.875rem;
    border: none;
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    border-radius: var(--radius-sm);
    transition: all 0.2s ease;
  }

  .time-btn:hover {
    background: rgba(255, 255, 255, 0.5);
  }

  .time-btn.active {
    background: white;
    color: var(--primary-color);
    box-shadow: var(--shadow-sm);
    font-weight: 600;
  }

  .charts-area {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .chart-row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }

  .chart-card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.875rem 1rem;
    border-bottom: 1px solid var(--border-color);
  }

  .card-title {
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
  }

  .unit-tag {
    font-size: 0.7rem;
    color: var(--text-secondary);
    background: var(--bg-color);
    padding: 0.25rem 0.5rem;
    border-radius: var(--radius-sm);
  }

  .count-tag {
    font-size: 0.7rem;
    color: var(--primary-color);
    background: rgba(37, 99, 235, 0.1);
    padding: 0.25rem 0.5rem;
    border-radius: var(--radius-sm);
  }

  .chart-body {
    padding: 0.75rem;
  }

  .summary-row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 1rem;
  }

  .summary-card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    box-shadow: var(--shadow-sm);
  }

  .summary-icon {
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-md);
    font-size: 1.25rem;
  }

  .summary-icon.blue { background: rgba(59, 130, 246, 0.1); }
  .summary-icon.green { background: rgba(16, 185, 129, 0.1); }
  .summary-icon.orange { background: rgba(245, 158, 11, 0.1); }
  .summary-icon.red { background: rgba(239, 68, 68, 0.1); }
  .summary-icon.purple { background: rgba(139, 92, 246, 0.1); }

  .summary-value {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 1.2;
  }

  .summary-label {
    font-size: 0.7rem;
    color: var(--text-secondary);
  }
</style>
