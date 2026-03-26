import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { analyzeContactNotes, createContact, getContact, shareContact, setReminder, updateContact } from '../services/api';
import useDebounce from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';

function toTagsArray(input) {
  if (Array.isArray(input)) return input;
  return String(input || '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 12);
}

function formatDateForInput(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function ContactEditor({ mode }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const params = useParams();
  const contactId = params.id;
  const { user } = useAuth();

  const isCreate = mode === 'create';

  const contactQ = useQuery({
    queryKey: ['contact', contactId],
    queryFn: () => getContact(contactId),
    enabled: !isCreate && Boolean(contactId),
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [lastContacted, setLastContacted] = useState('');
  const [reminderAt, setReminderAt] = useState('');

  const [aiSummary, setAiSummary] = useState('');
  const [aiPriority, setAiPriority] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const lastAiRunAtRef = useRef(0);
  const debouncedNotes = useDebounce(notes, 1200);
  const debouncedEmail = useDebounce(email, 400);

  useEffect(() => {
    if (!contactQ.data) return;
    const c = contactQ.data;
    setName(c.name || '');
    setEmail(c.email || '');
    setPhone(c.phone || '');
    setTagsInput((c.tags || []).join(', '));
    setNotes(c.notes || '');
    setLastContacted(formatDateForInput(c.lastContacted));
    // We don't preload reminderAt here; reminder is stored in reminders collection.
  }, [contactQ.data]);

  const myPermission = contactQ.data?.myPermission || (isCreate ? 'write' : null);
  const canWrite = myPermission === 'write' || isCreate;
  const showReminder = !isCreate && Boolean(contactId);
  const isOwner = Boolean(contactQ.data?.owner && user && String(contactQ.data.owner) === String(user.id));

  const [shareUserId, setShareUserId] = useState('');
  const [sharePermission, setSharePermission] = useState('read');

  const createMutation = useMutation({
    mutationFn: createContact,
    onMutate: async (payload) => {
      // optimistic create is tricky without server id; keep it simple.
      return { payload };
    },
    onSuccess: async (res) => {
      toast.success('Contact created');
      await qc.invalidateQueries({ queryKey: ['contacts'] });
      navigate(`/contacts/${res.data._id}`);
    },
    onError: (err) => toast.error(err?.response?.data?.error?.message || 'Create failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateContact(id, payload),
    onMutate: async ({ id, payload }) => {
      const prevContact = qc.getQueryData(['contact', id]);

      qc.setQueryData(['contact', id], (old) => {
        if (!old) return old;
        return { ...old, ...payload };
      });

      const listQueries = qc.getQueriesData({ queryKey: ['contacts'] });
      const prevLists = listQueries.map(([key, data]) => ({ key, data }));

      for (const { key, data } of prevLists) {
        if (!data?.items) continue;
        qc.setQueryData(key, {
          ...data,
          items: data.items.map((c) => (String(c._id) === String(id) ? { ...c, ...payload } : c)),
        });
      }

      return { prevContact, prevLists };
    },
    onSuccess: async () => {
      toast.success('Saved');
      await qc.invalidateQueries({ queryKey: ['contacts'] });
      await qc.invalidateQueries({ queryKey: ['contact', contactId] });
    },
    onError: (err, _vars, ctx) => {
      toast.error(err?.response?.data?.error?.message || 'Save failed');
      if (ctx?.prevContact) qc.setQueryData(['contact', contactId], ctx.prevContact);
      if (ctx?.prevLists?.length) {
        for (const { key, data } of ctx.prevLists) {
          qc.setQueryData(key, data);
        }
      }
    },
  });

  const reminderMutation = useMutation({
    mutationFn: (payload) => setReminder(contactId, payload),
    onSuccess: async () => {
      toast.success('Reminder updated');
      await qc.invalidateQueries({ queryKey: ['remindersToday'] });
    },
    onError: (err) => toast.error(err?.response?.data?.error?.message || 'Reminder failed'),
  });

  const shareMutation = useMutation({
    mutationFn: ({ userId, permission }) => shareContact(contactId, { userId, permission }),
    onSuccess: async () => {
      toast.success('Contact shared');
      await qc.invalidateQueries({ queryKey: ['contact', contactId] });
      await qc.invalidateQueries({ queryKey: ['contacts'] });
      await qc.invalidateQueries({ queryKey: ['sharedContacts'] });
    },
    onError: (err) => toast.error(err?.response?.data?.error?.message || 'Share failed'),
  });

  async function runAI({ force = false } = {}) {
    if (!force && Date.now() - lastAiRunAtRef.current < 15_000) return;
    if (!email || !notes.trim()) {
      toast.error('Add email and some notes before running AI');
      return;
    }
    setAiLoading(true);
    try {
      lastAiRunAtRef.current = Date.now();
      const res = await analyzeContactNotes({ notes, email });
      setAiSummary(res.data.summary);
      setAiPriority(res.data.priority);

      if (Array.isArray(res.data.suggestedTags) && res.data.suggestedTags.length > 0) {
        setTagsInput(res.data.suggestedTags.join(', '));
      }
      if (force) toast.success('AI suggestions ready');
    } catch (err) {
      if (force) toast.error(err?.response?.data?.error?.message || 'AI analyze failed');
    } finally {
      setAiLoading(false);
    }
  }

  // Debounced auto-analysis to match "when a user writes notes" behavior.
  useEffect(() => {
    if (!canWrite) return;
    const minLen = 40;
    if (!debouncedEmail) return;
    if (!debouncedNotes || debouncedNotes.trim().length < minLen) return;
    if (aiLoading) return;
    runAI();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedNotes, debouncedEmail, canWrite]);

  async function onSubmit(e) {
    e.preventDefault();
    if (!canWrite) {
      toast.error('You do not have permission to edit this contact');
      return;
    }

    const payload = {
      name,
      email,
      phone,
      tags: toTagsArray(tagsInput),
      notes,
      lastContacted: lastContacted ? new Date(lastContacted).toISOString() : null,
    };

    if (isCreate) {
      createMutation.mutate(payload);
      return;
    }

    updateMutation.mutate({ id: contactId, payload });
  }

  function onReminderSave() {
    if (!canWrite) {
      toast.error('You do not have permission to edit reminders');
      return;
    }
    if (!reminderAt) {
      toast.error('Pick a reminder date');
      return;
    }
    const d = new Date(reminderAt);
    if (Number.isNaN(d.getTime())) {
      toast.error('Invalid reminder date');
      return;
    }
    reminderMutation.mutate({ remindAt: d.toISOString() });
  }

  if (!isCreate && contactQ.isLoading) {
    return <div className="muted">Loading contact...</div>;
  }

  if (!isCreate && !contactQ.data) {
    return <div className="muted">Contact not found.</div>;
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>{isCreate ? 'Add Contact' : `Edit: ${contactQ.data?.name}`}</h2>
        {!canWrite ? <div className="pill" style={{ borderColor: '#f97316', background: '#fff7ed' }}>Read-only (shared)</div> : null}
      </div>

      <div className="card">
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12 }}>
          <div className="grid2">
            <div>
              <label className="muted">Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={!canWrite} />
            </div>
            <div>
              <label className="muted">Email</label>
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!canWrite} />
            </div>
          </div>

          <div className="grid2">
            <div>
              <label className="muted">Phone</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={!canWrite} />
            </div>
            <div>
              <label className="muted">Last Contacted</label>
              <input className="input" type="date" value={lastContacted || ''} onChange={(e) => setLastContacted(e.target.value)} disabled={!canWrite} />
            </div>
          </div>

          <div>
            <label className="muted">Tags (comma-separated)</label>
            <input className="input" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} disabled={!canWrite} />
          </div>

          <div>
            <label className="muted">Notes</label>
            <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!canWrite} />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => runAI({ force: true })}
              disabled={!canWrite || aiLoading}
            >
              {aiLoading ? 'Analyzing...' : 'Analyze Notes with AI'}
            </button>
            <button type="submit" className="btn" disabled={!canWrite || createMutation.isPending || updateMutation.isPending}>
              {isCreate ? 'Create' : 'Save'}
            </button>
          </div>

          {aiSummary ? (
            <div className="card" style={{ padding: 12, borderRadius: 10, background: '#f9fafb' }}>
              <div className="muted">AI Summary</div>
              <div style={{ marginTop: 6, fontWeight: 600 }}>{aiSummary}</div>
              {aiPriority ? (
                <div style={{ marginTop: 8 }}>
                  <span className="pill">Priority hint: {aiPriority}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Reminder</h3>
        <div className="muted" style={{ marginBottom: 10 }}>
          Set a reminder date for this contact.
        </div>
        <div className="grid2" style={{ opacity: showReminder ? 1 : 0.6 }}>
          <div>
            <label className="muted">Reminder date</label>
            <input
              className="input"
              type="datetime-local"
              value={reminderAt || ''}
              onChange={(e) => setReminderAt(e.target.value)}
              disabled={!canWrite || !showReminder}
            />
          </div>
          <div style={{ alignSelf: 'end' }}>
            <button
              className="btn secondary"
              type="button"
              onClick={onReminderSave}
              disabled={!canWrite || !showReminder || reminderMutation.isPending}
            >
              {reminderMutation.isPending ? 'Saving...' : 'Save reminder'}
            </button>
          </div>
        </div>
        <div className="muted" style={{ marginTop: 12, fontSize: 13 }}>
          Cron runs hourly and will mark reminders as due once their time passes.
        </div>
      </div>

      {!isCreate && isOwner ? (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Share Contact</h3>
          <div className="muted" style={{ marginBottom: 10 }}>
            Grant access to another user (read or write).
          </div>

          <div className="grid2">
            <div>
              <label className="muted">User ID to share with</label>
              <input
                className="input"
                value={shareUserId}
                onChange={(e) => setShareUserId(e.target.value)}
                placeholder="<other_user_id>"
              />
            </div>
            <div>
              <label className="muted">Permission</label>
              <select
                className="input"
                value={sharePermission}
                onChange={(e) => setSharePermission(e.target.value)}
              >
                <option value="read">read</option>
                <option value="write">write</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn secondary"
              disabled={!shareUserId || shareMutation.isPending}
              onClick={() => shareMutation.mutate({ userId: shareUserId, permission: sharePermission })}
            >
              {shareMutation.isPending ? 'Sharing...' : 'Share'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

