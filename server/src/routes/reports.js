import { Router } from 'express';
import * as reportSvc from '../services/reportService.js';

const router = Router();

router.get('/csv', async (req, res) => {
  try {
    const { year, month } = req.query;
    const csv = await reportSvc.generateMonthCsv(Number(year), Number(month));
    const filename = `payroll-${year}-${month}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/print', async (req, res) => {
  try {
    const { year, month, employeeId } = req.query;
    const data = await reportSvc.getPrintReportData(
      Number(year),
      Number(month),
      employeeId || null
    );
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/backup', async (_req, res) => {
  try {
    const backup = await reportSvc.exportBackup();
    const filename = `factory-payroll-backup-${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.json(backup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/backup', async (req, res) => {
  try {
    const stats = await reportSvc.importBackup(req.body);
    res.json({ success: true, stats });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/today', async (_req, res) => {
  try {
    const status = await reportSvc.getTodayStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/bulk-today', async (req, res) => {
  try {
    const date = req.body.date || new Date().toISOString().slice(0, 10);
    const result = await reportSvc.bulkMarkPresentToday(date);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
