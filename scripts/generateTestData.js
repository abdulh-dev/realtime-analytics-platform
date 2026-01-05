const axios = require('axios');

const API_URL = 'http://localhost:3001/api/v1';

async function generateMetrics() {
  console.log('Generating test metrics...');

  setInterval(async () => {
    const metrics = [];
    const timestamp = new Date().