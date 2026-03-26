const cron = require('node-cron');
const nodemailer = require('nodemailer');
const { env } = require('../config/env');
const Reminder = require('../models/Reminder');

async function sendReminderEmail({ toEmail, contactName, remindAt }) {
  // Optional email notifications. If SMTP is not configured, we no-op.
  const enabled = process.env.REMINDER_EMAIL_ENABLED === 'true';
  if (!enabled) return;

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || smtpUser;

  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass || !from) return;

  const transport = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: false,
    auth: { user: smtpUser, pass: smtpPass },
  });

  await transport.sendMail({
    from,
    to: toEmail,
    subject: `Reminder: ${contactName}`,
    text: `You have a reminder scheduled at ${remindAt.toISOString()}.`,
  });
}

function startCronJobs({ logger = console } = {}) {
  // Run every hour at minute 0.
  cron.schedule('0 * * * *', async () => {
    try {
      const now = new Date();
      const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
      const dueReminders = await Reminder.find({
        status: 'scheduled',
        remindAt: { $lte: nextHour },
      }).limit(500);

      if (dueReminders.length === 0) return;

      const userIds = Array.from(new Set(dueReminders.map((r) => String(r.userId))));
      const contactIds = Array.from(new Set(dueReminders.map((r) => String(r.contactId))));

      await Reminder.updateMany(
        { _id: { $in: dueReminders.map((r) => r._id) } },
        { $set: { status: 'due' } }
      );

      // Email notifications (optional).
      // We intentionally keep it best-effort: cron should not fail if SMTP is misconfigured.
      const emailEnabled = process.env.REMINDER_EMAIL_ENABLED === 'true';
      if (emailEnabled) {
        const users = await require('../models/User').find({ _id: { $in: userIds } }).select('email');
        const userById = new Map(users.map((u) => [String(u._id), u.email]));
        const Contact = require('../models/Contact');
        const contacts = await Contact.find({ _id: { $in: contactIds } }).select('_id name');
        const contactById = new Map(contacts.map((c) => [String(c._id), c]));

        for (const r of dueReminders) {
          const toEmail = userById.get(String(r.userId));
          const c = contactById.get(String(r.contactId));
          if (!toEmail || !c) continue;
          await sendReminderEmail({ toEmail, contactName: c.name, remindAt: r.remindAt });
        }
      }

      logger.logInfo?.(`Cron: marked ${dueReminders.length} reminders as due`);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Cron job failed:', e);
    }
  });

  logger.logInfo?.('Cron jobs started');
}

module.exports = { startCronJobs };

