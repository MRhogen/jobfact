import { useState, useEffect } from 'react';
import { api } from '../api';
import { formatMoney } from '../utils/dates';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', dailySalary: '', phone: '', notes: '' });
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.getEmployees(true).then(setEmployees).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const resetForm = () => {
    setForm({ name: '', dailySalary: '', phone: '', notes: '' });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      dailySalary: Number(form.dailySalary),
      phone: form.phone,
      notes: form.notes,
    };
    if (editId) await api.updateEmployee(editId, body);
    else await api.createEmployee(body);
    resetForm();
    load();
  };

  const startEdit = (emp) => {
    setEditId(emp._id);
    setForm({
      name: emp.name,
      dailySalary: emp.dailySalary,
      phone: emp.phone || '',
      notes: emp.notes || '',
    });
    setShowForm(true);
  };

  const toggleActive = async (emp) => {
    await api.updateEmployee(emp._id, { isActive: !emp.isActive });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">الموظفين</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          + إضافة موظف
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>{editId ? 'تعديل موظف' : 'موظف جديد'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>الاسم</label>
                <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>الراتب اليومي (ر.س)</label>
                <input type="number" min="0" className="form-control" required value={form.dailySalary} onChange={(e) => setForm({ ...form, dailySalary: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>الهاتف (اختياري)</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label>ملاحظات</label>
              <input className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">حفظ</button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>إلغاء</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {loading ? (
          <p>جاري التحميل...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>الراتب اليومي</th>
                  <th>الهاتف</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id}>
                    <td>{emp.name}</td>
                    <td>{formatMoney(emp.dailySalary)} ر.س</td>
                    <td>{emp.phone || '—'}</td>
                    <td>
                      <span className={`badge ${emp.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {emp.isActive ? 'نشط' : 'غير نشط'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => startEdit(emp)}>تعديل</button>{' '}
                      <button className="btn btn-sm btn-secondary" onClick={() => toggleActive(emp)}>
                        {emp.isActive ? 'تعطيل' : 'تفعيل'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
