const { z } = require('zod');
const Reminder = require('../models/Reminder');
const Contact = require('../models/Contact');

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

async function getToday(req, res) {
  const userId = req.user.id;
  const now = new Date();
  const dueReminders = await Reminder.find({
    userId,
    status: 'due',
    remindAt: { $gte: startOfDay(now), $lte: endOfDay(now) },
  }).sort({ remindAt: 1 });

  const overdueReminders = await Reminder.find({
    userId,
    status: 'due',
    remindAt: { $lt: now },
  }).sort({ remindAt: 1 });

  const contactIds = Array.from(new Set([...dueReminders, ...overdueReminders].map((r) => String(r.contactId))));
  const contacts = await Contact.find({ _id: { $in: contactIds } }).select('name email phone').lean();
  const contactById = new Map(contacts.map((c) => [String(c._id), c]));

  const mapReminder = (r) => ({
    id: r._id,
    remindAt: r.remindAt,
    contact: contactById.get(String(r.contactId)) || null,
  });

  res.json({
    dueToday: dueReminders.map(mapReminder),
    overdue: overdueReminders.map(mapReminder),
  });
}

module.exports = { getToday };

