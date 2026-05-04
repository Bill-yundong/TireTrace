import { AlertClassifier } from './alertClassifier';
import type {
  WorkerMessage,
  AnalyzeSensorDataPayload,
  AnalyzeBatchPayload,
  UpdateThresholdsPayload,
} from './types';

const classifier = new AlertClassifier();

self.onmessage = function (event: MessageEvent<WorkerMessage>) {
  const { type, payload } = event.data;

  try {
    switch (type) {
      case 'ANALYZE_SENSOR_DATA': {
        const analyzePayload = payload as AnalyzeSensorDataPayload;
        const result = classifier.analyze(analyzePayload.sensorData);
        self.postMessage({
          type: 'ANALYSIS_COMPLETE',
          payload: result,
        });
        break;
      }

      case 'ANALYZE_BATCH': {
        const batchPayload = payload as AnalyzeBatchPayload;
        const result = classifier.analyzeBatch(batchPayload.sensorDataBatch);
        self.postMessage({
          type: 'BATCH_COMPLETE',
          payload: result,
        });
        break;
      }

      case 'UPDATE_THRESHOLDS': {
        const thresholdsPayload = payload as UpdateThresholdsPayload;
        classifier.updateThresholds(thresholdsPayload.thresholds);
        self.postMessage({
          type: 'ANALYSIS_COMPLETE',
          payload: { message: 'Thresholds updated successfully' },
        });
        break;
      }

      case 'GET_STATISTICS': {
        const stats = classifier.getStatistics();
        self.postMessage({
          type: 'ANALYSIS_COMPLETE',
          payload: stats,
        });
        break;
      }

      case 'RESET': {
        classifier.reset();
        self.postMessage({
          type: 'ANALYSIS_COMPLETE',
          payload: { message: 'Classifier reset successfully' },
        });
        break;
      }

      default:
        self.postMessage({
          type: 'ERROR',
          payload: { error: `Unknown message type: ${type}` },
        });
    }
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      payload: { error: (error as Error).message },
    });
  }
};

export {};
