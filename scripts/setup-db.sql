-- Enable TimescaleDB-like functionality with partitioning
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Metrics dimension table
CREATE TABLE metric_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    unit VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Main time-series table (partitioned)
CREATE TABLE metrics (
    id UUID DEFAULT uuid_generate_v4(),
    metric_id INTEGER REFERENCES metric_types(id),
    timestamp TIMESTAMPTZ NOT NULL,
    value NUMERIC NOT NULL,
    tags JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (timestamp, id)
) PARTITION BY RANGE (timestamp);

-- Create partitions for current and next 3 months
CREATE TABLE metrics_2025_01 PARTITION OF metrics
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
CREATE TABLE metrics_2025_02 PARTITION OF metrics
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
CREATE TABLE metrics_2025_03 PARTITION OF metrics
    FOR VALUES FROM ('2025-03-01') TO ('2025-04-01');
CREATE TABLE metrics_2025_04 PARTITION OF metrics
    FOR VALUES FROM ('2025-04-01') TO ('2025-05-01');

-- Indexes for fast queries
CREATE INDEX idx_metrics_timestamp ON metrics (timestamp DESC);
CREATE INDEX idx_metrics_metric_id ON metrics (metric_id);
CREATE INDEX idx_metrics_tags ON metrics USING GIN (tags);

-- Materialized view for hourly aggregates
CREATE MATERIALIZED VIEW metrics_hourly AS
SELECT 
    date_trunc('hour', timestamp) as hour,
    metric_id,
    AVG(value) as avg_value,
    MAX(value) as max_value,
    MIN(value) as min_value,
    COUNT(*) as count,
    STDDEV(value) as stddev_value
FROM metrics
GROUP BY hour, metric_id;

CREATE INDEX idx_metrics_hourly_lookup ON metrics_hourly (hour DESC, metric_id);

-- Function to refresh hourly aggregates
CREATE OR REPLACE FUNCTION refresh_metrics_hourly()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY metrics_hourly;
END;
$$ LANGUAGE plpgsql;

-- Archive table for cold storage simulation
CREATE TABLE metrics_archive (
    LIKE metrics INCLUDING ALL
);

-- Insert sample metric types
INSERT INTO metric_types (name, description, unit) VALUES
    ('cpu_usage', 'CPU utilization percentage', '%'),
    ('memory_usage', 'Memory utilization percentage', '%'),
    ('api_latency', 'API response time', 'ms'),
    ('error_rate', 'Error rate per minute', 'count'),
    ('throughput', 'Requests per second', 'rps');