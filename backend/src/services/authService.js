const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const logger = require('../logger');
const userRepository = require('../repositories/userRepository');
const { BadRequestError, UnauthorizedError, ConflictError, NotFoundError } = require('../errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100; // users.name is VARCHAR(100)
const MAX_EMAIL = 255; // users.email is VARCHAR(255)

// A missing value counts as empty text. Anything else that is not a string is a client error, not a crash.
function asText(value, label) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new BadRequestError(`${label} must be text.`);
  return value;
}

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
  const cleanName = asText(name, 'Name').trim();
  const cleanEmail = asText(email, 'Email').trim().toLowerCase();
  const plainPassword = asText(password, 'Password');
  if (!cleanName) throw new BadRequestError('Enter your name.');
  if (cleanName.length > MAX_NAME) throw new BadRequestError(`Use at most ${MAX_NAME} characters for your name.`);
  if (!EMAIL_RE.test(cleanEmail)) throw new BadRequestError('Enter a valid email.');
  if (cleanEmail.length > MAX_EMAIL) throw new BadRequestError(`Use at most ${MAX_EMAIL} characters for your email.`);
  if (plainPassword.length < 6) {
    throw new BadRequestError('Use a password with at least 6 characters.');
  }
  if (await userRepository.findByEmail(cleanEmail)) {
    throw new ConflictError('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(plainPassword, 10);
  let id;
  try {
    id = await userRepository.create({ name: cleanName, email: cleanEmail, passwordHash });
  } catch (err) {
    // Two signups can pass the lookup above at the same time. The unique index then rejects the second one.
    if (err.code === 'ER_DUP_ENTRY') throw new ConflictError('An account with this email already exists.');
    throw err;
  }
  const user = { id, name: cleanName, email: cleanEmail };
  logger.info({ userId: id }, 'user signed up');
  return { user, token: signToken(user) };
}

async function login({ email, password } = {}) {
  const cleanEmail = asText(email, 'Email').trim().toLowerCase();
  const plainPassword = asText(password, 'Password');
  const found = await userRepository.findByEmail(cleanEmail);
  const valid = found && (await bcrypt.compare(plainPassword, found.password_hash));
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