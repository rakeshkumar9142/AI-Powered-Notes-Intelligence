const { z } = require('zod');
const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const Reminder = require('../models/Reminder');
const User = require('../models/User');
const { ApiError } = require('../utils/apiError');
const { computePriorityScore } = require('../services/priority.service');
const { autoTagsFromEmailAndNotes } = require('../services/tag.service');

function normalizeTags(tags) {
  const arr = Array.isArray(tags) ? tags : [];
  return arr
    .map((t) => String(t).trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 12);
}

function getPermissionForUser(contact, userId) {
  const ownerId = contact.owner ? String(contact.owner) : null;
  const uid = String(userId);
  if (ownerId === uid) return 'write';

  const shared = (contact.sharedWith || []).find((s) => String(s.userId) === uid);
  return shared?.permission || null;
}

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertValidContactId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid contact id');
  }
}

const contactCreateSchema = z.object({
  name: z.string().min(1).max(120).trim(),
  email: z.string().email().max(200).trim().toLowerCase(),
  phone: z.string().max(50).optional().or(z.literal('')).transform((v) => (v ? String(v).trim() : '')),
  tags: z.array(z.string().max(40)).optional(),
  notes: z.string().max(5000).optional().default(''),
  lastContacted: z
    .union([z.string().datetime().or(z.string()), z.date()])
    .optional()
    .nullable(),
});

const contactUpdateSchema = contactCreateSchema.partial();

const shareSchema = z.object({
  userId: z.string().min(1),
  permission: z.enum(['read', 'write']),
});

const reminderSchema = z.object({
  remindAt: z
    .union([z.string(), z.date()])
    .refine((v) => {
      const d = v instanceof Date ? v : new Date(v);
      return !Number.isNaN(d.getTime());
    }, 'Invalid remindAt'),
});

async function list(req, res) {
  const userId = req.user.id;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(50, Math.max(5, parseInt(req.query.limit || '10', 10)));
  const q = String(req.query.search || '').trim();

  const accessFilter = { $or: [{ owner: userId }, { 'sharedWith.userId': userId }] };
  let filter = accessFilter;
  if (q) {
    const safe = escapeRegex(q).slice(0, 80);
    const regex = new RegExp(safe, 'i');

    filter = {
      $and: [
        accessFilter,
        {
          $or: [
            { name: regex },
            { email: regex },
            { phone: regex },
            { notes: regex },
            { tags: regex }, // array field: matches if any element matches
          ],
        },
      ],
    };
  }

  const contacts = await Contact.find(filter)
    .sort({ priorityScore: -1, updatedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  const myContactsCount = await Contact.countDocuments(filter);

  const items = contacts.map((c) => ({
    ...c,
    myPermission: getPermissionForUser(c, userId),
  }));

  res.json({ items, page, limit, total: myContactsCount });
}

async function listShared(req, res) {
  const userId = req.user.id;
  const contacts = await Contact.find({
    'sharedWith.userId': userId,
    owner: { $ne: userId },
  })
    .sort({ priorityScore: -1, updatedAt: -1 })
    .lean();

  res.json({
    items: contacts.map((c) => ({
      ...c,
      myPermission: getPermissionForUser(c, userId),
    })),
  });
}

async function getById(req, res) {
  const { id } = req.params;
  const userId = req.user.id;

  assertValidContactId(id);
  const contact = await Contact.findById(id).lean();
  if (!contact) throw new ApiError(404, 'Contact not found');

  const permission = getPermissionForUser(contact, userId);
  if (!permission) throw new ApiError(403, 'Forbidden');

  res.json({ ...contact, myPermission: permission });
}

async function create(req, res) {
  const userId = req.user.id;
  const data = contactCreateSchema.parse(req.body);

  const autoTags = autoTagsFromEmailAndNotes({ email: data.email, notes: data.notes });
  const mergedTags = Array.from(new Set([...(data.tags || []), ...(autoTags || [])].map(String).map((t)=>String(t).toLowerCase())));

  const priorityScore = computePriorityScore({
    tags: normalizeTags(mergedTags),
    lastContacted: data.lastContacted ? new Date(data.lastContacted) : null,
  });

  const contact = await Contact.create({
    ...data,
    phone: data.phone ?? '',
    tags: normalizeTags(mergedTags),
    notes: data.notes || '',
    lastContacted: data.lastContacted ? new Date(data.lastContacted) : null,
    priorityScore,
    owner: userId,
    sharedWith: [],
  });

  res.status(201).json(contact);
}

async function update(req, res) {
  const { id } = req.params;
  const userId = req.user.id;
  const data = contactUpdateSchema.parse(req.body);

  assertValidContactId(id);
  const contact = await Contact.findById(id);
  if (!contact) throw new ApiError(404, 'Contact not found');

  const permission = getPermissionForUser(contact, userId);
  if (!permission) throw new ApiError(403, 'Forbidden');
  if (permission !== 'write') throw new ApiError(403, 'No write permission');

  const next = { ...data };
  if (next.phone === undefined) next.phone = contact.phone;
  if (next.notes === undefined) next.notes = contact.notes;
  if (next.email === undefined) next.email = contact.email;
  if (next.lastContacted !== undefined) {
    next.lastContacted = next.lastContacted ? new Date(next.lastContacted) : null;
  }

  const userProvidedTags = next.tags !== undefined ? normalizeTags(next.tags) : contact.tags || [];
  const autoTags = autoTagsFromEmailAndNotes({ email: next.email, notes: next.notes });
  const mergedTags = Array.from(new Set([...(userProvidedTags || []), ...(autoTags || [])].map(String))).slice(0, 12);

  Object.assign(contact, {
    ...next,
    tags: normalizeTags(mergedTags),
    priorityScore: computePriorityScore({
      tags: normalizeTags(mergedTags),
      lastContacted: next.lastContacted !== undefined ? next.lastContacted : contact.lastContacted,
    }),
  });

  await contact.save();
  res.json(contact);
}

async function remove(req, res) {
  const { id } = req.params;
  const userId = req.user.id;

  assertValidContactId(id);
  const contact = await Contact.findById(id);
  if (!contact) throw new ApiError(404, 'Contact not found');

  if (String(contact.owner) !== String(userId)) {
    throw new ApiError(403, 'Only owners can delete contacts');
  }

  await Contact.deleteOne({ _id: id });
  await Reminder.deleteMany({ contactId: id, userId });

  res.status(204).send();
}

async function share(req, res) {
  const { id } = req.params;
  const userId = req.user.id;
  const { userId: shareUserId, permission } = shareSchema.parse(req.body);

  assertValidContactId(id);
  if (!mongoose.Types.ObjectId.isValid(shareUserId)) {
    throw new ApiError(400, 'Invalid share user id');
  }
  if (String(shareUserId) === String(userId)) throw new ApiError(400, 'Cannot share with yourself');

  const contact = await Contact.findById(id);
  if (!contact) throw new ApiError(404, 'Contact not found');

  if (String(contact.owner) !== String(userId)) throw new ApiError(403, 'Only owner can share');

  const existsUser = await User.findById(shareUserId).select('_id');
  if (!existsUser) throw new ApiError(404, 'User not found');

  const idx = (contact.sharedWith || []).findIndex((s) => String(s.userId) === String(shareUserId));
  if (idx === -1) contact.sharedWith.push({ userId: shareUserId, permission });
  else contact.sharedWith[idx].permission = permission;

  await contact.save();
  res.json(contact);
}

async function setReminder(req, res) {
  const { id } = req.params;
  const userId = req.user.id;
  const { remindAt } = reminderSchema.parse(req.body);
  const remindDate = remindAt instanceof Date ? remindAt : new Date(remindAt);

  assertValidContactId(id);
  const contact = await Contact.findById(id).lean();
  if (!contact) throw new ApiError(404, 'Contact not found');

  const permission = getPermissionForUser(contact, userId);
  if (!permission) throw new ApiError(403, 'Forbidden');

  const status = remindDate <= new Date() ? 'due' : 'scheduled';
  const reminder = await Reminder.findOneAndUpdate(
    { userId, contactId: id },
    { $set: { remindAt: remindDate, status } },
    { upsert: true, new: true }
  );

  res.json(reminder);
}

module.exports = { list, listShared, getById, create, update, remove, share, setReminder };

