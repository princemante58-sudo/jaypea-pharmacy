import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Reports() {
  const { user, logout } = useAuth();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function money(n) {
    return `GH₵ ${Number(n).toFixed(2)}`;
  }

  async function generateReport() {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;

      const [salesRes, ledgerRes] = await Promise.all([
        api.get('/reports/sales', { params }),
        api.get('/reports/sales-ledger', { params }),
      ]);
      setReport(salesRes.data);
      setLedger(ledgerRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }

  function downloadCsv() {
    if (!ledger.length) return;
    const headers = ['Sale Number', 'Invoice Number', 'Date', 'Cashier', 'Subtotal', 'Discount', 'Grand Total', 'Status'];
    const rows = ledger.map((s) => [
      s.sale_number, s.invoice_number || '', new Date(s.created_at).toLocaleString(),
      s.cashier, s.subtotal, s.discount, s.grand_total, s.status
    ]);
    const csvContent = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jaypea-sales-report-${fromDate || 'all'}-to-${toDate || 'all'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function printReport() {
    window.print();
  }

  return (
    <div className="dash-shell">
      <div className="dash-topbar">
        <div className="dash-topbar-brand">JAYPEA PHARMACY</div>
        <div className="dash-topbar-right">
          <span className="dash-topbar-user">{user?.username} · {user?.role}</span>
          <button className="dash-logout" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="dash-body">
        <div className="dash-heading">Report Centre</div>
        <div className="dash-subheading">Sales, profit, and inventory reports for any date range.</div>

        <div className="dash-nav">
          <a href="/boss">Dashboard</a>
          <a href="/reports">Reports</a>
          <a href="/expenses">Expenses</a>
          <a href="/workers">Workers</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="dash-panel">
          <div className="form-grid" style={{ alignItems: 'end' }}>
            <div className="form-field">
              <label>From Date</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="form-field">
              <label>To Date</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="form-field">
              <button className="btn-primary" onClick={generateReport} disabled={loading}>
                {loading ? 'Generating...' : 'Generate Report'}
              </button>
            </div>
          </div>
        </div>

        {report && (
          <>
            <div className="dash-stat-grid">
              <div className="dash-stat-card">
                <div className="dash-stat-label">Revenue</div>
                <div className="dash-stat-value">{money(report.revenue)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Cost of Goods</div>
                <div className="dash-stat-value">{money(report.cost_of_goods)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Gross Profit</div>
                <div className="dash-stat-value">{money(report.gross_profit)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Expenses</div>
                <div className="dash-stat-value">{money(report.expenses)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Est. Net Profit</div>
                <div className="dash-stat-value">{money(report.estimated_net_profit)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Transactions</div>
                <div className="dash-stat-value">{report.transaction_count}</div>
              </div>
            </div>

            <div className="page-toolbar">
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Figures are estimated based on recorded cost and selling prices.
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-secondary" onClick={downloadCsv}>Export CSV (Excel)</button>
                <button className="btn-secondary" onClick={printReport}>Print</button>
              </div>
            </div>

            <div className="dash-columns">
              <div className="dash-panel">
                <h3>Best-Selling Medicines</h3>
                {report.best_sellers.length === 0 && <div className="dash-empty">No sales in this range.</div>}
                {report.best_sellers.map((b, i) => (
                  <div className="dash-list-item" key={i}>
                    <div>
                      <div className="dash-list-item-name">{b.name}</div>
                      <div className="dash-list-item-meta">{b.units_sold} units sold</div>
                    </div>
                    <span>{money(b.revenue)}</span>
                  </div>
                ))}
              </div>

              <div className="dash-panel">
                <h3>Payment Methods</h3>
                {report.payment_methods.length === 0 && <div className="dash-empty">No payments in this range.</div>}
                {report.payment_methods.map((p, i) => (
                  <div className="dash-list-item" key={i}>
                    <div className="dash-list-item-name">{p.method.replace('_', ' ')}</div>
                    <span>{money(p.total)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="dash-panel">
              <h3>Sales Ledger ({ledger.length} transactions)</h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sale #</th>
                    <th>Invoice #</th>
                    <th>Date</th>
                    <th>Cashier</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.slice(0, 50).map((s, i) => (
                    <tr key={i}>
                      <td>{s.sale_number}</td>
                      <td>{s.invoice_number || '—'}</td>
                      <td>{new Date(s.created_at).toLocaleString()}</td>
                      <td>{s.cashier}</td>
                      <td>{money(s.grand_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {ledger.length > 50 && (
                <div className="field-note" style={{ marginTop: 10 }}>
                  Showing first 50 of {ledger.length}. Export CSV to see all.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
