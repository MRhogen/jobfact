import { Router } from 'express';
import * as svc from '../services/payrollService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const activeOnly = req.query.all !== 'true';
    const employees = await svc.listEmployees(activeOnly);
    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const employee = await svc.createEmployee(req.body);
    res.status(201).json(employee);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const employee = await svc.updateEmployee(req.params.id, req.body);
    res.json(employee);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await svc.deleteEmployee(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
