import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { metricsAPI } from '../services/api';
import { Socket } from 'socket.io-client';

interface DataPoint {
  bucket: string;
  avg_value: number;
  max_value: number;
  min_value: number;
}

interface Props {
  metricId: number;
  metricName: string;
  socket: Socket | null;
}

export const RealtimeChart: React.FC<Props> = ({ metricId, metricName, socket }) => {
  const [data, setData] = useState<DataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load initial data
    const loadData = async () => {
      try {
        const response = await metricsAPI.getMetrics({
          metric_id: metricId,
          granularity: '5m',
          limit: 50
        });
        setData(response.data.data.reverse());
      } catch (err) {
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Subscribe to real-time updates
    if (socket) {
      socket.emit('subscribe', metricId);

      socket.on('metrics:update', (update: any) => {
        // Reload data every 5 seconds when update received
        loadData();
      });
    }

    return () => {
      if (socket) {
        socket.emit('unsubscribe', metricId);
        socket.off('metrics:update');
      }
    };
  }, [metricId, socket]);

  if (loading) {
    return <div className="loading">Loading chart...</div>;
  }

  return (
    <div className="chart-container">
      <h3>{metricName}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="bucket" 
            tickFormatter={(value) => format(new Date(value), 'HH:mm')}
          />
          <YAxis />
          <Tooltip 
            labelFormatter={(value) => format(new Date(value), 'MMM dd, HH:mm')}
          />
          <Legend />
          <Line 
            type="monotone" 
            dataKey="avg_value" 
            stroke="#8884d8" 
            name="Average"
            dot={false}
          />
          <Line 
            type="monotone" 
            dataKey="max_value" 
            stroke="#82ca9d" 
            name="Max"
            dot={false}
          />
          <Line 
            type="monotone" 
            dataKey="min_value" 
            stroke="#ffc658" 
            name="Min"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};