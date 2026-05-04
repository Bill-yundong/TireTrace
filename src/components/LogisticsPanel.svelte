<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Heatmap } from '../heatmap';
  import { dataStore, fleetList, vehicleList, sensorDataLatest, activeAlerts } from '../stores';
  import type { HeatmapData, FleetInfo, VehicleInfo, SensorData, Alert } from '../types';

  let pressureHeatmap: HeatmapData | null = null;
  let temperatureHeatmap: HeatmapData | null = null;
  let selectedFleet: string | null = null;
  let lastUpdate = Date.now();
  let showAlertPanel = false;

  let fleetData: FleetInfo[] = [];
  let vehicleData: VehicleInfo[] = [];
  let sensorData: SensorData[] = [];
  let alertData: Alert[] = [];

  let unsubFleet: (() => void) | null = null;
  let unsubVehicle: (() => void) | null = null;
  let unsubSensor: (() => void) | null = null;
  let unsubAlerts: (() => void) | null = null;

  onMount(() => {
    updateHeatmaps();
    
    unsubFleet = fleetList.subscribe((v) => {
      fleetData = v;
    });
    unsubVehicle = vehicleList.subscribe((v) => {
      vehicleData = v;
    });
    unsubSensor = sensorDataLatest.subscribe((v) => {
      sensorData = v;
      updateHeatmaps();
      lastUpdate = Date.now();
    });
    unsubAlerts = activeAlerts.subscribe((v) => {
      alertData = v;
    });
  });

  onDestroy(() => {
    unsubFleet?.();
    unsubVehicle?.();
    unsubSensor?.();
    unsubAlerts?.();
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

  function toggleAlertPanel() {
    showAlertPanel = !showAlertPanel;
  }

  function getAlertIcon(level: string): string {
    switch (level) {
      case 'emergency': return '🚨';
      case 'critical': return '⚠️';
      case 'warning': return '⚡';
      default: return 'ℹ️';
    }
  }

  function getAlertBadgeClass(level: string): string {
    return `alert-badge ${level}`;
  }

  function formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }
</script>

<div class="logistics-panel">
  <header class="panel-header">
    <div class="header-left">
      <div class="system-badge">🚚</div>
      <div>
        <h1 class="panel-title">物流调度中心</h1>
        <p class="panel-subtitle">实时监控在途车辆胎压与温度状态</p>
      </div>
    </div>
    <div class="header-right">
      <div class="update-indicator">
        <span class="dot pulse"></span>
        <span class="update-text">实时更新中</span>
      </div>
      <button class="alert-toggle {showAlertPanel ? 'active' : ''}" on:click={toggleAlertPanel}>
        <span class="alert-icon">🔔</span>
        {#if alertData.length > 0}
          <span class="alert-count">{alertData.length}</span>
        {/if}
      </button>
    </div>
  </header>

  <div class="quick-stats">
    <div class="stat-box">
      <div class="stat-icon blue">🚛</div>
      <div class="stat-info">
        <div class="stat-number">{vehicleData.filter(v => v.status === 'active').length}</div>
        <div class="stat-label">在途车辆</div>
      </div>
    </div>
    <div class="stat-box">
      <div class="stat-icon green">🛞</div>
      <div class="stat-info">
        <div class="stat-number">{sensorData.length}</div>
        <div class="stat-label">监测轮胎</div>
      </div>
    </div>
    <div class="stat-box">
      <div class="stat-icon orange">⚠️</div>
      <div class="stat-info">
        <div class="stat-number">{alertData.length}</div>
        <div class="stat-label">活跃预警</div>
      </div>
    </div>
    <div class="stat-box">
      <div class="stat-icon purple">📍</div>
      <div class="stat-info">
        <div class="stat-number">{fleetData.length}</div>
        <div class="stat-label">覆盖区域</div>
      </div>
    </div>
  </div>

  <div class="filter-bar">
    <div class="filter-item">
      <label class="filter-label">车队筛选</label>
      <select class="filter-select" on:change={handleFleetChange}>
        <option value="all">全部车队</option>
        {#each fleetData as fleet}
          <option value={fleet.fleetId} selected={selectedFleet === fleet.fleetId}>
            {fleet.name}
          </option>
        {/each}
      </select>
    </div>
    <div class="last-update">
      <span>最后同步: {formatTime(lastUpdate)}</span>
    </div>
  </div>

  <div class="heatmap-grid">
    <div class="heatmap-card">
      <div class="card-header">
        <h3 class="card-title">胎压分布热力图</h3>
        <span class="unit-tag">kPa</span>
      </div>
      <div class="heatmap-wrapper">
        {#if pressureHeatmap}
          <Heatmap
            data={pressureHeatmap}
            width={600}
            height={320}
            palette="pressure"
            radius={65}
            opacity={0.85}
          />
        {/if}
      </div>
    </div>

    <div class="heatmap-card">
      <div class="card-header">
        <h3 class="card-title">温度分布热力图</h3>
        <span class="unit-tag">°C</span>
      </div>
      <div class="heatmap-wrapper">
        {#if temperatureHeatmap}
          <Heatmap
            data={temperatureHeatmap}
            width={600}
            height={320}
            palette="temperature"
            radius={65}
            opacity={0.85}
          />
        {/if}
      </div>
    </div>
  </div>

  <div class="content-grid">
    <div class="vehicle-list-card">
      <div class="card-header">
        <h3 class="card-title">在途车辆列表</h3>
        <span class="count-badge">{vehicleData.filter(v => v.status === 'active').length} 台</span>
      </div>
      <div class="vehicle-list">
        {#each vehicleData.filter(v => v.status === 'active') as vehicle}
          <div class="vehicle-item">
            <div class="vehicle-icon">🚛</div>
            <div class="vehicle-info">
              <div class="vehicle-plate">{vehicle.plateNumber}</div>
              <div class="vehicle-model">{vehicle.model}</div>
            </div>
            <div class="vehicle-stats">
              <div class="stat-item">
                <span class="stat-label">轮胎</span>
                <span class="stat-value">{vehicle.tireCount}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">异常</span>
                <span class="stat-value warning">
                  {sensorData.filter(d => 
                    d.vehicleId === vehicle.vehicleId && 
                    (d.pressure < 720 || d.temperature > 75)
                  ).length}
                </span>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <div class="sensor-monitor-card">
      <div class="card-header">
        <h3 class="card-title">实时传感器监测</h3>
      </div>
      <div class="sensor-table">
        <table>
          <thead>
            <tr>
              <th>车辆</th>
              <th>位置</th>
              <th>胎压</th>
              <th>温度</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {#each sensorData.slice(0, 12) as data}
              {@const pressureOk = data.pressure >= 720 && data.pressure <= 880}
              {@const tempOk = data.temperature <= 75}
              <tr class="{(!pressureOk || !tempOk) ? 'warning-row' : ''}">
                <td class="plate-cell">{data.tireId.split('-')[1]}</td>
                <td class="position-cell">{data.tireId.split('-').pop()}</td>
                <td class="value-cell">
                  <span class="{pressureOk ? '' : 'warning'}">{data.pressure.toFixed(0)}</span>
                  <span class="unit">kPa</span>
                </td>
                <td class="value-cell">
                  <span class="{tempOk ? '' : 'warning'}">{data.temperature.toFixed(1)}</span>
                  <span class="unit">°C</span>
                </td>
                <td>
                  <span class="status-indicator {pressureOk && tempOk ? 'ok' : 'alert'}">
                    {pressureOk && tempOk ? '✓ 正常' : '⚠ 异常'}
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>

  {#if showAlertPanel}
    <div class="alert-panel-overlay" on:click={toggleAlertPanel}></div>
    <div class="alert-panel">
      <div class="panel-header">
        <h3 class="panel-title">预警列表</h3>
        <button class="close-btn" on:click={toggleAlertPanel}>✕</button>
      </div>
      <div class="alert-list">
        {#if alertData.length === 0}
          <div class="empty-state">
            <span class="empty-icon">✅</span>
            <span class="empty-text">暂无预警</span>
          </div>
        {:else}
          {#each alertData as alert}
            <div class="alert-item {alert.level}">
              <div class="alert-icon">{getAlertIcon(alert.level)}</div>
              <div class="alert-content">
                <div class="alert-header">
                  <span class="alert-title">{alert.message}</span>
                  <span class={getAlertBadgeClass(alert.level)}>
                    {alert.level === 'emergency' ? '紧急' : alert.level === 'critical' ? '严重' : '警告'}
                  </span>
                </div>
                <div class="alert-meta">
                  <span>车辆: {alert.vehicleId}</span>
                  <span>轮胎: {alert.tireId}</span>
                  <span>{formatDateTime(alert.timestamp)}</span>
                </div>
              </div>
            </div>
          {/each}
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .logistics-panel {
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
    background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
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

  .update-indicator {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    color: var(--success-color);
  }

  .dot {
    width: 8px;
    height: 8px;
    background: var(--success-color);
    border-radius: 50%;
  }

  .dot.pulse {
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.7; transform: scale(0.9); }
  }

  .alert-toggle {
    position: relative;
    width: 40px;
    height: 40px;
    border: 1px solid var(--border-color);
    background: var(--card-bg);
    border-radius: var(--radius-md);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
  }

  .alert-toggle:hover {
    border-color: var(--primary-color);
    background: rgba(37, 99, 235, 0.05);
  }

  .alert-toggle.active {
    border-color: var(--primary-color);
    background: rgba(37, 99, 235, 0.1);
  }

  .alert-icon {
    font-size: 1.25rem;
  }

  .alert-count {
    position: absolute;
    top: -4px;
    right: -4px;
    background: var(--danger-color);
    color: white;
    font-size: 0.65rem;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 9999px;
    min-width: 18px;
    text-align: center;
  }

  .quick-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  .stat-box {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    box-shadow: var(--shadow-sm);
  }

  .stat-icon {
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-md);
    font-size: 1.25rem;
  }

  .stat-icon.blue {
    background: rgba(59, 130, 246, 0.1);
  }

  .stat-icon.green {
    background: rgba(16, 185, 129, 0.1);
  }

  .stat-icon.orange {
    background: rgba(245, 158, 11, 0.1);
  }

  .stat-icon.purple {
    background: rgba(139, 92, 246, 0.1);
  }

  .stat-number {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 1.2;
  }

  .stat-label {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .filter-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
  }

  .filter-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .filter-label {
    font-size: 0.75rem;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .filter-select {
    padding: 0.5rem 2.5rem 0.5rem 0.75rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: var(--card-bg);
    color: var(--text-primary);
    font-size: 0.875rem;
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 0.5rem center;
    background-size: 16px;
  }

  .last-update {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .heatmap-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
    margin-bottom: 1.5rem;
  }

  .heatmap-card {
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

  .count-badge {
    font-size: 0.75rem;
    color: var(--primary-color);
    background: rgba(37, 99, 235, 0.1);
    padding: 0.25rem 0.625rem;
    border-radius: 9999px;
  }

  .heatmap-wrapper {
    padding: 1rem;
    display: flex;
    justify-content: center;
  }

  .content-grid {
    display: grid;
    grid-template-columns: 320px 1fr;
    gap: 1.5rem;
  }

  .vehicle-list-card,
  .sensor-monitor-card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }

  .vehicle-list {
    max-height: 400px;
    overflow-y: auto;
  }

  .vehicle-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
    border-bottom: 1px solid var(--border-color);
    transition: background 0.2s ease;
  }

  .vehicle-item:hover {
    background: rgba(37, 99, 235, 0.02);
  }

  .vehicle-item:last-child {
    border-bottom: none;
  }

  .vehicle-icon {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(59, 130, 246, 0.1);
    border-radius: var(--radius-md);
    font-size: 1.125rem;
  }

  .vehicle-info {
    flex: 1;
  }

  .vehicle-plate {
    font-weight: 600;
    color: var(--primary-color);
    font-size: 0.875rem;
  }

  .vehicle-model {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .vehicle-stats {
    display: flex;
    gap: 1rem;
  }

  .vehicle-stats .stat-item {
    text-align: center;
  }

  .vehicle-stats .stat-label {
    font-size: 0.65rem;
    color: var(--text-secondary);
    display: block;
  }

  .vehicle-stats .stat-value {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .vehicle-stats .stat-value.warning {
    color: var(--warning-color);
  }

  .sensor-table {
    padding: 0.5rem;
  }

  .sensor-table table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
  }

  .sensor-table th {
    text-align: left;
    padding: 0.625rem 0.75rem;
    background: var(--bg-color);
    font-weight: 600;
    color: var(--text-secondary);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .sensor-table td {
    padding: 0.75rem;
    border-bottom: 1px solid var(--border-color);
  }

  .sensor-table tr:last-child td {
    border-bottom: none;
  }

  .sensor-table tr:hover {
    background: rgba(37, 99, 235, 0.02);
  }

  .warning-row {
    background: rgba(239, 68, 68, 0.04);
  }

  .plate-cell {
    font-weight: 600;
    color: var(--primary-color);
  }

  .position-cell {
    font-weight: 500;
    font-family: 'SF Mono', monospace;
  }

  .value-cell {
    font-family: 'SF Mono', monospace;
  }

  .value-cell .warning {
    color: var(--danger-color);
    font-weight: 600;
  }

  .value-cell .unit {
    color: var(--text-secondary);
    font-size: 0.7rem;
    margin-left: 0.25rem;
  }

  .status-indicator {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.7rem;
    font-weight: 500;
  }

  .status-indicator.ok {
    background: rgba(16, 185, 129, 0.1);
    color: #059669;
  }

  .status-indicator.alert {
    background: rgba(239, 68, 68, 0.1);
    color: #dc2626;
  }

  .alert-panel-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.3);
    z-index: 40;
  }

  .alert-panel {
    position: fixed;
    top: 0;
    right: 0;
    width: 400px;
    height: 100vh;
    background: var(--card-bg);
    box-shadow: var(--shadow-lg);
    z-index: 50;
    display: flex;
    flex-direction: column;
  }

  .alert-panel .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid var(--border-color);
  }

  .alert-panel .panel-title {
    font-size: 1rem;
    font-weight: 600;
    margin: 0;
  }

  .close-btn {
    width: 32px;
    height: 32px;
    border: none;
    background: transparent;
    cursor: pointer;
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    color: var(--text-secondary);
    transition: all 0.2s ease;
  }

  .close-btn:hover {
    background: var(--bg-color);
    color: var(--text-primary);
  }

  .alert-list {
    flex: 1;
    overflow-y: auto;
    padding: 0.5rem;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 3rem 1rem;
    gap: 0.75rem;
  }

  .empty-icon {
    font-size: 3rem;
  }

  .empty-text {
    color: var(--text-secondary);
    font-size: 0.875rem;
  }

  .alert-item {
    display: flex;
    gap: 0.75rem;
    padding: 0.875rem;
    border-radius: var(--radius-md);
    margin-bottom: 0.5rem;
    border: 1px solid var(--border-color);
  }

  .alert-item.emergency {
    background: rgba(239, 68, 68, 0.08);
    border-color: rgba(239, 68, 68, 0.3);
  }

  .alert-item.critical {
    background: rgba(249, 115, 22, 0.08);
    border-color: rgba(249, 115, 22, 0.3);
  }

  .alert-item.warning {
    background: rgba(234, 179, 8, 0.08);
    border-color: rgba(234, 179, 8, 0.3);
  }

  .alert-icon {
    font-size: 1.5rem;
  }

  .alert-content {
    flex: 1;
    min-width: 0;
  }

  .alert-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.5rem;
    margin-bottom: 0.375rem;
  }

  .alert-title {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--text-primary);
  }

  .alert-badge {
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.65rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .alert-badge.emergency {
    background: rgba(239, 68, 68, 0.15);
    color: #dc2626;
  }

  .alert-badge.critical {
    background: rgba(249, 115, 22, 0.15);
    color: #ea580c;
  }

  .alert-badge.warning {
    background: rgba(234, 179, 8, 0.15);
    color: #ca8a04;
  }

  .alert-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    font-size: 0.65rem;
    color: var(--text-secondary);
  }
</style>
