import express from 'express';
import cors from 'cors';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDatabases } from './config/database.js';
import employeesRouter from './routes/employees.js';
import calendarRouter from './routes/calendar.js';
import recordsRouter from './routes/records.js';
import advancesRouter from './routes/advances.js';
import settlementsRouter from './routes/settlements.js';
import syncRouter from './routes/sync.js';
import reportsRouter from './routes/reports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/employees', employeesRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api/records', recordsRouter);
app.use('/api/advances', advancesRouter);
app.use('/api/settlements', settlementsRouter);
app.use('/api/sync', syncRouter);
app.use('/api/reports', reportsRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'factory-payroll', version: '1.0.0' });
});

const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist, { maxAge: '1d' }));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) res.status(404).json({ error: 'Not found' });
  });
});

function getNetworkIPs() {
  const ips = [];
  for (const iface of Object.values(os.networkInterfaces())) {
    for (const cfg of iface || []) {
      if (cfg.family === 'IPv4' && !cfg.internal) ips.push(cfg.address);
    }
  }
  return ips;
}

async function start() {
  await connectDatabases();
  app.listen(PORT, HOST, () => {
    console.log(`\n🏭 أجور المصنع — جاهز للاستخدام`);
    console.log(`   💻 الكمبيوتر:  http://localhost:${PORT}`);
    for (const ip of getNetworkIPs()) {
      console.log(`   📱 الجوال:     http://${ip}:${PORT}`);
    }
    console.log('');
  });
}

start().catch((err) => {
  console.error('فشل تشغيل الخادم:', err);
  process.exit(1);
});
