import { Router } from 'express';
import * as svc from '../services/payrollService.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const advance = await svc.createAdvance(req.body);
    res.status(201).json(advance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/bulk-weekly', async (req, res) => {
  try {
    const { employeeIds, amount, date } = req.body;
    const results = await svc.bulkWeeklyAdvance(employeeIds, amount, date);
    res.status(201).json(results);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await svc.deleteAdvance(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
