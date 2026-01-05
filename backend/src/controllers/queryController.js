const pool = require('../config/database');

// Get metrics with filters
exports.getMetrics = async (req, res) => {
  const {
    metric_id,
    start,
    end,
    granularity = '5m',
    limit = 1000
  } = req.query;

  if (!metric_id) {
    return res.status(400).json({ error: 'metric_id required' });
  }

  const startTime = start || new Date(Date.now() - 3600000).toISOString();
  const endTime = end || new Date().toISOString();

  try {
    // Map granularity to PostgreSQL interval
    const intervalMap = {
      '1m': '1 minute',
      '5m': '5 minutes',
      '15m': '15 minutes',
      '1h': '1 hour',
      '1d': '1 day'
    };

    const query = `
      SELECT 
        date_trunc('minute', timestamp) + 
        INTERVAL '${intervalMap[granularity] || '5 minutes'}' * 
        FLOOR(EXTRACT(EPOCH FROM timestamp) / EXTRACT(EPOCH FROM INTERVAL '${intervalMap[granularity] || '5 minutes'}'))
        AS bucket,
        AVG(value) as avg_value,
        MAX(value) as max_value,
        MIN(value) as min_value,
        COUNT(*) as count
      FROM metrics
      WHERE metric_id = $1
        AND timestamp >= $2
        AND timestamp <= $3
      GROUP BY bucket
      ORDER BY bucket DESC
      LIMIT $4
    `;

    const result = await pool.query(query, [metric_id, startTime, endTime, limit]);

    res.json({
      success: true,
      data: result.rows,
      meta: {
        metric_id,
        start: startTime,
        end: endTime,
        granularity,
        count: result.rows.length
      }
    });

  } catch (err) {
    console.error('Query error:', err);
    res.status(500).json({ error: 'Query failed' });
  }
};

// Get latest values for dashboard
exports.getLatest = async (req, res) => {
  const { metric_ids } = req.query;

  if (!metric_ids) {
    return res.status(400).json({ error: 'metric_ids required' });
  }

  try {
    const ids = metric_ids.split(',').map(Number);
    
    const query = `
      SELECT DISTINCT ON (metric_id)
        m.metric_id,
        mt.name as metric_name,
        m.value,
        m.timestamp,
        m.tags
      FROM metrics m
      JOIN metric_types mt ON m.metric_id = mt.id
      WHERE m.metric_id = ANY($1)
      ORDER BY m.metric_id, m.timestamp DESC
    `;

    const result = await pool.query(query, [ids]);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {
    console.error('Latest query error:', err);
    res.status(500).json({ error: 'Query failed' });
  }
};

// Get metric types
exports.getMetricTypes = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM metric_types ORDER BY name');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching metric types:', err);
    res.status(500).json({ error: 'Failed to fetch metric types' });
  }
};