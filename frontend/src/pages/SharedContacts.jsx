import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listSharedContacts } from '../services/api';

export default function SharedContacts() {
  const sharedQ = useQuery({
    queryKey: ['sharedContacts'],
    queryFn: listSharedContacts,
  });
  console.log("SHARED DATA:", sharedQ.data);
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Shared Contacts</h2>
        <div className="muted">Contacts shared with you by owners.</div>
      </div>

      <div className="card" style={{ display: 'grid', gap: 10 }}>
        {sharedQ.isLoading && <div className="muted">Loading...</div>}
        {!sharedQ.isLoading &&
          (sharedQ.data?.items || sharedQ.data || []).map((c) => (
            <div key={c._id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 750 }}>
                  {c.name}{' '}
                  {c.myPermission === 'write' ? <span className="pill">Write</span> : <span className="pill">Read</span>}
                </div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {c.email}
                </div>
              </div>
              <Link to={`/contacts/${c._id}`} className="btn secondary">
                Open
              </Link>
            </div>
          ))}
        {!sharedQ.isLoading && ((sharedQ.data?.items || sharedQ.data || []).length === 0) ? (
          <div className="muted">No shared contacts.</div>
        ) : null}
      </div>
    </div>
  );
}

