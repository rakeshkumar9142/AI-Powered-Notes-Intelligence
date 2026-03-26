import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getStats, getRemindersToday, getTopPriority, getInsights } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

function StatCard({ title, value }) {
  return (
    <div className="card">
      <div className="muted">{title}</div>
      <div style={{ fontSize: 28, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const statsQ = useQuery({ queryKey: ['stats'], queryFn: getStats });
  const remindersQ = useQuery({ queryKey: ['remindersToday'], queryFn: getRemindersToday });
  const topQ = useQuery({ queryKey: ['topPriority'], queryFn: getTopPriority });
  const insightsQ = useQuery({ queryKey: ['insights'], queryFn: getInsights });

  const stats = statsQ.data;
  const reminders = remindersQ.data;
  const top = topQ.data?.items;
  const insights = insightsQ.data;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <h2>Dashboard</h2>

      <div className="grid2">
        <StatCard title="Total Contacts" value={stats?.totalContacts ?? '—'} />
        <StatCard title="High Priority" value={stats?.highPriority ?? '—'} />
        <StatCard title="Due Today" value={stats?.dueToday ?? '—'} />
        <StatCard title="Stale Contacts" value={stats?.staleContacts ?? '—'} />
      </div>

      <div className="grid2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Important Contacts</h3>
            <Link to="/contacts">View all</Link>
          </div>
          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            {(top || []).slice(0, 5).map((c) => (
              <div key={c._id} className={c.priorityScore >= 70 ? '' : 'muted'} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 650 }}>{c.name}</div>
                  <div className="muted" style={{ fontSize: 13 }}>{c.email}</div>
                </div>
                <Link to={`/contacts/${c._id}`}>Open</Link>
              </div>
            ))}
            {!top && <div className="muted">Loading...</div>}
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Reminders Today</h3>
          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            {(reminders?.dueToday || []).map((r) => (
              <div key={r.id} className="card" style={{ padding: 10, borderRadius: 10, border: '1px solid #f97316' }}>
                <div style={{ fontWeight: 650 }}>{r.contact?.name || 'Contact'}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  Due: {new Date(r.remindAt).toLocaleString()}
                </div>
                {r.contact?._id ? <Link to={`/contacts/${r.contact._id}`}>Open</Link> : null}
              </div>
            ))}
            {(reminders?.dueToday || []).length === 0 && <div className="muted">No reminders due today.</div>}
          </div>

          <div style={{ marginTop: 14 }}>
            <h4 style={{ margin: 0 }}>Overdue</h4>
            <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
              {(reminders?.overdue || []).slice(0, 5).map((r) => (
                <div key={r.id} className="card highlight" style={{ padding: 10, borderRadius: 10 }}>
                  <div style={{ fontWeight: 650 }}>{r.contact?.name || 'Contact'}</div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    Overdue: {new Date(r.remindAt).toLocaleString()}
                  </div>
                  {r.contact?._id ? <Link to={`/contacts/${r.contact._id}`}>Open</Link> : null}
                </div>
              ))}
              {(reminders?.overdue || []).length === 0 && <div className="muted">Nothing overdue.</div>}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Insights</h3>
        <div style={{ color: '#6b7280', marginBottom: 10 }}>
          Top tag frequency from your contacts.
        </div>
        <div style={{ height: 260 }}>
          {insights?.tags ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.tags} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <XAxis dataKey="tag" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#111827" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="muted">Loading...</div>
          )}
        </div>
      </div>
    </div>
  );
}

