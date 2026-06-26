import { getModels } from '../models/index.js';
import { getMonthSummary, getCalendarData, upsertDailyRecord, startOfDay } from './payrollService.js';
import { WORK_CONFIG } from '../utils/payroll.js';

const MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

function csvEscape(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function generateMonthCsv(year, month) {
  const summaries = await getMonthSummary(year, month);
  const { records, advances } = await getCalendarData(year, month);

  const lines = ['\uFEFF']; // UTF-8 BOM for Excel Arabic
  lines.push(`تقرير شهر ${MONTHS_AR[month - 1]} ${year}`);
  lines.push('');
  lines.push(['الموظف', 'أيام حضور', 'غياب', 'س. إضافية', 'الأجر', 'السلف', 'المتبقي'].map(csvEscape).join(','));
  for (const s of summaries) {
    lines.push([
      s.employee.name,
      s.presentDays,
      s.absentDays,
      s.overtimeHours,
      s.totalWage,
      s.totalAdvances,
      s.remaining,
    ].map(csvEscape).join(','));
  }

  lines.push('');
  lines.push('--- تفاصيل الحضور ---');
  lines.push(['التاريخ', 'الموظف', 'الحالة', 'الوصول', 'الانتهاء', 'س. إضافية', 'الأجر'].map(csvEscape).join(','));
  for (const r of records.sort((a, b) => new Date(a.date) - new Date(b.date))) {
    const d = new Date(r.date);
    lines.push([
      `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
      r.employeeId?.name || '',
      r.status,
      r.arrivalTime,
      r.departureTime,
      r.overtimeHours || 0,
      r.calculatedWage || 0,
    ].map(csvEscape).join(','));
  }

  lines.push('');
  lines.push('--- السلف ---');
  lines.push(['التاريخ', 'الموظف', 'المبلغ', 'ملاحظة'].map(csvEscape).join(','));
  for (const a of advances.sort((a, b) => new Date(a.date) - new Date(b.date))) {
    const d = new Date(a.date);
    lines.push([
      `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`,
      a.employeeId?.name || '',
      a.amount,
      a.notes || '',
    ].map(csvEscape).join(','));
  }

  return lines.join('\r\n');
}

export async function getPrintReportData(year, month, employeeId = null) {
  const summaries = await getMonthSummary(year, month, employeeId || null);
  const { records, advances } = await getCalendarData(year, month, employeeId || null);

  return {
    year,
    month,
    monthName: MONTHS_AR[month - 1],
    summaries,
    records: records.sort((a, b) => new Date(a.date) - new Date(b.date)),
    advances: advances.sort((a, b) => new Date(a.date) - new Date(b.date)),
    generatedAt: new Date().toISOString(),
  };
}

export async function exportBackup() {
  const { local } = getModels();
  const [employees, records, advances, settlements, holidays] = await Promise.all([
    local.Employee.find({}).lean(),
    local.DailyRecord.find({}).lean(),
    local.Advance.find({}).lean(),
    local.Settlement.find({}).lean(),
    local.Holiday.find({}).lean(),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: { employees, records, advances, settlements, holidays },
  };
}

export async function importBackup(payload) {
  const { local, cloud } = getModels();
  const { data } = payload;
  if (!data) throw new Error('ملف النسخة الاحتياطية غير صالح');

  const modelMap = {
    employees: local.Employee,
    records: local.DailyRecord,
    advances: local.Advance,
    settlements: local.Settlement,
    holidays: local.Holiday,
  };

  const cloudMap = {
    employees: cloud?.Employee,
    records: cloud?.DailyRecord,
    advances: cloud?.Advance,
    settlements: cloud?.Settlement,
    holidays: cloud?.Holiday,
  };

  const stats = {};

  for (const [key, Model] of Object.entries(modelMap)) {
    const items = data[key];
    if (!Array.isArray(items)) continue;

    let count = 0;
    for (const item of items) {
      await Model.findOneAndUpdate({ _id: item._id }, item, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      });
      const CloudModel = cloudMap[key];
      if (CloudModel) {
        try {
          await CloudModel.findOneAndUpdate({ _id: item._id }, item, { upsert: true });
        } catch (_) {}
      }
      count++;
    }
    stats[key] = count;
  }

  return stats;
}

export async function bulkMarkPresentToday(dateStr) {
  const { local } = getModels();
  const employees = await local.Employee.find({ isActive: true });
  const date = startOfDay(dateStr);
  const results = [];

  for (const emp of employees) {
    const existing = await local.DailyRecord.findOne({ employeeId: emp._id, date });
    if (existing) continue;

    const record = await upsertDailyRecord({
      employeeId: emp._id,
      date: dateStr,
      status: 'present',
      arrivalTime: WORK_CONFIG.shiftStart,
      departureTime: WORK_CONFIG.shiftEnd,
    });
    results.push(record);
  }

  return { marked: results.length, skipped: employees.length - results.length };
}

export async function getTodayStatus() {
  const today = startOfDay(new Date());
  const { local } = getModels();
  const employees = await local.Employee.find({ isActive: true });
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const records = await local.DailyRecord.find({
    date: { $gte: today, $lt: tomorrow },
  }).populate('employeeId', 'name');

  const recorded = new Set(records.map((r) => String(r.employeeId?._id || r.employeeId)));
  const missing = employees.filter((e) => !recorded.has(String(e._id)));

  return {
    date: today.toISOString().slice(0, 10),
    total: employees.length,
    recorded: records.length,
    missing: missing.map((e) => ({ _id: e._id, name: e.name })),
    records,
  };
}
