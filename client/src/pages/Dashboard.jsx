import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatMoney, MONTHS_AR } from '../utils/dates';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [today, setToday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [message, setMessage] = useState('');

  const load = () => {
    Promise.all([api.getDashboard(), api.getTodayStatus()])
      .then(([dash, todayStatus]) => {
        setData(dash);
        setToday(todayStatus);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleBulkToday = async () => {
    setBulkLoading(true);
    setMessage('');
    try {
      const result = await api.bulkMarkPresentToday(today?.date);
      setMessage(`✓ تم تسجيل حضور ${result.marked} موظف (${result.skipped} مسجّل مسبقاً)`);
      load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBulkLoading(false);
    }
  };

  if (loading) return <div className="card">جاري التحميل...</div>;
  if (!data) return <div className="card">تعذر تحميل البيانات — تأكد من تشغيل الخادم و MongoDB</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">لوحة التحكم</h1>
        <span>{MONTHS_AR[data.month - 1]} {data.year}</span>
      </div>

      {data.needsSettlement && (
        <div className="alert alert-warning">
          ⚠️ حان وقت تسوية شهر {MONTHS_AR[data.settlementMonth - 1]} {data.settlementYear} —{' '}
          <Link to="/settlements">انتقل للتسوية</Link>
        </div>
      )}

      {today && (
        <div className="card quick-actions">
          <div className="quick-actions-header">
            <div>
              <h2>حضور اليوم</h2>
              <p className="text-muted">{today.recorded} / {today.total} موظف مسجّل</p>
            </div>
            <button className="btn btn-success" onClick={handleBulkToday} disabled={bulkLoading}>
              {bulkLoading ? 'جاري...' : '✓ تسجيل حضور الكل (7–5)'}
            </button>
          </div>
          {today.missing.length > 0 && (
            <p className="text-muted" style={{ marginTop: 8, fontSize: '0.9rem' }}>
              لم يُسجّل بعد: {today.missing.map((m) => m.name).join('، ')}
            </p>
          )}
          {message && <div className="alert alert-info" style={{ marginTop: 12 }}>{message}</div>}
        </div>
      )}

      <div className="card-grid">
        <div className="card stat-card">
          <div className="stat-value">{data.totalEmployees}</div>
          <div className="stat-label">موظف نشط</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{formatMoney(data.totalWage)}</div>
          <div className="stat-label">إجمالي الأجر (الشهر)</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{formatMoney(data.totalAdvances)}</div>
          <div className="stat-label">إجمالي السلف</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value stat-success">{formatMoney(data.totalRemaining)}</div>
          <div className="stat-label">المتبقي للدفع</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header-row">
          <h2>ملخص الموظفين — {MONTHS_AR[data.month - 1]}</h2>
          <Link to="/reports" className="btn btn-sm btn-secondary">📄 التقارير</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الموظف</th>
                <th>أيام حضور</th>
                <th>غياب</th>
                <th>س. إضافية</th>
                <th>الأجر</th>
                <th>السلف</th>
                <th>المتبقي</th>
              </tr>
            </thead>
            <tbody>
              {data.summaries.map((s) => (
                <tr key={s.employee._id}>
                  <td>{s.employee.name}</td>
                  <td>{s.presentDays}</td>
                  <td><span className="badge badge-danger">{s.absentDays}</span></td>
                  <td>{s.overtimeHours}</td>
                  <td>{formatMoney(s.totalWage)}</td>
                  <td>{formatMoney(s.totalAdvances)}</td>
                  <td><strong>{formatMoney(s.remaining)}</strong></td>
                </tr>
              ))}
              {data.summaries.length === 0 && (
                <tr><td colSpan={7} className="empty-cell">لا يوجد موظفين — أضف موظفاً من صفحة الموظفين</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
