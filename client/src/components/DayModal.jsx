import { useState } from 'react';
import { api } from '../api';
import { formatMoney } from '../utils/dates';

export default function DayModal({ date, year, month, day, employeeId, employees, records, advances, onClose, onSave }) {
  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dayRecords = records.filter((r) => {
    const d = new Date(r.date);
    return d.getDate() === day && (!employeeId || r.employeeId?._id === employeeId || r.employeeId === employeeId);
  });
  const dayAdvances = advances.filter((a) => {
    const d = new Date(a.date);
    return d.getDate() === day && (!employeeId || a.employeeId?._id === employeeId || a.employeeId === employeeId);
  });

  const [tab, setTab] = useState(dayAdvances.length ? 'advance' : 'attendance');
  const [form, setForm] = useState({
    employeeId: employeeId || employees[0]?._id || '',
    status: 'present',
    arrivalTime: '07:00',
    departureTime: '17:00',
    overtimeHours: 0,
    advanceAmount: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSaveAttendance = async () => {
    setSaving(true);
    setError('');
    try {
      await api.upsertRecord({
        employeeId: form.employeeId,
        date: dateStr,
        status: form.status,
        arrivalTime: form.arrivalTime,
        departureTime: form.departureTime,
        overtimeHours: Number(form.overtimeHours) || 0,
        notes: form.notes,
      });
      onSave();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdvance = async () => {
    setSaving(true);
    setError('');
    try {
      await api.createAdvance({
        employeeId: form.employeeId,
        date: dateStr,
        amount: Number(form.advanceAmount),
        notes: form.notes,
      });
      onSave();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAbsent = async () => {
    setSaving(true);
    try {
      await api.upsertRecord({
        employeeId: form.employeeId,
        date: dateStr,
        status: 'absent',
      });
      onSave();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (id) => {
    if (!confirm('حذف سجل الحضور؟')) return;
    await api.deleteRecord(id);
    onSave();
    onClose();
  };

  const handleDeleteAdvance = async (id) => {
    if (!confirm('حذف السلفة؟')) return;
    await api.deleteAdvance(id);
    onSave();
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{day} / {month} / {year}</h2>

        {dayRecords.map((r) => (
          <div key={r._id} className="alert alert-info day-entry">
            <div>
              <strong>{r.employeeId?.name}</strong>: {r.status === 'absent' ? 'غياب' : `${r.arrivalTime} → ${r.departureTime}`}
              {r.overtimeHours > 0 && ` (+${r.overtimeHours} س)`}
              {r.calculatedWage > 0 && ` — ${formatMoney(r.calculatedWage)} ر.س`}
            </div>
            <button className="btn btn-sm btn-danger" onClick={() => handleDeleteRecord(r._id)}>حذف</button>
          </div>
        ))}
        {dayAdvances.map((a) => (
          <div key={a._id} className="alert alert-warning day-entry">
            <div>💰 سلفة <strong>{a.employeeId?.name}</strong>: {formatMoney(a.amount)} ر.س</div>
            <button className="btn btn-sm btn-danger" onClick={() => handleDeleteAdvance(a._id)}>حذف</button>
          </div>
        ))}

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button className={`btn btn-sm ${tab === 'attendance' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('attendance')}>حضور</button>
          <button className={`btn btn-sm ${tab === 'advance' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('advance')}>سلفة</button>
        </div>

        {!employeeId && (
          <div className="form-group">
            <label>الموظف</label>
            <select className="form-control" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>{emp.name}</option>
              ))}
            </select>
          </div>
        )}

        {tab === 'attendance' ? (
          <>
            <div className="form-row">
              <div className="form-group">
                <label>وقت الوصول</label>
                <input type="time" className="form-control" value={form.arrivalTime} onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })} />
              </div>
              <div className="form-group">
                <label>وقت الانتهاء</label>
                <input type="time" className="form-control" value={form.departureTime} onChange={(e) => setForm({ ...form, departureTime: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>ساعات إضافية</label>
              <input type="number" min="0" step="0.5" className="form-control" value={form.overtimeHours} onChange={(e) => setForm({ ...form, overtimeHours: e.target.value })} />
            </div>
            <div className="form-group">
              <label>ملاحظات</label>
              <input className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={handleSaveAttendance} disabled={saving}>حفظ حضور</button>
              <button className="btn btn-danger" onClick={handleMarkAbsent} disabled={saving}>تسجيل غياب</button>
              <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
            </div>
          </>
        ) : (
          <>
            <div className="form-group">
              <label>مبلغ السلفة (ر.س)</label>
              <input type="number" min="0" className="form-control" value={form.advanceAmount} onChange={(e) => setForm({ ...form, advanceAmount: e.target.value })} />
            </div>
            <div className="form-group">
              <label>ملاحظات</label>
              <input className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={handleSaveAdvance} disabled={saving}>حفظ سلفة</button>
              <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
            </div>
          </>
        )}

        {error && <p style={{ color: 'var(--danger)', marginTop: 12 }}>{error}</p>}
      </div>
    </div>
  );
}
