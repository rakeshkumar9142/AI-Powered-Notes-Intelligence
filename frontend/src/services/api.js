import apiClient from '../lib/apiClient';

// helper to extract data
const unwrap = (res) => res.data?.data ?? res.data;

export async function login({ email, password }) {
  const res = await apiClient.post('/api/auth/login', { email, password });
  return unwrap(res);
}

export async function register({ name, email, password }) {
  const res = await apiClient.post('/api/auth/register', { name, email, password });
  return unwrap(res);
}

export async function getMe() {
  const res = await apiClient.get('/api/auth/me');
  return unwrap(res);
}

export async function listContacts({ search = '', page = 1, limit = 10 } = {}) {
  const res = await apiClient.get('/api/contacts', { params: { search, page, limit } });
  return unwrap(res);
}

export async function getContact(id) {
  const res = await apiClient.get(`/api/contacts/${id}`);
  return unwrap(res);
}

export async function createContact(payload) {
  const res = await apiClient.post('/api/contacts', payload);
  return unwrap(res);
}

export async function updateContact(id, payload) {
  const res = await apiClient.patch(`/api/contacts/${id}`, payload);
  return unwrap(res);
}

export async function deleteContact(id) {
  const res = await apiClient.delete(`/api/contacts/${id}`);
  return unwrap(res);
}

export async function shareContact(id, { userId, permission }) {
  const res = await apiClient.post(`/api/contacts/${id}/share`, { userId, permission });
  return unwrap(res);
}

export async function setReminder(id, { remindAt }) {
  const res = await apiClient.post(`/api/contacts/${id}/reminder`, { remindAt });
  return unwrap(res);
}

export async function listSharedContacts() {
  const res = await apiClient.get('/api/contacts/shared');
  return unwrap(res); // ✅ FIXED
}

export async function analyzeContactNotes({ notes, email }) {
  const res = await apiClient.post('/api/ai/analyze-contact', { notes, email });
  return unwrap(res);
}

export async function getRemindersToday() {
  const res = await apiClient.get('/api/reminders/today');
  return unwrap(res);
}

export async function getInsights() {
  const res = await apiClient.get('/api/contacts/insights');
  return unwrap(res);
}

export async function getTopPriority() {
  const res = await apiClient.get('/api/contacts/top-priority');
  return unwrap(res);
}

export async function getStale() {
  const res = await apiClient.get('/api/contacts/stale');
  return unwrap(res);
}

export async function getStats() {
  const res = await apiClient.get('/api/contacts/stats');
  return unwrap(res);
}