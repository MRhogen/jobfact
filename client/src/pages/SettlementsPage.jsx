import { useState, useEffect } from 'react';
import { api } from '../api';
import { formatMoney, MONTHS_AR } from '../utils/dates';

export default function SettlementsPage() {
  const now = new Date();
  const defaultMonth = now.getMonth() === 0 ? 12 : now.getMonth();
  const defaultYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

  const [year, setYear] = useState(defaultYear);
  const [month, setMonth] = useState(defaultMonth);
  const [summary, setSummary] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getMonthSummary(year, month),
      api.getSettlements(year, month),
    ])
      .then(([sum, setl]) => {
        setSummary(sum);
        setSettlements(setl);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [year, month]);

  const handleCreateAll = async () => {
    for (const s of summary) {
      await api.createSettlement({
        year,
        month,
        employeeId: s.employee._id,
      });
    }
    load();
  };

  const handlePay = async (id) => {
    await api.markPaid(id);
    load();
  };

  const getSettlement = (employeeId) =>
    settlements.find((s) => s.employeeId?._id === employeeId || s.employeeId === employeeId);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">التسوية الشهرية</h1>
      </div>

      <div className="alert alert-info">
        يتم التسوية في يوم 10 من كل شهر لحساب الشهر السابق (الأجر − السلف = المتبقي).
      </div>

      <div className="filter-bar">
        <select className="form-control" style={{ maxWidth: 140 }} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {MONTHS_AR.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <input type="number" className="form-control" style={{ maxWidth: 100 }} value={year} onChange={(e) => setYear(Number(e.target.value))} />
        <button className="btn btn-primary" onClick={handleCreateAll}>إنشاء تسويات الشهر</button>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>{MONTHS_AR[month - 1]} {year}</h2>
        {loading ? (
          <p>جاري التحميل...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الموظف</th>
                  <th>إجمالي الأجر</th>
                  <th>السلف</th>
                  <th>المتبقي</th>
                  <th>حالة الدفع</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((s) => {
                  const setl = getSettlement(s.employee._id);
                  return (
                    <tr key={s.employee._id}>
                      <td>{s.employee.name}</td>
                      <td>{formatMoney(s.totalWage)}</td>
                      <td>{formatMoney(s.totalAdvances)}</td>
                      <td><strong style={{ color: 'var(--success)' }}>{formatMoney(s.remaining)}</strong></td>
                      <td>
                        {setl?.isPaid ? (
                          <span className="badge badge-success">تم الدفع ✓</span>
                        ) : setl ? (
                          <span className="badge badge-warning">مُسوّى — لم يُدفع</span>
                        ) : (
                          <span className="badge badge-danger">لم تُسوَّ</span>
                        )}
                      </td>
                      <td>
                        {setl && !setl.isPaid && (
                          <button className="btn btn-sm btn-success" onClick={() => handlePay(setl._id)}>
                            تأكيد الدفع
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
