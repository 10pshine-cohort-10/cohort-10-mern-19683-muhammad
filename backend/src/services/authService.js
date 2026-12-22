const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const logger = require('../logger');
const userRepository = require('../repositories/userRepository');
const { BadRequestError, UnauthorizedError, ConflictError, NotFoundError } = require('../errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (err) {
    throw new UnauthorizedError('Your session has expired. Log in again.');
  }
}

async function signup({ name, email, password } = {}) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanName) throw new BadRequestError('Enter your name.');
  if (!EMAIL_RE.test(cleanEmail)) throw new BadRequestError('Enter a valid email.');
  if (!password || password.length < 6) {
    throw new BadRequestError('Use a password with at least 6 characters.');
  }
  if (await userRepository.findByEmail(cleanEmail)) {
    throw new ConflictError('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = await userRepository.create({ name: cleanName, email: cleanEmail, passwordHash });
  const user = { id, name: cleanName, email: cleanEmail };
  logger.info({ userId: id }, 'user signed up');
  return { user, token: signToken(user) };
}

async function login({ email, password } = {}) {
  const found = await userRepository.findByEmail((email || '').trim().toLowerCase());
  const valid = found && (await bcrypt.compare(password || '', found.password_hash));
  if (!valid) {
    logger.warn('failed login attempt');
    throw new UnauthorizedError('Email or password is incorrect.');
  }
  const user = { id: found.id, name: found.name, email: found.email };
  logger.info({ userId: user.id }, 'user logged in');
  return { user, token: signToken(user) };
}

async function getProfile(id) {
  const user = await userRepository.findById(id);
  if (!user) throw new NotFoundError('This account no longer exists.');
  return user;
}

module.exports = { signup, login, getProfile, signToken, verifyToken };