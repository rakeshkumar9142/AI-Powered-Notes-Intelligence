const Contact = require('../models/Contact');
const Reminder = require('../models/Reminder');

function startOfDay(d) {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfDay(d) {
  const date = new Date(d);
  date.setHours(23, 59, 59, 999);
  return date;
}

async function getDashboardStats(userId) {
  const totalContacts = await Contact.countDocuments({
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
  });

  const highPriority = await Contact.countDocuments({
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
    priorityScore: { $gte: 70 },
  });

  const dueToday = await Reminder.countDocuments({
    userId,
    status: 'due',
    remindAt: { $gte: startOfDay(new Date()), $lte: endOfDay(new Date()) },
  });

  const staleThresholdDays = 60;
  const staleContacts = await Contact.countDocuments({
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
    lastContacted: { $lte: new Date(Date.now() - staleThresholdDays * 24 * 60 * 60 * 1000) },
  });

  return {
    totalContacts,
    highPriority,
    dueToday,
    staleContacts,
  };
}

async function getTopPriorityContacts(userId, limit = 5) {
  return Contact.find({
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
  })
    .sort({ priorityScore: -1, updatedAt: -1 })
    .limit(limit)
    .lean();
}

async function getStaleContacts(userId, limit = 5) {
  const staleDate = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  return Contact.find({
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
    lastContacted: { $ne: null, $lte: staleDate },
  })
    .sort({ lastContacted: 1 })
    .limit(limit)
    .lean();
}

async function getInsights(userId) {
  const topPriority = await getTopPriorityContacts(userId, 10);
  const stale = await getStaleContacts(userId, 10);

  // Simple tag frequency across user's accessible contacts.
  const contacts = await Contact.find({
    $or: [{ owner: userId }, { 'sharedWith.userId': userId }],
  })
    .select('tags')
    .lean();

  const freq = new Map();
  for (const c of contacts) {
    for (const tag of c.tags || []) {
      const key = String(tag).toLowerCase();
      freq.set(key, (freq.get(key) || 0) + 1);
    }
  }
  const tags = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, count]) => ({ tag, count }));

  return { topPriority, stale, tags };
}

module.exports = { getDashboardStats, getInsights, getTopPriorityContacts, getStaleContacts };

