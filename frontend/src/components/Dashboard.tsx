import React, { useEffect, useState } from 'react';
import { RealtimeChart } from './RealtimeChart';
import { useWebSocket } from '../hooks/useWebSocket';
import { metricsAPI, MetricType } from '../services/api';

export const Dashboard: React.FC = () => {
  const { socket, isConnected } = useWebSocket();
  const [metricTypes, setMetricTypes] = useState<MetricType[]>([]);
  const [selectedMetrics, setSelectedMetrics] = useState<number[]>([]);

  useEffect(() => {
    const loadMetricTypes = async () => {
      try {
        const response = await metricsAPI.getMetricTypes();
        setMetricTypes(response.data.data);
        // Auto-select first 3 metrics
        setSelectedMetrics(response.data.data.slice(0, 3).map(m => m.id));
      } catch (err) {
        console.error('Error loading metric types:', err);
      }
    };

    loadMetricTypes();
  }, []);

  const toggleMetric = (metricId: number) => {
    setSelectedMetrics(prev => 
      prev.includes(metricId) 
        ? prev.filter(id => id !== metricId)
        : [...prev, metricId]
    );
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Real-Time Analytics Dashboard</h1>
        <div className="connection-status">
          <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </header>

      <div className="metric-selector">
        <h3>Select Metrics:</h3>
        <div className="metric-buttons">
          {metricTypes.map(metric => (
            <button
              key={metric.id}
              className={selectedMetrics.includes(metric.id) ? 'active' : ''}
              onClick={() => toggleMetric(metric.id)}
            >
              {metric.name} ({metric.unit})
            </button>
          ))}
        </div>
      </div>

      <div className="charts-grid">
        {selectedMetrics.map(metricId => {
          const metric = metricTypes.find(m => m.id === metricId);
          return metric ? (
            <RealtimeChart
              key={metricId}
              metricId={metricId}
              metricName={metric.name}
              socket={socket}
            />
          ) : null;
        })}
      </div>
    </div>
  );
};