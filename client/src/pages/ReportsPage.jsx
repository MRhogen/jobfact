import { useState, useEffect, useRef } from 'react';
import { api } from '../api';
import { formatMoney, MONTHS_AR } from '../utils/dates';

const STATUS_AR = {
  present: 'حضور',
  partial: 'جزئي',
  absent: 'غياب',
  overtime: 'إضافي',
  holiday: 'عطلة',
};

export default function ReportsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [employeeId, setEmployeeId] = useState('');
  const [employees, setEmployees] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    api.getEmployees().then(setEmployees);
  }, []);

  const loadReport = () => {
    setLoading(true);
    api.getPrintReport(year, month, employeeId || undefined)
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(loadReport, [year, month, employeeId]);

  const handlePrint = () => window.print();

  return (
    <div>
      <div className="page-header no-print">
        <h1 className="page-title">التقارير</h1>
      </div>

      <div className="card no-print" style={{ marginBottom: '1.5rem' }}>
        <div className="filter-bar">
          <select className="form-control" style={{ maxWidth: 140 }} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS_AR.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
          <input type="number" className="form-control" style={{ maxWidth: 100 }} value={year} onChange={(e) => setYear(Number(e.target.value))} />
          <select className="form-control" style={{ maxWidth: 200 }} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <option value="">كل الموظفين</option>
            {employees.map((e) => (
              <option key={e._id} value={e._id}>{e.name}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => api.downloadCsv(year, month)}>⬇ Excel (CSV)</button>
          <button className="btn btn-secondary" onClick={handlePrint} disabled={!report}>🖨 طباعة / PDF</button>
        </div>
      </div>

      {loading ? (
        <div className="card">جاري التحميل...</div>
      ) : report && (
        <div className="card print-report" ref={printRef}>
          <div className="print-header">
            <h1>🏭 تقرير أجور المصنع</h1>
            <p>{report.monthName} {report.year}</p>
          </div>

          <h3 className="print-section-title">ملخص الموظفين</h3>
          <table className="print-table">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>حضور</th>
                <th>غياب</th>
                <th>س. إضافية</th>
                <th>الأجر</th>
                <th>السلف</th>
                <th>المتبقي</th>
              </tr>
            </thead>
            <tbody>
              {report.summaries.map((s) => (
                <tr key={s.employee._id}>
                  <td>{s.employee.name}</td>
                  <td>{s.presentDays}</td>
                  <td>{s.absentDays}</td>
                  <td>{s.overtimeHours}</td>
                  <td>{formatMoney(s.totalWage)}</td>
                  <td>{formatMoney(s.totalAdvances)}</td>
                  <td><strong>{formatMoney(s.remaining)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="print-section-title">تفاصيل الحضور</h3>
          <table className="print-table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الموظف</th>
                <th>الحالة</th>
                <th>الوقت</th>
                <th>إضافي</th>
                <th>الأجر</th>
              </tr>
            </thead>
            <tbody>
              {report.records.map((r) => {
                const d = new Date(r.date);
                return (
                  <tr key={r._id}>
                    <td>{d.getDate()}/{d.getMonth() + 1}/{d.getFullYear()}</td>
                    <td>{r.employeeId?.name}</td>
                    <td>{STATUS_AR[r.status] || r.status}</td>
                    <td>{r.status === 'absent' ? '—' : `${r.arrivalTime} → ${r.departureTime}`}</td>
                    <td>{r.overtimeHours || 0}</td>
                    <td>{formatMoney(r.calculatedWage)}</td>
                  </tr>
                );
              })}
              {report.records.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center' }}>لا توجد سجلات</td></tr>
              )}
            </tbody>
          </table>

          <h3 className="print-section-title">السلف</h3>
          <table className="print-table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الموظف</th>
                <th>المبلغ</th>
                <th>ملاحظة</th>
              </tr>
            </thead>
            <tbody>
              {report.advances.map((a) => {
                const d = new Date(a.date);
                return (
                  <tr key={a._id}>
                    <td>{d.getDate()}/{d.getMonth() + 1}/{d.getFullYear()}</td>
                    <td>{a.employeeId?.name}</td>
                    <td>{formatMoney(a.amount)}</td>
                    <td>{a.notes || '—'}</td>
                  </tr>
                );
              })}
              {report.advances.length === 0 && (
                <tr><td colSpan={4} style={{ textAlign: 'center' }}>لا توجد سلف</td></tr>
              )}
            </tbody>
          </table>

          <div className="print-footer">
            <p>تاريخ الطباعة: {new Date(report.generatedAt).toLocaleString('ar-SA')}</p>
            <p>الدوام: 7:00 — 17:00 | التسوية: يوم 10</p>
          </div>
        </div>
      )}
    </div>
  );
}
