<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Heatmap } from '../heatmap';
  import { dataStore, sensorDataLatest } from '../stores';
  import type { HeatmapData, SensorData } from '../types';

  let pressureHeatmap: HeatmapData | null = null;
  let temperatureHeatmap: HeatmapData | null = null;
  let selectedView: 'overview' | 'planning' | 'history' = 'overview';

  let sensorData: SensorData[] = [];

  let unsubSensor: (() => void) | null = null;

  onMount(() => {
    updateHeatmaps();
    
    unsubSensor = sensorDataLatest.subscribe((v) => {
      sensorData = v;
      updateHeatmaps();
    });
  });

  onDestroy(() => {
    unsubSensor?.();
  });

  function updateHeatmaps() {
    pressureHeatmap = dataStore.getHeatmapData('pressure');
    temperatureHeatmap = dataStore.getHeatmapData('temperature');
  }

  function getHealthScore(pressure: number, temperature: number): number {
    const pressureScore = pressure >= 720 && pressure <= 880 ? 100 : 
                         pressure >= 700 && pressure <= 900 ? 70 : 
                         pressure >= 680 && pressure <= 920 ? 40 : 10;
    const tempScore = temperature <= 70 ? 100 : 
                     temperature <= 80 ? 70 : 
                     temperature <= 90 ? 40 : 10;
    return Math.round((pressureScore + tempScore) / 2);
  }

  function getHealthStatus(score: number): { label: string; class: string } {
    if (score >= 90) return { label: '优秀', class: 'excellent' };
    if (score >= 70) return { label: '良好', class: 'good' };
    if (score >= 40) return { label: '需关注', class: 'warning' };
    return { label: '需维修', class: 'critical' };
  }

  const maintenanceTasks = [
    {
      id: 'task-001',
      vehicle: '沪A12345',
      type: '轮胎定期检查',
      scheduledDate: new Date(Date.now() + 86400000).toLocaleDateString('zh-CN'),
      status: 'pending',
      priority: 'high'
    },
    {
      id: 'task-002',
      vehicle: '沪A67890',
      type: '胎压传感器更换',
      scheduledDate: new Date(Date.now() + 172800000).toLocaleDateString('zh-CN'),
      status: 'pending',
      priority: 'medium'
    },
    {
      id: 'task-003',
      vehicle: '沪A24680',
      type: '轮胎换位',
      scheduledDate: new Date(Date.now() + 259200000).toLocaleDateString('zh-CN'),
      status: 'in_progress',
      priority: 'low'
    }
  ];

  const maintenanceHistory = [
    {
      id: 'hist-001',
      vehicle: '沪A11111',
      type: '轮胎更换',
      completedDate: new Date(Date.now() - 86400000).toLocaleDateString('zh-CN'),
      technician: '张师傅',
      result: '完成'
    },
    {
      id: 'hist-002',
      vehicle: '沪A22222',
      type: '胎压校准',
      completedDate: new Date(Date.now() - 172800000).toLocaleDateString('zh-CN'),
      technician: '李师傅',
      result: '完成'
    },
    {
      id: 'hist-003',
      vehicle: '沪A33333',
      type: '传感器更换',
      completedDate: new Date(Date.now() - 259200000).toLocaleDateString('zh-CN'),
      technician: '王师傅',
      result: '完成'
    }
  ];
</script>

<div class="maintenance-panel">
  <header class="panel-header">
    <div class="header-left">
      <div class="system-badge">🔧</div>
      <div>
        <h1 class="panel-title">维保服务中心</h1>
        <p class="panel-subtitle">轮胎全生命周期维保管理与预测性维护</p>
      </div>
    </div>
    <div class="header-right">
      <div class="view-tabs">
        <button
          class="tab-btn {selectedView === 'overview' ? 'active' : ''}"
          on:click={() => selectedView = 'overview'}
        >
          健康总览
        </button>
        <button
          class="tab-btn {selectedView === 'planning' ? 'active' : ''}"
          on:click={() => selectedView = 'planning'}
        >
          维保计划
        </button>
        <button
          class="tab-btn {selectedView === 'history' ? 'active' : ''}"
          on:click={() => selectedView = 'history'}
        >
          维保记录
        </button>
      </div>
    </div>
  </header>

  {#if selectedView === 'overview'}
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">🛞</div>
        <div class="stat-info">
          <div class="stat-number">{sensorData.length}</div>
          <div class="stat-label">监测轮胎</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">✅</div>
        <div class="stat-info">
          <div class="stat-number">
            {sensorData.filter(d => getHealthScore(d.pressure, d.temperature) >= 70).length}
          </div>
          <div class="stat-label">状态良好</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">⚠️</div>
        <div class="stat-info">
          <div class="stat-number">
            {sensorData.filter(d => getHealthScore(d.pressure, d.temperature) < 70 && getHealthScore(d.pressure, d.temperature) >= 40).length}
          </div>
          <div class="stat-label">需关注</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">🔴</div>
        <div class="stat-info">
          <div class="stat-number">
            {sensorData.filter(d => getHealthScore(d.pressure, d.temperature) < 40).length}
          </div>
          <div class="stat-label">需维修</div>
        </div>
      </div>
    </div>

    <div class="heatmap-section">
      <div class="heatmap-card">
        <div class="card-header">
          <h3 class="card-title">胎压健康热力图</h3>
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
          <h3 class="card-title">温度健康热力图</h3>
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

    <div class="health-list-card">
      <div class="card-header">
        <h3 class="card-title">轮胎健康状态列表</h3>
        <span class="count-badge">共 {sensorData.length} 个轮胎</span>
      </div>
      <div class="health-table-container">
        <table class="health-table">
          <thead>
            <tr>
              <th>车辆</th>
              <th>轮胎位置</th>
              <th>胎压 (kPa)</th>
              <th>温度 (°C)</th>
              <th>健康评分</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {#each sensorData.slice(0, 15) as data}
              {@const healthScore = getHealthScore(data.pressure, data.temperature)}
              {@const healthStatus = getHealthStatus(healthScore)}
              <tr>
                <td class="vehicle-cell">{data.tireId.split('-')[1]}</td>
                <td class="position-cell">{data.tireId.split('-').pop()}</td>
                <td class="{data.pressure < 720 || data.pressure > 880 ? 'warning' : ''}">
                  {data.pressure.toFixed(0)}
                </td>
                <td class="{data.temperature > 75 ? 'warning' : ''}">
                  {data.temperature.toFixed(1)}
                </td>
                <td>
                  <div class="health-score-bar">
                    <div 
                      class="score-fill {healthStatus.class}"
                      style="width: {healthScore}%"
                    />
                    <span class="score-value">{healthScore}</span>
                  </div>
                </td>
                <td>
                  <span class="health-badge {healthStatus.class}">
                    {healthStatus.label}
                  </span>
                </td>
                <td>
                  <button class="action-btn small">详情</button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

  {:else if selectedView === 'planning'}
    <div class="planning-section">
      <div class="section-header">
        <h2 class="section-title">维保计划</h2>
        <button class="add-plan-btn">+ 新建维保任务</button>
      </div>

      <div class="task-list">
        {#each maintenanceTasks as task}
          <div class="task-card {task.status}">
            <div class="task-header">
              <div class="task-info">
                <div class="vehicle">{task.vehicle}</div>
                <div class="task-type">{task.type}</div>
              </div>
              <div class="task-meta">
                <span class="priority-badge {task.priority}">
                  {task.priority === 'high' ? '高优先级' : task.priority === 'medium' ? '中优先级' : '低优先级'}
                </span>
                <span class="status-badge {task.status}">
                  {task.status === 'pending' ? '待执行' : task.status === 'in_progress' ? '进行中' : '已完成'}
                </span>
              </div>
            </div>
            <div class="task-details">
              <div class="detail-item">
                <span class="detail-label">计划日期</span>
                <span class="detail-value">{task.scheduledDate}</span>
              </div>
            </div>
            <div class="task-actions">
              <button class="action-btn primary">开始</button>
              <button class="action-btn secondary">编辑</button>
              <button class="action-btn danger">取消</button>
            </div>
          </div>
        {/each}
      </div>
    </div>

  {:else}
    <div class="history-section">
      <div class="section-header">
        <h2 class="section-title">维保记录</h2>
        <div class="filter-controls">
          <select class="filter-select">
            <option>全部类型</option>
            <option>轮胎更换</option>
            <option>胎压校准</option>
            <option>传感器更换</option>
          </select>
          <input type="date" class="date-input" />
        </div>
      </div>

      <div class="history-table-container">
        <table class="history-table">
          <thead>
            <tr>
              <th>车辆</th>
              <th>维保类型</th>
              <th>完成日期</th>
              <th>技师</th>
              <th>结果</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {#each maintenanceHistory as record}
              <tr>
                <td class="vehicle-cell">{record.vehicle}</td>
                <td class="type-cell">{record.type}</td>
                <td>{record.completedDate}</td>
                <td>{record.technician}</td>
                <td>
                  <span class="result-badge success">{record.result}</span>
                </td>
                <td>
                  <button class="action-btn small">查看详情</button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}
</div>

<style>
  .maintenance-panel {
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
    background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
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

  .stat-icon.red {
    background: rgba(239, 68, 68, 0.1);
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
  .health-list-card {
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
    color: var(--text-secondary);
  }

  .heatmap-wrapper {
    padding: 1rem;
    display: flex;
    justify-content: center;
  }

  .health-table-container,
  .history-table-container {
    padding: 0.5rem;
  }

  .health-table,
  .history-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
  }

  .health-table th,
  .history-table th {
    text-align: left;
    padding: 0.625rem 0.75rem;
    background: var(--bg-color);
    font-weight: 600;
    color: var(--text-secondary);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .health-table td,
  .history-table td {
    padding: 0.75rem;
    border-bottom: 1px solid var(--border-color);
  }

  .health-table tr:hover,
  .history-table tr:hover {
    background: rgba(249, 115, 22, 0.02);
  }

  .health-table tr:last-child td,
  .history-table tr:last-child td {
    border-bottom: none;
  }

  .vehicle-cell {
    font-weight: 600;
    color: var(--text-primary);
  }

  .position-cell {
    font-weight: 500;
    font-family: 'SF Mono', monospace;
  }

  .warning {
    color: var(--warning-color);
    font-weight: 600;
  }

  .health-score-bar {
    position: relative;
    width: 100px;
    height: 20px;
    background: var(--border-color);
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  .score-fill {
    position: absolute;
    left: 0;
    top: 0;
    height: 100%;
    border-radius: 10px;
    transition: width 0.3s ease;
  }

  .score-fill.excellent {
    background: linear-gradient(90deg, #10b981, #34d399);
  }

  .score-fill.good {
    background: linear-gradient(90deg, #3b82f6, #60a5fa);
  }

  .score-fill.warning {
    background: linear-gradient(90deg, #f59e0b, #fbbf24);
  }

  .score-fill.critical {
    background: linear-gradient(90deg, #ef4444, #f87171);
  }

  .score-value {
    position: relative;
    z-index: 1;
    width: 100%;
    text-align: center;
    font-size: 0.75rem;
    font-weight: 700;
    color: white;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  }

  .health-badge,
  .result-badge {
    display: inline-block;
    padding: 0.25rem 0.625rem;
    border-radius: 9999px;
    font-size: 0.7rem;
    font-weight: 600;
  }

  .health-badge.excellent {
    background: rgba(16, 185, 129, 0.15);
    color: #059669;
  }

  .health-badge.good {
    background: rgba(59, 130, 246, 0.15);
    color: #2563eb;
  }

  .health-badge.warning {
    background: rgba(245, 158, 11, 0.15);
    color: #d97706;
  }

  .health-badge.critical {
    background: rgba(239, 68, 68, 0.15);
    color: #dc2626;
  }

  .result-badge.success {
    background: rgba(16, 185, 129, 0.15);
    color: #059669;
  }

  .action-btn {
    padding: 0.375rem 0.75rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .action-btn.small {
    padding: 0.25rem 0.5rem;
    font-size: 0.7rem;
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

  .action-btn.danger {
    background: transparent;
    border-color: var(--danger-color);
    color: var(--danger-color);
  }

  .action-btn.danger:hover {
    background: rgba(239, 68, 68, 0.1);
  }

  .planning-section,
  .history-section {
    padding: 0;
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
  }

  .section-title {
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
  }

  .add-plan-btn {
    padding: 0.5rem 1rem;
    background: var(--primary-color);
    color: white;
    border: none;
    border-radius: var(--radius-md);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.2s ease;
  }

  .add-plan-btn:hover {
    background: var(--primary-dark);
  }

  .filter-controls {
    display: flex;
    gap: 0.75rem;
  }

  .filter-select,
  .date-input {
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: var(--card-bg);
    color: var(--text-primary);
    font-size: 0.8rem;
  }

  .task-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }

  .task-card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1rem;
    box-shadow: var(--shadow-sm);
  }

  .task-card.pending {
    border-left: 3px solid #f59e0b;
  }

  .task-card.in_progress {
    border-left: 3px solid #3b82f6;
  }

  .task-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 0.75rem;
  }

  .vehicle {
    font-weight: 700;
    color: var(--text-primary);
    font-size: 1rem;
  }

  .task-type {
    font-size: 0.8rem;
    color: var(--text-secondary);
    margin-top: 0.125rem;
  }

  .task-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.375rem;
  }

  .priority-badge,
  .status-badge {
    display: inline-block;
    padding: 0.25rem 0.625rem;
    border-radius: 9999px;
    font-size: 0.65rem;
    font-weight: 600;
  }

  .priority-badge.high {
    background: rgba(239, 68, 68, 0.15);
    color: #dc2626;
  }

  .priority-badge.medium {
    background: rgba(245, 158, 11, 0.15);
    color: #d97706;
  }

  .priority-badge.low {
    background: rgba(16, 185, 129, 0.15);
    color: #059669;
  }

  .status-badge.pending {
    background: rgba(148, 163, 184, 0.15);
    color: #64748b;
  }

  .status-badge.in_progress {
    background: rgba(59, 130, 246, 0.15);
    color: #2563eb;
  }

  .task-details {
    padding: 0.5rem 0;
    border-top: 1px solid var(--border-color);
    border-bottom: 1px solid var(--border-color);
    margin-bottom: 0.75rem;
  }

  .detail-item {
    display: flex;
    justify-content: space-between;
    padding: 0.25rem 0;
    font-size: 0.8rem;
  }

  .detail-label {
    color: var(--text-secondary);
  }

  .detail-value {
    font-weight: 500;
    color: var(--text-primary);
  }

  .task-actions {
    display: flex;
    gap: 0.5rem;
  }

  .type-cell {
    font-weight: 500;
    color: var(--primary-color);
  }
</style>
