<script lang="ts">
  import { exportPDF, exportExcel } from '../utils/exportReport';
  import type { SensorData, Alert, TireMetadata } from '../types';

  export let containerEl: HTMLElement | null = null;
  export let sensorData: SensorData[] = [];
  export let alerts: Alert[] = [];
  export let tireMetadata: TireMetadata[] = [];

  let showMenu = false;
  let exporting = false;

  function toggleMenu() {
    showMenu = !showMenu;
  }

  function closeMenu() {
    showMenu = false;
  }

  async function handlePDF() {
    if (!containerEl) return;
    exporting = true;
    closeMenu();
    try {
      await exportPDF(containerEl);
    } catch (e) {
      console.error('PDF export failed:', e);
    } finally {
      exporting = false;
    }
  }

  function handleExcel() {
    exporting = true;
    closeMenu();
    try {
      exportExcel(sensorData, alerts, tireMetadata);
    } catch (e) {
      console.error('Excel export failed:', e);
    } finally {
      exporting = false;
    }
  }
</script>

<div class="export-wrapper">
  <button class="export-btn" on:click={toggleMenu} disabled={exporting}>
    {#if exporting}
      <span class="spinner"></span> 导出中...
    {:else}
      <span class="icon">📊</span> 导出报表
    {/if}
  </button>

  {#if showMenu}
    <div class="menu-overlay" on:click={closeMenu}></div>
    <div class="export-menu">
      <button class="menu-item" on:click={handlePDF}>
        <span class="menu-icon">📄</span>
        <div class="menu-text">
          <div class="menu-title">导出 PDF</div>
          <div class="menu-desc">包含图表截图和统计摘要</div>
        </div>
      </button>
      <button class="menu-item" on:click={handleExcel}>
        <span class="menu-icon">📊</span>
        <div class="menu-text">
          <div class="menu-title">导出 Excel</div>
          <div class="menu-desc">传感器数据、预警明细、轮胎生命周期</div>
        </div>
      </button>
    </div>
  {/if}
</div>

<style>
  .export-wrapper {
    position: relative;
    display: inline-block;
  }

  .export-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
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

  .export-btn:hover:not(:disabled) {
    background: var(--primary-dark);
  }

  .export-btn:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  .icon {
    font-size: 1rem;
  }

  .spinner {
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .menu-overlay {
    position: fixed;
    inset: 0;
    z-index: 40;
  }

  .export-menu {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 0.375rem;
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    z-index: 50;
    min-width: 260px;
    overflow: hidden;
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding: 0.875rem 1rem;
    border: none;
    background: transparent;
    cursor: pointer;
    text-align: left;
    transition: background 0.15s ease;
  }

  .menu-item:hover {
    background: rgba(37, 99, 235, 0.05);
  }

  .menu-item + .menu-item {
    border-top: 1px solid var(--border-color);
  }

  .menu-icon {
    font-size: 1.25rem;
  }

  .menu-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .menu-desc {
    font-size: 0.7rem;
    color: var(--text-secondary);
    margin-top: 0.125rem;
  }
</style>
