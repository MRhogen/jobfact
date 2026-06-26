import { useState, useEffect, useMemo } from 'react';
import { api } from '../api';
import {
  MONTHS_AR,
  DAYS_AR,
  buildCalendarGrid,
  formatMoney,
  STATUS_COLORS,
} from '../utils/dates';
import DayModal from '../components/DayModal';

function getDayStatus(records, advances, day, employeeId) {
  const dayAdvances = advances.filter((a) => {
    const d = new Date(a.date);
    return d.getDate() === day && (!employeeId || (a.employeeId?._id || a.employeeId) === employeeId);
  });

  const dayRecords = records.filter((r) => {
    const d = new Date(r.date);
    return d.getDate() === day && (!employeeId || (r.employeeId?._id || r.employeeId) === employeeId);
  });

  if (dayAdvances.length > 0 && dayRecords.length === 0) {
    const total = dayAdvances.reduce((s, a) => s + a.amount, 0);
    return { type: 'advance', amount: total, advances: dayAdvances, records: [] };
  }

  if (dayRecords.length === 0) return { type: 'empty' };

  const hasAbsent = dayRecords.some((r) => r.status === 'absent');
  const hasOvertime = dayRecords.some((r) => (r.overtimeHours || 0) > 0);
  const hasPartial = dayRecords.some((r) => r.status === 'partial');
  const totalWage = dayRecords.reduce((s, r) => s + (r.calculatedWage || 0), 0);
  const advanceTotal = dayAdvances.reduce((s, a) => s + a.amount, 0);

  let type = 'present';
  if (hasAbsent && !dayRecords.some((r) => r.status !== 'absent')) type = 'absent';
  else if (hasOvertime) type = 'overtime';
  else if (hasPartial) type = 'partial';

  return { type, wage: totalWage, advanceTotal, records: dayRecords, advances: dayAdvances };
}

export default function CalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [employeeId, setEmployeeId] = useState('');
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getCalendar(year, month, employeeId || undefined),
      api.getMonthSummary(year, month, employeeId || undefined),
    ])
      .then(([cal, sum]) => {
        setData(cal);
        setSummary(sum);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(load, [year, month, employeeId]);

  const grid = useMemo(() => buildCalendarGrid(year, month), [year, month]);

  const prevMonth = () => {
    if (month === 1) { setYear(year - 1); setMonth(12); }
    else setMonth(month - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setYear(year + 1); setMonth(1); }
    else setMonth(month + 1);
  };

  const empSummary = employeeId && summary[0];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">التقويم</h1>
      </div>

      <div className="filter-bar">
        <select className="form-control" style={{ maxWidth: 220 }} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
          <option value="">كل الموظفين</option>
          {data?.employees?.map((e) => (
            <option key={e._id} value={e._id}>{e.name}</option>
          ))}
        </select>
      </div>

      {empSummary && (
        <div className="card-grid" style={{ marginBottom: '1rem' }}>
          <div className="card stat-card">
            <div className="stat-value">{empSummary.presentDays}</div>
            <div className="stat-label">أيام حضور</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value" style={{ color: 'var(--danger)' }}>{empSummary.absentDays}</div>
            <div className="stat-label">غياب</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value">{formatMoney(empSummary.totalWage)}</div>
            <div className="stat-label">الأجر</div>
          </div>
          <div className="card stat-card">
            <div className="stat-value" style={{ color: 'var(--advance)' }}>{formatMoney(empSummary.totalAdvances)}</div>
            <div className="stat-label">السلف</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="calendar-header">
          <div className="calendar-nav">
            <button className="btn btn-secondary btn-sm" onClick={prevMonth}>◀</button>
            <h2 style={{ minWidth: 160, textAlign: 'center' }}>{MONTHS_AR[month - 1]} {year}</h2>
            <button className="btn btn-secondary btn-sm" onClick={nextMonth}>▶</button>
          </div>
        </div>

        {loading ? (
          <p>جاري التحميل...</p>
        ) : (
          <>
            <div className="calendar-grid">
              {DAYS_AR.map((d) => (
                <div key={d} className="calendar-day-name">{d}</div>
              ))}
              {grid.map((day, idx) => {
                if (!day) return <div key={`e-${idx}`} className="calendar-cell empty" />;

                const status = getDayStatus(data?.records || [], data?.advances || [], day, employeeId || null);
                const colorClass = STATUS_COLORS[status.type === 'advance' ? 'advance' : status.type] || STATUS_COLORS.empty;

                return (
                  <div
                    key={day}
                    className={`calendar-cell ${colorClass}`}
                    onClick={() => setSelectedDay(day)}
                  >
                    <span className="day-num">{day}</span>
                    <div className="day-info">
                      {status.type === 'absent' && '🔴 غياب'}
                      {status.type === 'present' && status.wage > 0 && `🟢 ${formatMoney(status.wage)}`}
                      {status.type === 'partial' && `🟡 ${formatMoney(status.wage)}`}
                      {status.type === 'overtime' && `🔵 ${formatMoney(status.wage)}`}
                      {status.type === 'advance' && `💰 ${formatMoney(status.amount)}`}
                      {status.advanceTotal > 0 && status.type !== 'advance' && (
                        <div>💰 {formatMoney(status.advanceTotal)}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="legend">
              <div className="legend-item"><span className="legend-dot day-present" /> حضور</div>
              <div className="legend-item"><span className="legend-dot day-partial" /> جزئي</div>
              <div className="legend-item"><span className="legend-dot day-absent" /> غياب</div>
              <div className="legend-item"><span className="legend-dot day-overtime" /> إضافي</div>
              <div className="legend-item"><span className="legend-dot day-advance" /> سلفة</div>
            </div>
          </>
        )}
      </div>

      {selectedDay && data && (
        <DayModal
          date={selectedDay}
          year={year}
          month={month}
          day={selectedDay}
          employeeId={employeeId || null}
          employees={data.employees}
          records={data.records}
          advances={data.advances}
          onClose={() => setSelectedDay(null)}
          onSave={load}
        />
      )}
    </div>
  );
}
