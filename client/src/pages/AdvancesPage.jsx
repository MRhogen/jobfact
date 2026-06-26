import { useState, useEffect } from 'react';
import { api } from '../api';
import { formatMoney } from '../utils/dates';

export default function AdvancesPage() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({
    employeeId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [bulkForm, setBulkForm] = useState({
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    selectedIds: [],
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.getEmployees().then((emps) => {
      setEmployees(emps);
      if (emps[0]) {
        setForm((f) => ({ ...f, employeeId: emps[0]._id }));
        setBulkForm((f) => ({ ...f, selectedIds: emps.map((e) => e._id) }));
      }
    });
  }, []);

  const handleSingle = async (e) => {
    e.preventDefault();
    await api.createAdvance({
      employeeId: form.employeeId,
      amount: Number(form.amount),
      date: form.date,
      notes: form.notes,
    });
    setMessage('تمت إضافة السلفة');
    setForm((f) => ({ ...f, amount: '', notes: '' }));
  };

  const handleBulk = async (e) => {
    e.preventDefault();
    await api.bulkWeeklyAdvance({
      employeeIds: bulkForm.selectedIds,
      amount: Number(bulkForm.amount),
      date: bulkForm.date,
    });
    setMessage(`تمت إضافة سلفة ${bulkForm.amount} ر.س لـ ${bulkForm.selectedIds.length} موظف`);
  };

  const toggleEmployee = (id) => {
    setBulkForm((f) => ({
      ...f,
      selectedIds: f.selectedIds.includes(id)
        ? f.selectedIds.filter((x) => x !== id)
        : [...f.selectedIds, id],
    }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">السلف</h1>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>سلفة فردية</h2>
          <form onSubmit={handleSingle}>
            <div className="form-group">
              <label>الموظف</label>
              <select className="form-control" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>{e.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>المبلغ (ر.س)</label>
              <input type="number" min="0" className="form-control" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label>التاريخ</label>
              <input type="date" className="form-control" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">إضافة سلفة</button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>سلف أسبوعية جماعية</h2>
          <form onSubmit={handleBulk}>
            <div className="form-group">
              <label>المبلغ لكل موظف (ر.س)</label>
              <input type="number" min="0" className="form-control" required value={bulkForm.amount} onChange={(e) => setBulkForm({ ...bulkForm, amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label>التاريخ</label>
              <input type="date" className="form-control" required value={bulkForm.date} onChange={(e) => setBulkForm({ ...bulkForm, date: e.target.value })} />
            </div>
            <div className="form-group">
              <label>اختر الموظفين</label>
              {employees.map((e) => (
                <label key={e._id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <input
                    type="checkbox"
                    checked={bulkForm.selectedIds.includes(e._id)}
                    onChange={() => toggleEmployee(e._id)}
                  />
                  {e.name}
                </label>
              ))}
            </div>
            <button type="submit" className="btn btn-primary" disabled={bulkForm.selectedIds.length === 0}>
              إضافة لـ {bulkForm.selectedIds.length} موظف
            </button>
          </form>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <p style={{ color: 'var(--text-muted)' }}>
          💡 السلف تظهر على التقويم باللون البرتقالي مع المبلغ. يمكنك إضافتها من صفحة التقويم أيضاً بالضغط على اليوم.
        </p>
      </div>
    </div>
  );
}
