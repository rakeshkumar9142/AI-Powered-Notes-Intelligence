import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useDebounce from '../hooks/useDebounce';
import { deleteContact, getRemindersToday, listContacts } from '../services/api';
import { useAuth } from '../context/AuthContext';

function safeTags(tags) {
  return Array.isArray(tags) ? tags : [];
}

export default function Contacts() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 450);

  const contactsQ = useQuery({
    queryKey: ['contacts', debounced, 1, 10],
    queryFn: () => listContacts({ search: debounced, page: 1, limit: 10 }),
    keepPreviousData: true,
  });

  const remindersQ = useQuery({
    queryKey: ['remindersToday'],
    queryFn: getRemindersToday,
    staleTime: 10_000,
  });

  const overdueIds = useMemo(() => {
    const list = remindersQ.data?.overdue || [];
    return new Set(list.map((r) => r.contact?._id).filter(Boolean));
  }, [remindersQ.data]);

  const dueTodayIds = useMemo(() => {
    const list = remindersQ.data?.dueToday || [];
    return new Set(list.map((r) => r.contact?._id).filter(Boolean));
  }, [remindersQ.data]);

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteContact(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['contacts'] });
      const prev = qc.getQueryData(['contacts', debounced, 1, 10]);
      qc.setQueryData(['contacts', debounced, 1, 10], (old) => {
        if (!old?.items) return old;
        return { ...old, items: old.items.filter((c) => c._id !== id) };
      });
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(['contacts', debounced, 1, 10], ctx.prev);
      toast.error('Failed to delete contact');
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });

  const items = contactsQ.data?.items || [];

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Contacts</h2>
          <Link to="/contacts/new" className="btn">
            Add contact
          </Link>
        </div>

        <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
          <input
            className="input"
            placeholder="Search name, email, phone, notes, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'grid', gap: 10 }}>
          {contactsQ.isLoading && <div className="muted">Loading...</div>}
          {!contactsQ.isLoading &&
            items.map((c) => {
              const isOverdue = overdueIds.has(c._id);
              const isDue = dueTodayIds.has(c._id);
              const className = isOverdue ? 'highlight' : isDue ? '' : '';
              const isOwner = Boolean(user && c.owner && String(c.owner) === String(user.id));
              return (
                <div key={c._id} className={`card ${className}`} style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 260 }}>
                      <div style={{ fontWeight: 750 }}>
                        {c.name} {c.myPermission === 'write' ? <span className="pill">Editable</span> : <span className="pill">Shared</span>}
                      </div>
                      <div className="muted" style={{ fontSize: 13 }}>{c.email}</div>
                      <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {safeTags(c.tags).slice(0, 5).map((t) => (
                          <span key={t} className="pill">
                            {t}
                          </span>
                        ))}
                        {isOverdue ? <span className="pill" style={{ borderColor: '#ef4444', background: '#fef2f2' }}>Overdue</span> : null}
                        {!isOverdue && isDue ? <span className="pill">Due today</span> : null}
                      </div>
                      <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>
                        Priority Score: {c.priorityScore}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexDirection: 'column', alignItems: 'flex-end' }}>
                      <Link to={`/contacts/${c._id}`} className="btn secondary">
                        Edit
                      </Link>
                      {isOwner ? (
                        <button
                          className="btn secondary"
                          onClick={() => {
                            if (!confirm(`Delete contact ${c.name}?`)) return;
                            deleteMutation.mutate(c._id);
                          }}
                          disabled={deleteMutation.isPending}
                        >
                          {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                        </button>
                      ) : c.myPermission !== 'write' ? (
                        <button className="btn secondary" disabled style={{ opacity: 0.6 }}>
                          Read-only
                        </button>
                      ) : (
                        <button className="btn secondary" disabled style={{ opacity: 0.6 }}>
                          No delete (shared)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          {!contactsQ.isLoading && items.length === 0 ? <div className="muted">No contacts found.</div> : null}
        </div>
      </div>
    </div>
  );
}

