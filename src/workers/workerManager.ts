import type {
  SensorData,
  AlertThresholds,
} from '../types';
import type {
  AnalysisResult,
  BatchAnalysisResult,
  WorkerStatistics,
  WorkerMessage,
} from './types';

type MessageHandler = (result: unknown) => void;
type ErrorHandler = (error: string) => void;

export class AlertClassifierWorkerManager {
  private worker: Worker | null = null;
  private messageId = 0;
  private pendingMessages: Map<number, { resolve: MessageHandler; reject: ErrorHandler }> = new Map();

  constructor() {
    this.initWorker();
  }

  private initWorker(): void {
    try {
      this.worker = new Worker(
        new URL('./alertClassifier.worker.ts', import.meta.url),
        { type: 'module' }
      );

      this.worker.onmessage = this.handleWorkerMessage.bind(this);
      this.worker.onerror = (error) => {
        console.error('Worker error:', error);
        this.rejectAllPending(error.message);
      };
    } catch (error) {
      console.error('Failed to initialize worker:', error);
      throw error;
    }
  }

  private handleWorkerMessage(event: MessageEvent<WorkerMessage>): void {
    const { type, payload } = event.data;

    if (type === 'ERROR') {
      const errorPayload = payload as { error: string };
      this.rejectAllPending(errorPayload.error);
      return;
    }

    const messageEntry = Array.from(this.pendingMessages.entries()).pop();
    if (messageEntry) {
      const [id, { resolve }] = messageEntry;
      this.pendingMessages.delete(id);
      resolve(payload);
    }
  }

  private rejectAllPending(error: string): void {
    for (const [, { reject }] of this.pendingMessages) {
      reject(error);
    }
    this.pendingMessages.clear();
  }

  private sendMessage<T>(type: WorkerMessage['type'], payload?: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Worker not initialized'));
        return;
      }

      const messageId = this.messageId++;
      this.pendingMessages.set(messageId, { 
        resolve: resolve as MessageHandler, 
        reject 
      });

      this.worker.postMessage({ type, payload });
    });
  }

  async analyze(sensorData: SensorData, thresholds?: AlertThresholds): Promise<AnalysisResult> {
    return this.sendMessage('ANALYZE_SENSOR_DATA', {
      sensorData,
      thresholds: thresholds || this.getDefaultThresholds(),
    });
  }

  async analyzeBatch(sensorDataBatch: SensorData[], thresholds?: AlertThresholds): Promise<BatchAnalysisResult> {
    return this.sendMessage('ANALYZE_BATCH', {
      sensorDataBatch,
      thresholds: thresholds || this.getDefaultThresholds(),
    });
  }

  async updateThresholds(thresholds: AlertThresholds): Promise<void> {
    await this.sendMessage('UPDATE_THRESHOLDS', { thresholds });
  }

  async getStatistics(): Promise<WorkerStatistics> {
    return this.sendMessage('GET_STATISTICS');
  }

  async reset(): Promise<void> {
    await this.sendMessage('RESET');
  }

  private getDefaultThresholds(): AlertThresholds {
    return {
      minPressure: 700,
      maxPressure: 900,
      minTemperature: -20,
      maxTemperature: 80,
      rapidLeakThreshold: 50,
      lowBatteryThreshold: 20,
    };
  }

  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pendingMessages.clear();
  }
}

let workerManagerInstance: AlertClassifierWorkerManager | null = null;

export function getAlertClassifierWorker(): AlertClassifierWorkerManager {
  if (!workerManagerInstance) {
    workerManagerInstance = new AlertClassifierWorkerManager();
  }
  return workerManagerInstance;
}
