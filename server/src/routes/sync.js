import { Router } from 'express';
import * as svc from '../services/payrollService.js';
import { getLocalConnection, getCloudConnection } from '../config/database.js';

const router = Router();

router.get('/status', (_req, res) => {
  const local = getLocalConnection();
  const cloud = getCloudConnection();
  res.json({
    local: local?.readyState === 1,
    cloud: cloud?.readyState === 1,
    cloudConfigured: Boolean(process.env.MONGODB_ATLAS_URI),
  });
});

router.post('/to-cloud', async (_req, res) => {
  try {
    const results = await svc.syncAllToCloud();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
