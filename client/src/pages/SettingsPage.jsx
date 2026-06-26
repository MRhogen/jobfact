import { useState, useEffect } from 'react';
import { api } from '../api';

export default function SettingsPage() {
  const [sync, setSync] = useState(null);
  const [message, setMessage] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    api.syncStatus().then(setSync);
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setMessage('');
    try {
      const result = await api.syncToCloud();
      setMessage('✓ تمت المزامنة بنجاح');
      console.log(result);
      api.syncStatus().then(setSync);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setMessage('');
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const stats = await api.importBackup(data);
      setMessage(`✓ تم الاستيراد: ${JSON.stringify(stats)}`);
    } catch (err) {
      setMessage('خطأ: ' + err.message);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">الإعدادات</h1>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-subtitle">ساعات العمل</h2>
        <p>الدوام الرسمي: <strong>7:00 ص — 5:00 م</strong> (10 ساعات)</p>
        <p>الساعات الإضافية: <strong>بنفس معدل الساعة</strong></p>
        <p>يوم التسوية: <strong>10 من كل شهر</strong></p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-subtitle">النسخ الاحتياطي</h2>
        <p className="text-muted" style={{ marginBottom: '1rem' }}>
          احفظ نسخة من كل البيانات أو استعدها من ملف JSON.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => api.downloadBackup()}>
            ⬇ تصدير نسخة احتياطية
          </button>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            ⬆ استيراد نسخة
            <input type="file" accept=".json" onChange={handleImport} hidden disabled={importing} />
          </label>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-subtitle">قاعدة البيانات</h2>
        {sync && (
          <div style={{ marginBottom: '1rem' }}>
            <p>
              <span className={`sync-dot ${sync.local ? 'online' : 'offline'}`} />
              MongoDB المحلي: {sync.local ? 'متصل ✓' : 'غير متصل ✗'}
            </p>
            <p>
              <span className={`sync-dot ${sync.cloud ? 'online' : 'offline'}`} />
              MongoDB Atlas: {sync.cloud ? 'متصل ✓' : sync.cloudConfigured ? 'غير متصل ✗' : 'غير مُعد'}
            </p>
          </div>
        )}
        <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
          البيانات تُحفظ محلياً وتُزامَن مع Atlas عند إعداد <code>MONGODB_ATLAS_URI</code> في <code>.env</code>
        </p>
        <button className="btn btn-primary" onClick={handleSync} disabled={syncing}>
          {syncing ? 'جاري المزامنة...' : 'مزامنة الكل إلى Atlas'}
        </button>
      </div>

      <div className="card">
        <h2 className="card-subtitle">استخدام على الجوال</h2>
        <ol className="text-muted install-steps">
          <li>شغّل التطبيق على الكمبيوتر (انقر <strong>تشغيل.bat</strong>)</li>
          <li>تأكد أن الجوال على نفس شبكة Wi‑Fi</li>
          <li>افتح الرابط الذي يظهر في الطرفية (مثل http://192.168.x.x:5000)</li>
          <li>من Chrome: ⋮ ← «إضافة إلى الشاشة الرئيسية»</li>
          <li>من iPhone Safari: مشاركة ← Add to Home Screen</li>
        </ol>
      </div>

      {message && <div className="alert alert-info" style={{ marginTop: '1rem' }}>{message}</div>}
    </div>
  );
}
