import { Router } from 'express';
import * as svc from '../services/payrollService.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const record = await svc.upsertDailyRecord(req.body);
    res.status(201).json(record);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await svc.deleteDailyRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
