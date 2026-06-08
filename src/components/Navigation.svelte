<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { BusinessSystem } from '../types';
  import { activeAlerts, emergencyAlerts, criticalAlerts } from '../stores';

  export let currentSystem: BusinessSystem;
  export let onSystemChange: (system: BusinessSystem) => void;

  const navItems: { system: BusinessSystem; label: string; icon: string }[] = [
    { system: 'logistics', label: '物流调度', icon: '🚚' },
    { system: 'warehouse', label: '仓储管理', icon: '🏭' },
    { system: 'maintenance', label: '维保服务', icon: '🔧' },
    { system: 'analytics', label: '数据分析', icon: '📈' },
  ];

  let alertCount = 0;
  let emergencyCount = 0;
  let criticalCount = 0;

  let unsubActive: (() => void) | null = null;
  let unsubEmergency: (() => void) | null = null;
  let unsubCritical: (() => void) | null = null;

  onMount(() => {
    unsubActive = activeAlerts.subscribe((alerts) => {
      alertCount = alerts.length;
    });
    unsubEmergency = emergencyAlerts.subscribe((alerts) => {
      emergencyCount = alerts.length;
    });
    unsubCritical = criticalAlerts.subscribe((alerts) => {
      criticalCount = alerts.length;
    });
  });

  onDestroy(() => {
    unsubActive?.();
    unsubEmergency?.();
    unsubCritical?.();
  });

  function handleClick(system: BusinessSystem) {
    onSystemChange(system);
  }
</script>

<aside class="sidebar">
  <header class="sidebar-header">
    <div class="logo">
      <span class="logo-icon">🛞</span>
      <span class="logo-text">TireTrace</span>
    </div>
    <div class="subtitle">轮胎全生命周期监测系统</div>
  </header>

  <nav class="nav-menu">
    {#each navItems as item}
      <button
        class="nav-item {currentSystem === item.system ? 'active' : ''}"
        on:click={() => handleClick(item.system)}
      >
        <span class="nav-icon">{item.icon}</span>
        <span class="nav-label">{item.label}</span>
      </button>
    {/each}
  </nav>

  <div class="alert-summary">
    <div class="section-title">预警概览</div>
    <div class="alert-stats">
      <div class="stat-item emergency">
        <span class="stat-value">{emergencyCount}</span>
        <span class="stat-label">紧急</span>
      </div>
      <div class="stat-item critical">
        <span class="stat-value">{criticalCount}</span>
        <span class="stat-label">严重</span>
      </div>
      <div class="stat-item warning">
        <span class="stat-value">{alertCount - emergencyCount - criticalCount}</span>
        <span class="stat-label">警告</span>
      </div>
    </div>
  </div>

  <footer class="sidebar-footer">
    <div class="sync-status">
      <span class="status-indicator online"></span>
      <span class="status-text">在线同步中</span>
    </div>
    <div class="version">v1.0.0</div>
  </footer>
</aside>

<style>
  .sidebar {
    width: 240px;
    background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
    color: #f8fafc;
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.15);
  }

  .sidebar-header {
    padding: 1.5rem 1.25rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .logo {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.25rem;
  }

  .logo-icon {
    font-size: 1.75rem;
  }

  .logo-text {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.025em;
  }

  .subtitle {
    font-size: 0.7rem;
    color: #94a3b8;
    margin-left: 0.25rem;
  }

  .nav-menu {
    flex: 1;
    padding: 1rem 0.75rem;
  }

  .nav-item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
    margin-bottom: 0.25rem;
    border: none;
    background: transparent;
    color: #cbd5e1;
    cursor: pointer;
    border-radius: 0.5rem;
    transition: all 0.2s ease;
    text-align: left;
  }

  .nav-item:hover {
    background: rgba(255, 255, 255, 0.05);
    color: #f8fafc;
  }

  .nav-item.active {
    background: rgba(37, 99, 235, 0.25);
    color: #3b82f6;
    border-left: 3px solid #3b82f6;
    border-radius: 0 0.5rem 0.5rem 0;
  }

  .nav-icon {
    font-size: 1.25rem;
  }

  .nav-label {
    font-size: 0.875rem;
    font-weight: 500;
  }

  .alert-summary {
    padding: 1rem 1.25rem;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }

  .section-title {
    font-size: 0.75rem;
    font-weight: 600;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 0.75rem;
  }

  .alert-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
  }

  .stat-item {
    text-align: center;
    padding: 0.5rem;
    border-radius: 0.375rem;
    background: rgba(255, 255, 255, 0.05);
  }

  .stat-value {
    display: block;
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1;
  }

  .stat-label {
    display: block;
    font-size: 0.65rem;
    color: #94a3b8;
    margin-top: 0.25rem;
  }

  .stat-item.emergency .stat-value {
    color: #ef4444;
  }

  .stat-item.critical .stat-value {
    color: #f97316;
  }

  .stat-item.warning .stat-value {
    color: #eab308;
  }

  .sidebar-footer {
    padding: 1rem 1.25rem;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }

  .sync-status {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .status-indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #22c55e;
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }

  .status-text {
    font-size: 0.75rem;
    color: #22c55e;
  }

  .version {
    font-size: 0.65rem;
    color: #64748b;
    text-align: right;
  }
</style>
