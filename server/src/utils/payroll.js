export const WORK_CONFIG = {
  shiftStart: '07:00',
  shiftEnd: '17:00',
  standardHours: 10,
  settlementDay: 10,
};

export function parseTime(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hoursBetween(startTime, endTime) {
  const start = parseTime(startTime);
  const end = parseTime(endTime);
  return Math.max(0, (end - start) / 60);
}

/**
 * حساب أجر يوم واحد
 * - حضور كامل: الراتب اليومي
 * - حضور جزئي: نسبة الساعات
 * - غياب: 0
 * - ساعات إضافية: بنفس معدل الساعة
 */
export function calculateDayWage(dailySalary, record) {
  if (!record || record.status === 'absent') return 0;

  const hourlyRate = dailySalary / WORK_CONFIG.standardHours;
  let baseWage = 0;

  if (record.status === 'present' || record.status === 'overtime') {
    const actualHours = hoursBetween(record.arrivalTime, record.departureTime);
    const ratio = Math.min(1, actualHours / WORK_CONFIG.standardHours);
    baseWage = dailySalary * ratio;
  } else if (record.status === 'partial') {
    const actualHours = hoursBetween(record.arrivalTime, record.departureTime);
    const ratio = Math.min(1, actualHours / WORK_CONFIG.standardHours);
    baseWage = dailySalary * ratio;
  } else if (record.status === 'holiday') {
    return 0;
  }

  const overtimeHours = record.overtimeHours || 0;
  const overtimeWage = overtimeHours * hourlyRate;

  return Math.round((baseWage + overtimeWage) * 100) / 100;
}

export function getRecordStatus(record) {
  if (!record) return null;
  if (record.status === 'absent') return 'absent';
  if ((record.overtimeHours || 0) > 0) return 'overtime';
  if (record.status === 'partial') return 'partial';
  if (record.status === 'present') return 'present';
  if (record.status === 'holiday') return 'holiday';
  return record.status;
}

export function detectPartialStatus(arrivalTime, departureTime) {
  const actualHours = hoursBetween(arrivalTime, departureTime);
  if (actualHours >= WORK_CONFIG.standardHours) return 'present';
  return 'partial';
}
