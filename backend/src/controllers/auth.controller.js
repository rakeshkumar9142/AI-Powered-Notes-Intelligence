const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const { ApiError } = require('../utils/apiError');
const { env } = require('../config/env');

const registerSchema = z.object({
  name: z.string().min(1).max(80).trim(),
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(8).max(200),
});

const loginSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(1).max(200),
});

async function register(req, res) {
  const { name, email, password } = registerSchema.parse(req.body);

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'Email already in use');

  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const user = await User.create({ name, email, passwordHash });
  const token = jwt.sign({ sub: String(user._id), role: user.role, email: user.email }, env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.status(201).json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
}

async function login(req, res) {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw new ApiError(401, 'Invalid email or password');

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new ApiError(401, 'Invalid email or password');

  const token = jwt.sign({ sub: String(user._id), role: user.role, email: user.email }, env.JWT_SECRET, {
    expiresIn: '7d',
  });

  res.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
}

async function me(req, res) {
  const user = await User.findById(req.user.id).lean();
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
}

module.exports = { register, login, me };

