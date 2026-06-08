<script lang="ts">
  import { onMount } from 'svelte';
  import Navigation from './components/Navigation.svelte';
  import Dashboard from './components/Dashboard.svelte';
  import LogisticsPanel from './components/LogisticsPanel.svelte';
  import WarehousePanel from './components/WarehousePanel.svelte';
  import MaintenancePanel from './components/MaintenancePanel.svelte';
  import AnalyticsPanel from './components/AnalyticsPanel.svelte';
  import { dataStore } from './stores/dataStore';
  import type { BusinessSystem } from './types/sensor';

  let currentSystem: BusinessSystem = 'logistics';

  onMount(() => {
    dataStore.initialize();
  });

  function handleSystemChange(system: BusinessSystem) {
    currentSystem = system;
  }
</script>

<div class="app-container">
  <Navigation {currentSystem} onSystemChange={handleSystemChange} />
  <main class="main-content">
    {#if currentSystem === 'logistics'}
      <LogisticsPanel />
    {:else if currentSystem === 'warehouse'}
      <WarehousePanel />
    {:else if currentSystem === 'maintenance'}
      <MaintenancePanel />
    {:else if currentSystem === 'analytics'}
      <AnalyticsPanel />
    {:else}
      <Dashboard />
    {/if}
  </main>
</div>

<style>
  .app-container {
    display: flex;
    min-height: 100vh;
  }

  .main-content {
    flex: 1;
    padding: 1.5rem;
    overflow-y: auto;
  }
</style>
