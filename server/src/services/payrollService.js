import { getModels } from '../models/index.js';
import { dualSave, dualDelete, syncLocalToCloud } from '../config/database.js';
import {
  calculateDayWage,
  detectPartialStatus,
  WORK_CONFIG,
} from '../utils/payroll.js';

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function monthRange(year, month) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

export async function listEmployees(activeOnly = true) {
  const { local } = getModels();
  const filter = activeOnly ? { isActive: true } : {};
  return local.Employee.find(filter).sort({ name: 1 });
}

export async function createEmployee(data) {
  const { local, cloud } = getModels();
  const employee = new local.Employee(data);
  return dualSave(local.Employee, cloud?.Employee, employee);
}

export async function updateEmployee(id, data) {
  const { local, cloud } = getModels();
  const employee = await local.Employee.findByIdAndUpdate(id, data, { new: true });
  if (employee && cloud?.Employee) {
    await cloud.Employee.findOneAndUpdate({ _id: id }, employee.toObject(), { upsert: true });
  }
  return employee;
}

export async function deleteEmployee(id) {
  const { local, cloud } = getModels();
  await dualDelete(local.Employee, cloud?.Employee, { _id: id });
}

export async function upsertDailyRecord(data) {
  const { local, cloud } = getModels();
  const employee = await local.Employee.findById(data.employeeId);
  if (!employee) throw new Error('الموظف غير موجود');

  const date = startOfDay(data.date);
  let status = data.status;

  if (status !== 'absent' && status !== 'holiday') {
    status = detectPartialStatus(
      data.arrivalTime || WORK_CONFIG.shiftStart,
      data.departureTime || WORK_CONFIG.shiftEnd
    );
    if ((data.overtimeHours || 0) > 0) status = 'overtime';
  }

  const recordData = {
    ...data,
    date,
    status,
    arrivalTime: data.arrivalTime || WORK_CONFIG.shiftStart,
    departureTime: data.departureTime || WORK_CONFIG.shiftEnd,
    overtimeHours: data.overtimeHours || 0,
  };

  recordData.calculatedWage =
    status === 'absent' || status === 'holiday'
      ? 0
      : calculateDayWage(employee.dailySalary, recordData);

  let record = await local.DailyRecord.findOne({ employeeId: data.employeeId, date });

  if (record) {
    Object.assign(record, recordData);
  } else {
    record = new local.DailyRecord(recordData);
  }

  return dualSave(local.DailyRecord, cloud?.DailyRecord, record);
}

export async function deleteDailyRecord(id) {
  const { local, cloud } = getModels();
  await dualDelete(local.DailyRecord, cloud?.DailyRecord, { _id: id });
}

export async function createAdvance(data) {
  const { local, cloud } = getModels();
  const advance = new local.Advance({
    ...data,
    date: startOfDay(data.date),
  });
  return dualSave(local.Advance, cloud?.Advance, advance);
}

export async function deleteAdvance(id) {
  const { local, cloud } = getModels();
  await dualDelete(local.Advance, cloud?.Advance, { _id: id });
}

export async function getMonthSummary(year, month, employeeId = null) {
  const { local } = getModels();
  const { start, end } = monthRange(year, month);

  const employeeFilter = employeeId ? { _id: employeeId } : { isActive: true };
  const employees = await local.Employee.find(employeeFilter).sort({ name: 1 });

  const summaries = [];

  for (const emp of employees) {
    const records = await local.DailyRecord.find({
      employeeId: emp._id,
      date: { $gte: start, $lte: end },
    });

    const advances = await local.Advance.find({
      employeeId: emp._id,
      date: { $gte: start, $lte: end },
    });

    const totalWage = records.reduce((sum, r) => sum + (r.calculatedWage || 0), 0);
    const totalAdvances = advances.reduce((sum, a) => sum + a.amount, 0);
    const presentDays = records.filter((r) => r.status !== 'absent' && r.status !== 'holiday').length;
    const absentDays = records.filter((r) => r.status === 'absent').length;
    const overtimeHours = records.reduce((sum, r) => sum + (r.overtimeHours || 0), 0);

    summaries.push({
      employee: emp,
      totalWage: Math.round(totalWage * 100) / 100,
      totalAdvances: Math.round(totalAdvances * 100) / 100,
      remaining: Math.round((totalWage - totalAdvances) * 100) / 100,
      presentDays,
      absentDays,
      overtimeHours,
      recordCount: records.length,
    });
  }

  return summaries;
}

export async function getCalendarData(year, month, employeeId = null) {
  const { local } = getModels();
  const { start, end } = monthRange(year, month);

  const empFilter = employeeId ? { _id: employeeId } : { isActive: true };
  const employees = await local.Employee.find(empFilter);

  const records = await local.DailyRecord.find({
    date: { $gte: start, $lte: end },
    ...(employeeId ? { employeeId } : {}),
  }).populate('employeeId', 'name dailySalary');

  const advances = await local.Advance.find({
    date: { $gte: start, $lte: end },
    ...(employeeId ? { employeeId } : {}),
  }).populate('employeeId', 'name');

  const holidays = await local.Holiday.find({
    date: { $gte: start, $lte: end },
  });

  return { employees, records, advances, holidays, year, month };
}

export async function createSettlement(year, month, employeeId) {
  const { local, cloud } = getModels();
  const summaries = await getMonthSummary(year, month, employeeId);
  const summary = summaries[0];
  if (!summary) throw new Error('لا توجد بيانات');

  let settlement = await local.Settlement.findOne({ employeeId, month, year });

  const data = {
    employeeId,
    month,
    year,
    totalWage: summary.totalWage,
    totalAdvances: summary.totalAdvances,
    remainingAmount: summary.remaining,
  };

  if (settlement) {
    Object.assign(settlement, data);
  } else {
    settlement = new local.Settlement(data);
  }

  return dualSave(local.Settlement, cloud?.Settlement, settlement);
}

export async function markSettlementPaid(id) {
  const { local, cloud } = getModels();
  const settlement = await local.Settlement.findByIdAndUpdate(
    id,
    { isPaid: true, paidAt: new Date() },
    { new: true }
  );
  if (settlement && cloud?.Settlement) {
    await cloud.Settlement.findOneAndUpdate({ _id: id }, settlement.toObject(), { upsert: true });
  }
  return settlement;
}

export async function listSettlements(year, month) {
  const { local } = getModels();
  return local.Settlement.find({ year, month }).populate('employeeId', 'name dailySalary');
}

export async function syncAllToCloud() {
  const { local, cloud } = getModels();
  if (!cloud) return { message: 'Atlas غير مُعد' };

  const results = {};
  for (const [name, LocalModel] of Object.entries(local)) {
    const CloudModel = cloud[name];
    if (CloudModel) {
      results[name] = await syncLocalToCloud(LocalModel, CloudModel);
    }
  }
  return results;
}

export async function getDashboardStats() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const summaries = await getMonthSummary(year, month);
  const totalEmployees = summaries.length;
  const totalWage = summaries.reduce((s, x) => s + x.totalWage, 0);
  const totalAdvances = summaries.reduce((s, x) => s + x.totalAdvances, 0);
  const totalRemaining = summaries.reduce((s, x) => s + x.remaining, 0);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const needsSettlement = now.getDate() >= WORK_CONFIG.settlementDay;

  return {
    year,
    month,
    totalEmployees,
    totalWage: Math.round(totalWage * 100) / 100,
    totalAdvances: Math.round(totalAdvances * 100) / 100,
    totalRemaining: Math.round(totalRemaining * 100) / 100,
    needsSettlement,
    settlementMonth: prevMonth,
    settlementYear: prevYear,
    summaries,
  };
}

export async function bulkWeeklyAdvance(employeeIds, amount, date) {
  const results = [];
  for (const employeeId of employeeIds) {
    const advance = await createAdvance({ employeeId, amount, date, notes: 'سلفة أسبوعية' });
    results.push(advance);
  }
  return results;
}

export { startOfDay, endOfDay, monthRange };
