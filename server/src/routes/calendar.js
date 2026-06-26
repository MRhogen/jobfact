import { Router } from 'express';
import * as svc from '../services/payrollService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { year, month, employeeId } = req.query;
    const data = await svc.getCalendarData(Number(year), Number(month), employeeId || null);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/summary', async (req, res) => {
  try {
    const { year, month, employeeId } = req.query;
    const summary = await svc.getMonthSummary(
      Number(year),
      Number(month),
      employeeId || null
    );
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
