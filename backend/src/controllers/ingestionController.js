const pool = require('../config/database');

// Batch insert metrics
exports.ingestBatch = async (req, res) => {
  const metrics = req.body.metrics;
  
  if (!Array.isArray(metrics) || metrics.length === 0) {
    return res.status(400).json({ error: 'metrics array required' });
  }

  if (metrics.length > 1000) {
    return res.status(400).json({ error: 'Max 1000 metrics per batch' });
  }

  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Build bulk insert query
    const values = [];
    const placeholders = [];
    
    metrics.forEach((metric, idx) => {
      const offset = idx * 4;
      placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`);
      values.push(
        metric.metric_id,
        metric.timestamp || new Date().toISOString(),
        metric.value,
        JSON.stringify(metric.tags || {})
      );
    });

    const query = `
      INSERT INTO metrics (metric_id, timestamp, value, tags)
      VALUES ${placeholders.join(', ')}
      RETURNING id
    `;

    const result = await client.query(query, values);
    await client.query('COMMIT');

    // Notify WebSocket clients (we'll implement this next)
    global.io?.emit('metrics:update', {
      count: result.rowCount,
      timestamp: new Date().toISOString()
    });

    res.status(202).json({
      success: true,
      inserted: result.rowCount,
      job_id: `batch_${Date.now()}`
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Ingestion error:', err);
    res.status(500).json({ error: 'Ingestion failed' });
  } finally {
    client.release();
  }
};

// Single metric insert
exports.ingestSingle = async (req, res) => {
  const { metric_id, value, tags } = req.body;

  if (!metric_id || value === undefined) {
    return res.status(400).json({ error: 'metric_id and value required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO metrics (metric_id, timestamp, value, tags) VALUES ($1, $2, $3, $4) RETURNING id',
      [metric_id, new Date(), value, JSON.stringify(tags || {})]
    );

    global.io?.emit('metrics:update', {
      metric_id,
      value,
      timestamp: new Date().toISOString()
    });

    res.status(201).json({ success: true, id: result.rows[0].id });
  } catch (err) {
    console.error('Insert error:', err);
    res.status(500).json({ error: 'Insert failed' });
  }
};