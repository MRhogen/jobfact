const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (options.raw) return res;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'حدث خطأ');
  return data;
}

export const api = {
  health: () => request('/health'),
  syncStatus: () => request('/sync/status'),
  syncToCloud: () => request('/sync/to-cloud', { method: 'POST' }),

  getEmployees: (all = false) => request(`/employees${all ? '?all=true' : ''}`),
  createEmployee: (body) => request('/employees', { method: 'POST', body: JSON.stringify(body) }),
  updateEmployee: (id, body) => request(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEmployee: (id) => request(`/employees/${id}`, { method: 'DELETE' }),

  getCalendar: (year, month, employeeId) => {
    const q = new URLSearchParams({ year, month });
    if (employeeId) q.set('employeeId', employeeId);
    return request(`/calendar?${q}`);
  },
  getMonthSummary: (year, month, employeeId) => {
    const q = new URLSearchParams({ year, month });
    if (employeeId) q.set('employeeId', employeeId);
    return request(`/calendar/summary?${q}`);
  },

  upsertRecord: (body) => request('/records', { method: 'POST', body: JSON.stringify(body) }),
  deleteRecord: (id) => request(`/records/${id}`, { method: 'DELETE' }),

  createAdvance: (body) => request('/advances', { method: 'POST', body: JSON.stringify(body) }),
  bulkWeeklyAdvance: (body) => request('/advances/bulk-weekly', { method: 'POST', body: JSON.stringify(body) }),
  deleteAdvance: (id) => request(`/advances/${id}`, { method: 'DELETE' }),

  getDashboard: () => request('/settlements/dashboard'),
  getSettlements: (year, month) => request(`/settlements?year=${year}&month=${month}`),
  createSettlement: (body) => request('/settlements', { method: 'POST', body: JSON.stringify(body) }),
  markPaid: (id) => request(`/settlements/${id}/pay`, { method: 'POST' }),

  getTodayStatus: () => request('/reports/today'),
  bulkMarkPresentToday: (date) =>
    request('/reports/bulk-today', { method: 'POST', body: JSON.stringify({ date }) }),
  getPrintReport: (year, month, employeeId) => {
    const q = new URLSearchParams({ year, month });
    if (employeeId) q.set('employeeId', employeeId);
    return request(`/reports/print?${q}`);
  },
  downloadCsv: (year, month) => {
    window.open(`${BASE}/reports/csv?year=${year}&month=${month}`, '_blank');
  },
  downloadBackup: () => {
    window.open(`${BASE}/reports/backup`, '_blank');
  },
  importBackup: (data) =>
    request('/reports/backup', { method: 'POST', body: JSON.stringify(data) }),
};
