import { useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Download, Printer } from 'lucide-react';

export default function Reports() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function money(n) { return `GH\u20B5 ${Number(n).toFixed(2)}`; }

  async function generateReport() {
    setLoading(true); setError('');
    try {
      const params = {};
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
      const [salesRes, ledgerRes] = await Promise.all([
        api.get('/reports/sales', { params }), api.get('/reports/sales-ledger', { params }),
      ]);
      setReport(salesRes.data); setLedger(ledgerRes.data);
    } catch (err) { setError(err.response?.data?.error || 'Failed to generate report'); }
    finally { setLoading(false); }
  }

  function downloadCsv() {
    if (!ledger.length) return;
    const headers = ['Sale Number', 'Invoice Number', 'Date', 'Cashier', 'Subtotal', 'Discount', 'Grand Total', 'Status'];
    const rows = ledger.map((s) => [s.sale_number, s.invoice_number || '', new Date(s.created_at).toLocaleString(), s.cashier, s.subtotal, s.discount, s.grand_total, s.status]);
    const csvContent = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `jaypea-sales-report-${fromDate || 'all'}-to-${toDate || 'all'}.csv`;
    link.click(); URL.revokeObjectURL(url);
  }

  return (
    <Layout title="Report Centre" subtitle="Sales, profit, and inventory reports for any date range">
      {error && <div className="login-error">{error}</div>}

      <div className="panel-dark">
        <div className="form-grid" style={{ alignItems: 'end' }}>
          <div className="form-field-dark"><label>From Date</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
          <div className="form-field-dark"><label>To Date</label><input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
          <div className="form-field-dark"><button className="btn-dark-primary" onClick={generateReport} disabled={loading}>{loading ? 'Generating...' : 'Generate Report'}</button></div>
        </div>
      </div>

      {report && (
        <>
          <div className="stat-grid-dark">
            <div className="stat-card-dark"><div className="stat-card-dark-label">Revenue</div><div className="stat-card-dark-value">{money(report.revenue)}</div></div>
            <div className="stat-card-dark"><div className="stat-card-dark-label">Cost of Goods</div><div className="stat-card-dark-value">{money(report.cost_of_goods)}</div></div>
            <div className="stat-card-dark"><div className="stat-card-dark-label">Gross Profit</div><div className="stat-card-dark-value">{money(report.gross_profit)}</div></div>
            <div className="stat-card-dark"><div className="stat-card-dark-label">Expenses</div><div className="stat-card-dark-value">{money(report.expenses)}</div></div>
            <div className="stat-card-dark"><div className="stat-card-dark-label">Est. Net Profit</div><div className="stat-card-dark-value">{money(report.estimated_net_profit)}</div></div>
            <div className="stat-card-dark"><div className="stat-card-dark-label">Transactions</div><div className="stat-card-dark-value">{report.transaction_count}</div></div>
          </div>

          <div className="toolbar-dark">
            <div style={{ fontSize: 13, color: 'var(--dark-text-muted)' }}>Figures are estimated based on recorded cost and selling prices.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn-dark-secondary" onClick={downloadCsv}><Download size={15} /> Export CSV</button>
              <button className="btn-dark-secondary" onClick={() => window.print()}><Printer size={15} /> Print</button>
            </div>
          </div>

          <div className="dash-columns">
            <div className="panel-dark">
              <div className="panel-dark-title">Best-Selling Medicines</div>
              {report.best_sellers.length === 0 && <div className="empty-dark">No sales in this range.</div>}
              {report.best_sellers.map((b, i) => (
                <div className="list-item-dark" key={i}>
                  <div><div className="list-item-dark-name">{b.name}</div><div className="list-item-dark-meta">{b.units_sold} units sold</div></div>
                  <span className="list-item-dark-value">{money(b.revenue)}</span>
                </div>
              ))}
            </div>
            <div className="panel-dark">
              <div className="panel-dark-title">Payment Methods</div>
              {report.payment_methods.length === 0 && <div className="empty-dark">No payments in this range.</div>}
              {report.payment_methods.map((p, i) => (
                <div className="list-item-dark" key={i}><div className="list-item-dark-name">{p.method.replace('_', ' ')}</div><span className="list-item-dark-value">{money(p.total)}</span></div>
              ))}
            </div>
          </div>

          <div className="panel-dark">
            <div className="panel-dark-title">Sales Ledger ({ledger.length} transactions)</div>
            <div className="table-dark-wrap">
              <table className="table-dark">
                <thead><tr><th>Sale #</th><th>Invoice #</th><th>Date</th><th>Cashier</th><th>Total</th></tr></thead>
                <tbody>
                  {ledger.slice(0, 50).map((s, i) => (
                    <tr key={i}><td>{s.sale_number}</td><td>{s.invoice_number || '—'}</td><td>{new Date(s.created_at).toLocaleString()}</td><td>{s.cashier}</td><td>{money(s.grand_total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            {ledger.length > 50 && <div className="field-note-dark" style={{ marginTop: 10 }}>Showing first 50 of {ledger.length}. Export CSV to see all.</div>}
          </div>
        </>
      )}
    </Layout>
  );
}
