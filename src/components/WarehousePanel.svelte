<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Heatmap } from '../heatmap';
  import { dataStore, vehicleList, sensorDataLatest } from '../stores';
  import type { HeatmapData, VehicleInfo, SensorData } from '../types';

  let pressureHeatmap: HeatmapData | null = null;
  let temperatureHeatmap: HeatmapData | null = null;
  let selectedView: 'overview' | 'idle' | 'parking' = 'overview';

  let vehicleData: VehicleInfo[] = [];
  let sensorData: SensorData[] = [];

  let unsubVehicle: (() => void) | null = null;
  let unsubSensor: (() => void) | null = null;

  let idleVehicles: VehicleInfo[] = [];
  let parkedVehicles: VehicleInfo[] = [];

  onMount(() => {
    updateHeatmaps();
    
    unsubVehicle = vehicleList.subscribe((v) => {
      vehicleData = v;
      idleVehicles = vehicleData.filter(veh => veh.status === 'idle');
      parkedVehicles = vehicleData.filter(veh => veh.status === 'maintenance');
    });
    unsubSensor = sensorDataLatest.subscribe((v) => {
      sensorData = v;
      updateHeatmaps();
    });
  });

  onDestroy(() => {
    unsubVehicle?.();
    unsubSensor?.();
  });

  function updateHeatmaps() {
    pressureHeatmap = dataStore.getHeatmapData('pressure');
    temperatureHeatmap = dataStore.getHeatmapData('temperature');
  }

  function formatTime(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }
</script>

<div class="warehouse-panel">
  <header class="panel-header">
    <div class="header-left">
      <div class="system-badge">🏭</div>
      <div>
        <h1 class="panel-title">仓储管理中心</h1>
        <p class="panel-subtitle">监控停放车辆轮胎状态与库存管理</p>
      </div>
    </div>
    <div class="header-right">
      <div class="view-tabs">
        <button
          class="tab-btn {selectedView === 'overview' ? 'active' : ''}"
          on:click={() => selectedView = 'overview'}
        >
          总览
        </button>
        <button
          class="tab-btn {selectedView === 'idle' ? 'active' : ''}"
          on:click={() => selectedView = 'idle'}
        >
          待命中 ({idleVehicles.length})
        </button>
        <button
          class="tab-btn {selectedView === 'parking' ? 'active' : ''}"
          on:click={() => selectedView = 'parking'}
        >
          维保中 ({parkedVehicles.length})
        </button>
      </div>
    </div>
  </header>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-icon blue">🚚</div>
      <div class="stat-info">
        <div class="stat-number">{vehicleData.length}</div>
        <div class="stat-label">总车辆数</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon green">🛞</div>
      <div class="stat-info">
        <div class="stat-number">{sensorData.length}</div>
        <div class="stat-label">监测轮胎</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon orange">⏸️</div>
      <div class="stat-info">
        <div class="stat-number">{idleVehicles.length}</div>
        <div class="stat-label">待命中</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon purple">🔧</div>
      <div class="stat-info">
        <div class="stat-number">{parkedVehicles.length}</div>
        <div class="stat-label">维保中</div>
      </div>
    </div>
  </div>

  {#if selectedView === 'overview'}
    <div class="heatmap-section">
      <div class="heatmap-card">
        <div class="card-header">
          <h3 class="card-title">停放车辆胎压分布</h3>
          <span class="unit-tag">kPa</span>
        </div>
        <div class="heatmap-wrapper">
          {#if pressureHeatmap}
            <Heatmap
              data={pressureHeatmap}
              width={700}
              height={350}
              palette="pressure"
              radius={65}
              opacity={0.85}
            />
          {/if}
        </div>
      </div>

      <div class="heatmap-card">
        <div class="card-header">
          <h3 class="card-title">停放车辆温度分布</h3>
          <span class="unit-tag">°C</span>
        </div>
        <div class="heatmap-wrapper">
          {#if temperatureHeatmap}
            <Heatmap
              data={temperatureHeatmap}
              width={700}
              height={350}
              palette="temperature"
              radius={65}
              opacity={0.85}
            />
          {/if}
        </div>
      </div>
    </div>

    <div class="content-grid">
      <div class="warehouse-card">
        <div class="card-header">
          <h3 class="card-title">车库状态</h3>
        </div>
        <div class="garage-list">
          {#each vehicleData.slice(0, 10) as vehicle}
            <div class="garage-item">
              <div class="vehicle-icon">
                {vehicle.status === 'active' ? '🚚' : vehicle.status === 'idle' ? '🅿️' : '🔧'}
              </div>
              <div class="vehicle-info">
                <div class="vehicle-plate">{vehicle.plateNumber}</div>
                <div class="vehicle-model">{vehicle.model}</div>
              </div>
              <div class="vehicle-status">
                <span class="status-badge {vehicle.status}">
                  {vehicle.status === 'active' ? '运行中' : vehicle.status === 'idle' ? '待命中' : '维保中'}
                </span>
              </div>
            </div>
          {/each}
        </div>
      </div>

      <div class="warehouse-card">
        <div class="card-header">
          <h3 class="card-title">轮胎库存预警</h3>
        </div>
        <div class="inventory-table">
          <table>
            <thead>
              <tr>
                <th>轮胎位置</th>
                <th>胎压</th>
                <th>温度</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {#each sensorData.slice(0, 10) as data}
                {@const pressureLow = data.pressure < 750}
                {@const tempHigh = data.temperature > 60}
                <tr class="{pressureLow || tempHigh ? 'warning-row' : ''}">
                  <td class="position">{data.tireId.split('-').pop()}</td>
                  <td class="{pressureLow ? 'warning' : ''}">
                    {data.pressure.toFixed(0)} kPa
                  </td>
                  <td class="{tempHigh ? 'warning' : ''}">
                    {data.temperature.toFixed(1)}°C
                  </td>
                  <td>
                    <span class="health-indicator {pressureLow || tempHigh ? 'warning' : 'healthy'}">
                      {pressureLow || tempHigh ? '⚠ 需检查' : '✓ 正常'}
                    </span>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>

  {:else if selectedView === 'idle'}
    <div class="idle-section">
      <div class="section-header">
        <h2 class="section-title">待命车辆列表</h2>
        <p class="section-subtitle">共 {idleVehicles.length} 台车辆待命中</p>
      </div>

      {#if idleVehicles.length === 0}
        <div class="empty-state">
          <span class="empty-icon">🅿️</span>
          <span class="empty-text">暂无待命车辆</span>
        </div>
      {:else}
        <div class="vehicle-grid">
          {#each idleVehicles as vehicle}
            {@const vehicleSensors = sensorData.filter(d => d.vehicleId === vehicle.vehicleId)}
            {@const avgPressure = vehicleSensors.reduce((sum, d) => sum + d.pressure, 0) / (vehicleSensors.length || 1)}
            {@const avgTemperature = vehicleSensors.reduce((sum, d) => sum + d.temperature, 0) / (vehicleSensors.length || 1)}
            <div class="idle-vehicle-card">
              <div class="vehicle-header">
                <div class="plate">{vehicle.plateNumber}</div>
                <span class="location-tag">车库 {Math.ceil(Math.random() * 10)}</span>
              </div>
              <div class="vehicle-stats">
                <div class="stat-row">
                  <span class="stat-label">平均胎压</span>
                  <span class="stat-value {avgPressure < 750 ? 'warning' : ''}">
                    {avgPressure.toFixed(0)} kPa
                  </span>
                </div>
                <div class="stat-row">
                  <span class="stat-label">平均温度</span>
                  <span class="stat-value {avgTemperature > 60 ? 'warning' : ''}">
                    {avgTemperature.toFixed(1)}°C
                  </span>
                </div>
                <div class="stat-row">
                  <span class="stat-label">监测轮胎</span>
                  <span class="stat-value">{vehicle.tireCount}</span>
                </div>
              </div>
              <div class="vehicle-actions">
                <button class="action-btn primary">调度出车</button>
                <button class="action-btn secondary">状态详情</button>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>

  {:else}
    <div class="maintenance-section">
      <div class="section-header">
        <h2 class="section-title">维保中车辆</h2>
        <p class="section-subtitle">共 {parkedVehicles.length} 台车辆在维保</p>
      </div>

      {#if parkedVehicles.length === 0}
        <div class="empty-state">
          <span class="empty-icon">🔧</span>
          <span class="empty-text">暂无维保中车辆</span>
        </div>
      {:else}
        <div class="maintenance-list">
          {#each parkedVehicles as vehicle}
            {@const vehicleSensors = sensorData.filter(d => d.vehicleId === vehicle.vehicleId)}
            <div class="maintenance-card">
              <div class="maintenance-header">
                <div class="vehicle-info">
                  <div class="plate">{vehicle.plateNumber}</div>
                  <div class="model">{vehicle.model}</div>
                </div>
                <div class="maintenance-status">
                  <span class="progress-badge">维保中</span>
                </div>
              </div>
              <div class="maintenance-details">
                <div class="detail-row">
                  <span class="detail-label">维保类型</span>
                  <span class="detail-value">轮胎定期检查</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">开始时间</span>
                  <span class="detail-value">{formatTime(Date.now() - 3600000)}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">预计完成</span>
                  <span class="detail-value">{formatTime(Date.now() + 7200000)}</span>
                </div>
              </div>
              <div class="tire-check-list">
                <div class="check-title">轮胎检查进度</div>
                {#each vehicleSensors.slice(0, 4) as sensor}
                  <div class="check-item">
                    <span class="tire-pos">{sensor.tireId.split('-').pop()}</span>
                    <span class="check-status checked">✓ 已检查</span>
                  </div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .warehouse-panel {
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
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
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

  .view-tabs {
    display: flex;
    gap: 0.25rem;
    background: var(--bg-color);
    padding: 0.25rem;
    border-radius: var(--radius-md);
  }

  .tab-btn {
    padding: 0.5rem 1rem;
    border: none;
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    border-radius: var(--radius-sm);
    transition: all 0.2s ease;
  }

  .tab-btn:hover {
    background: rgba(255, 255, 255, 0.5);
  }

  .tab-btn.active {
    background: var(--card-bg);
    color: var(--primary-color);
    box-shadow: var(--shadow-sm);
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  .stat-card {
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

  .heatmap-section {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
    margin-bottom: 1.5rem;
  }

  .heatmap-card,
  .warehouse-card {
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

  .heatmap-wrapper {
    padding: 1rem;
    display: flex;
    justify-content: center;
  }

  .content-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }

  .garage-list {
    padding: 0.5rem;
  }

  .garage-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem;
    border-bottom: 1px solid var(--border-color);
    transition: background 0.2s ease;
  }

  .garage-item:hover {
    background: rgba(16, 185, 129, 0.02);
  }

  .garage-item:last-child {
    border-bottom: none;
  }

  .vehicle-icon {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(16, 185, 129, 0.1);
    border-radius: var(--radius-md);
    font-size: 1.125rem;
  }

  .vehicle-info {
    flex: 1;
  }

  .vehicle-plate {
    font-weight: 600;
    color: var(--text-primary);
    font-size: 0.875rem;
  }

  .vehicle-model {
    font-size: 0.75rem;
    color: var(--text-secondary);
  }

  .status-badge {
    display: inline-block;
    padding: 0.25rem 0.625rem;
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

  .inventory-table {
    padding: 0.5rem;
  }

  .inventory-table table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
  }

  .inventory-table th {
    text-align: left;
    padding: 0.625rem 0.75rem;
    background: var(--bg-color);
    font-weight: 600;
    color: var(--text-secondary);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .inventory-table td {
    padding: 0.75rem;
    border-bottom: 1px solid var(--border-color);
  }

  .inventory-table tr:last-child td {
    border-bottom: none;
  }

  .inventory-table tr:hover {
    background: rgba(16, 185, 129, 0.02);
  }

  .warning-row {
    background: rgba(245, 158, 11, 0.04);
  }

  .position {
    font-weight: 500;
    font-family: 'SF Mono', monospace;
  }

  .warning {
    color: var(--warning-color);
    font-weight: 600;
  }

  .health-indicator {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.7rem;
    font-weight: 500;
  }

  .health-indicator.healthy {
    background: rgba(16, 185, 129, 0.1);
    color: #059669;
  }

  .health-indicator.warning {
    background: rgba(245, 158, 11, 0.1);
    color: #d97706;
  }

  .idle-section,
  .maintenance-section {
    padding: 0;
  }

  .section-header {
    margin-bottom: 1.5rem;
  }

  .section-title {
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0 0 0.25rem 0;
  }

  .section-subtitle {
    font-size: 0.875rem;
    color: var(--text-secondary);
    margin: 0;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 4rem 1rem;
    gap: 0.75rem;
  }

  .empty-icon {
    font-size: 3rem;
  }

  .empty-text {
    color: var(--text-secondary);
    font-size: 0.875rem;
  }

  .vehicle-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
  }

  .idle-vehicle-card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1rem;
    box-shadow: var(--shadow-sm);
  }

  .vehicle-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--border-color);
  }

  .plate {
    font-weight: 700;
    color: var(--primary-color);
    font-size: 1rem;
  }

  .location-tag {
    font-size: 0.7rem;
    background: rgba(16, 185, 129, 0.1);
    color: #059669;
    padding: 0.25rem 0.5rem;
    border-radius: 9999px;
    font-weight: 500;
  }

  .vehicle-stats {
    margin-bottom: 1rem;
  }

  .stat-row {
    display: flex;
    justify-content: space-between;
    padding: 0.375rem 0;
    font-size: 0.85rem;
  }

  .stat-row .stat-label {
    color: var(--text-secondary);
  }

  .stat-row .stat-value {
    font-weight: 600;
    color: var(--text-primary);
  }

  .stat-row .stat-value.warning {
    color: var(--warning-color);
  }

  .vehicle-actions {
    display: flex;
    gap: 0.5rem;
  }

  .action-btn {
    flex: 1;
    padding: 0.5rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .action-btn.primary {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: white;
  }

  .action-btn.primary:hover {
    background: var(--primary-dark);
  }

  .action-btn.secondary {
    background: var(--card-bg);
    color: var(--text-primary);
  }

  .action-btn.secondary:hover {
    background: var(--bg-color);
  }

  .maintenance-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }

  .maintenance-card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1rem;
    box-shadow: var(--shadow-sm);
  }

  .maintenance-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--border-color);
  }

  .maintenance-header .model {
    font-size: 0.75rem;
    color: var(--text-secondary);
    margin-top: 0.125rem;
  }

  .progress-badge {
    font-size: 0.7rem;
    background: rgba(245, 158, 11, 0.1);
    color: #d97706;
    padding: 0.25rem 0.625rem;
    border-radius: 9999px;
    font-weight: 600;
  }

  .maintenance-details {
    margin-bottom: 0.75rem;
  }

  .detail-row {
    display: flex;
    justify-content: space-between;
    padding: 0.375rem 0;
    font-size: 0.8rem;
  }

  .detail-label {
    color: var(--text-secondary);
  }

  .detail-value {
    font-weight: 500;
    color: var(--text-primary);
  }

  .tire-check-list {
    padding-top: 0.75rem;
    border-top: 1px solid var(--border-color);
  }

  .check-title {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-secondary);
    margin-bottom: 0.5rem;
  }

  .check-item {
    display: flex;
    justify-content: space-between;
    padding: 0.25rem 0;
    font-size: 0.75rem;
  }

  .tire-pos {
    font-family: 'SF Mono', monospace;
    color: var(--text-primary);
  }

  .check-status {
    color: #059669;
  }
</style>
