import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api/v1';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export interface Metric {
  metric_id: number;
  timestamp: string;
  value: number;
  tags?: Record<string, any>;
}

export interface MetricType {
  id: number;
  name: string;
  description: string;
  unit: string;
}

export interface QueryParams {
  metric_id: number;
  start?: string;
  end?: string;
  granularity?: '1m' | '5m' | '15m' | '1h' | '1d';
  limit?: number;
}

export const metricsAPI = {
  ingestBatch: (metrics: Metric[]) => 
    api.post('/metrics/batch', { metrics }),

  ingestSingle: (metric: Metric) => 
    api.post('/metrics', metric),

  getMetrics: (params: QueryParams) => 
    api.get('/metrics', { params }),

  getLatest: (metric_ids: number[]) => 
    api.get('/metrics/latest', { params: { metric_ids: metric_ids.join(',') } }),

  getMetricTypes: () => 
    api.get<{ data: MetricType[] }>('/metric-types'),

  healthCheck: () => 
    api.get('/health')
};

export default api;