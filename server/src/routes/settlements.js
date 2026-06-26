import { Router } from 'express';
import * as svc from '../services/payrollService.js';

const router = Router();

router.get('/dashboard', async (_req, res) => {
  try {
    const stats = await svc.getDashboardStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { year, month } = req.query;
    const settlements = await svc.listSettlements(Number(year), Number(month));
    res.json(settlements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { year, month, employeeId } = req.body;
    const settlement = await svc.createSettlement(year, month, employeeId);
    res.status(201).json(settlement);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/pay', async (req, res) => {
  try {
    const settlement = await svc.markSettlementPaid(req.params.id);
    res.json(settlement);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
