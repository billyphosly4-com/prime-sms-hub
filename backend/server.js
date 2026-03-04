// backend/server.js
import express from 'express';
import cors from 'cors';
import axios from 'axios';

const app = express();
const PORT = 5000;

app.use(cors({
  origin: ['http://localhost:5173', 'localhost:3000'],
  credentials: true
}));

app.use(express.json());

// SMS-Verification API configuration (use environment variables in production)
const SMS_API_KEY = process.env.SMS_VERIFICATION_API_KEY || 'REPLACE_SMS_VERIFICATION_API_KEY';
const SMS_API_URL = process.env.SMS_VERIFICATION_API_URL || 'https://api.sms-acktiwator.com/stubs/handler_api.php';

console.log('\n' + '='.repeat(50));
console.log('SMS-VERIFICATION SERVER RUNNING');
console.log('='.repeat(50));
console.log(`Port: ${PORT}`);
console.log('API Key: [REDACTED]');
console.log('='.repeat(50));
// Helper function
// Unique runtime marker to verify this file is the one being executed
console.log('SERVER_SOURCE_MARKER: SMS_VER_2026_03_04_MARKER');

// Helper function
async function callSMS(action, params = {}) {
  const url = new URL(SMS_API_URL);
  url.searchParams.append('api_key', SMS_API_KEY);
  url.searchParams.append('action', action);
  
  Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));
  
  const res = await axios.get(url.toString());
  return res.data;
}

// 1. GET COUNTRIES
app.get('/api/sms/countries', async (req, res) => {
  try {
    const data = await callSMS('getCountries');
    res.json(JSON.parse(data));
  } catch (err) {
    res.json({
      "0": { name: "Russia" },
      "3": { name: "USA" },
      "4": { name: "UK" },
      "78": { name: "Kenya" },
      "79": { name: "Nigeria" }
    });
  }
});

// 2. GET SERVICES
app.get('/api/sms/services', async (req, res) => {
  const { country = '78' } = req.query;
  try {
    const data = await callSMS('getPrices', { country });
    res.json(JSON.parse(data));
  } catch (err) {
    res.json({
      whatsapp: 1.99,
      telegram: 1.49,
      viber: 1.29,
      facebook: 1.89
    });
  }
});

// 3. GET NUMBER
app.get('/api/sms/getNumber', async (req, res) => {
  const { service, country = '78' } = req.query;
  
  try {
    const data = await callSMS('getNumber', { service, country });
    if (data.startsWith('ACCESS_NUMBER')) {
      const [_, id, phone] = data.split(':');
      res.json({ success: true, id, phone });
    } else {
      res.json({ success: false, error: data });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. CHECK SMS
app.get('/api/sms/check/:id', async (req, res) => {
  try {
    const data = await callSMS('getStatus', { id: req.params.id });
    if (data.startsWith('STATUS_OK')) {
      res.json({ success: true, code: data.split(':')[1] });
    } else {
      res.json({ success: false, status: data });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. GET BALANCE
app.get('/api/sms/balance', async (req, res) => {
  try {
    const data = await callSMS('getBalance');
    if (data.startsWith('ACCESS_BALANCE')) {
      res.json({ balance: parseFloat(data.split(':')[1]) });
    } else {
      res.json({ balance: 0 });
    }
  } catch (err) {
    res.json({ balance: 0 });
  }
});

// 6. TEST
app.get('/api/sms/test', async (req, res) => {
  try {
    const balance = await callSMS('getBalance');
    res.json({ working: true, balance });
  } catch (err) {
    res.json({ working: false, error: err.message });
  }
});

// 7. HEALTH
app.get('/health', (req, res) => {
  res.json({ status: 'ok', sms: true });
});

// Paystack
app.get('/paystack-public-key', (req, res) => {
  res.json({ publicKey: 'pk_live_639470fbe710a9b3503068dd875e4b027bd096fe' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`🔑 API Key: ${SMS_API_KEY.substring(0, 8)}...`);
  console.log(`📡 Endpoints:`);
  console.log(`   GET /api/sms/test`);
  console.log(`   GET /api/sms/balance`);
  console.log(`   GET /api/sms/countries`);
  console.log(`   GET /api/sms/services?country=78`);
  console.log(`   GET /api/sms/getNumber?service=whatsapp&country=78`);
  console.log(`   GET /api/sms/check/123456\n`);
});