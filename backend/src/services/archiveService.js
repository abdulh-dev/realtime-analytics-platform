const pool = require('../config/database');
const cron = require('node-cron');

// Archive old data (runs daily at 2 AM)
async function archiveOldData() {
  console.log('Starting archive process...');
  
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Move data older than 90 days to archive
    const archiveDate = new Date();
    archiveDate.setDate(archiveDate.getDate() - 90);
    
    const result = await client.query(`
      WITH moved_rows AS (
        DELETE FROM metrics
        WHERE timestamp < $1
        RETURNING *
      )
      INSERT INTO metrics_archive
      SELECT * FROM moved_rows
    `, [archiveDate]);
    
    await client.query('COMMIT');
    
    console.log(`Archived ${result.rowCount} records`);
    
    // Refresh materialized view
    await client.query('SELECT refresh_metrics_hourly()');
    console.log('Refreshed hourly aggregates');
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Archive error:', err);
  } finally {
    client.release();
  }
}

// Schedule archive job (daily at 2 AM)
function scheduleArchiveJob() {
  cron.schedule('0 2 * * *', archiveOldData);
  console.log('Archive job scheduled: daily at 2 AM');
}

module.exports = { archiveOldData, scheduleArchiveJob };