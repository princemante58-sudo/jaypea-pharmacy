import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadLogs();
    api.get('/audit-logs/actions').then((res) => setActions(res.data)).catch(() => {});
  }, []);

  function loadLogs() {
    const params = {};
    if (search) params.search = search;
    if (actionFilter) params.action = actionFilter;
    if (fromDate) params.from_date = fromDate;
    if (toDate) params.to_date = toDate;
    api.get('/audit-logs', { params }).then((res) => setLogs(res.data)).catch((err) => setError(err.response?.data?.error || 'Failed to load audit logs'));
  }

  function handleFilterSubmit(e) { e.preventDefault(); loadLogs(); }

  return (
    <Layout title="Audit Logs" subtitle="A complete, unmodifiable record of every important action taken">
      {error && <div className="login-error">{error}</div>}

      <div className="panel-dark">
        <form onSubmit={handleFilterSubmit} className="form-grid" style={{ alignItems: 'end' }}>
          <div className="form-field-dark"><label>Search</label><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Description or username..." /></div>
          <div className="form-field-dark">
            <label>Action Type</label>
            <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              <option value="">All actions</option>
              {actions.map((a) => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="form-field-dark"><label>From Date</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
          <div className="form-field-dark"><label>To Date</label><input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
          <div className="form-field-dark"><button type="submit" className="btn-dark-primary">Filter</button></div>
        </form>
      </div>

      <div className="table-dark-wrap">
        <table className="table-dark">
          <thead><tr><th>Date/Time</th><th>User</th><th>Action</th><th>Description</th></tr></thead>
          <tbody>
            {logs.length === 0 && (<tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--dark-text-muted)', padding: 24 }}>No audit logs found.</td></tr>)}
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.created_at).toLocaleString()}</td><td>{log.username || 'System'}</td>
                <td><span className="badge-dark" style={{ background: '#DBEAFE', color: '#2563EB' }}>{log.action.replace(/_/g, ' ')}</span></td>
                <td>{log.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
