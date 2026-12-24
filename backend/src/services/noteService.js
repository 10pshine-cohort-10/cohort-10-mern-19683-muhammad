const sanitizeHtml = require('sanitize-html');
const noteRepository = require('../repositories/noteRepository');
const { BadRequestError, NotFoundError } = require('../errors');

const MAX_IMPORT = 500;
const ALLOWED_SORTS = ['newest', 'oldest', 'title'];

const cleanContent = (content) =>
  sanitizeHtml(typeof content === 'string' ? content : '', {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['h1', 'h2', 'h3', 'u', 's', 'span']),
    allowedAttributes: { a: ['href', 'target', 'rel'], '*': ['class'] },
  });

function validate({ title, content } = {}) {
  const cleanTitle = (title || '').trim();
  if (!cleanTitle) throw new BadRequestError('Give your note a title.');
  if (cleanTitle.length > 200) throw new BadRequestError('Keep the title under 200 characters.');
  return { title: cleanTitle, content: cleanContent(content) };
}

async function list(userId, { search, sort } = {}) {
  return noteRepository.findAllByUser(userId, {
    search: (search || '').trim() || undefined,
    sort: ALLOWED_SORTS.includes(sort) ? sort : 'newest',
  });
}

async function get(userId, id) {
  const note = await noteRepository.findById(id, userId);
  if (!note) throw new NotFoundError('That note was not found.');
  return note;
}

async function create(userId, input) {
  const id = await noteRepository.create(userId, validate(input));
  return get(userId, id);
}

async function update(userId, id, input) {
  const data = validate(input);
  await get(userId, id); // 404 when the note is missing or belongs to someone else
  await noteRepository.update(id, userId, data);
  return get(userId, id);
}

async function remove(userId, id) {
  if (!(await noteRepository.remove(id, userId))) throw new NotFoundError('That note was not found.');
}

async function exportAll(userId) {
  const notes = await noteRepository.findAllByUser(userId, { sort: 'oldest' });
  return notes.map(({ title, content, created_at: createdAt }) => ({ title, content, createdAt }));
}

async function importMany(userId, notes) {
  if (!Array.isArray(notes)) throw new BadRequestError('The import file must contain a list of notes.');
  if (notes.length > MAX_IMPORT) throw new BadRequestError(`Import up to ${MAX_IMPORT} notes at a time.`);
  const valid = notes
    .filter((n) => n && typeof n.title === 'string' && n.title.trim())
    .map((n) => ({ title: n.title.trim().slice(0, 200), content: cleanContent(n.content) }));
  const imported = await noteRepository.createMany(userId, valid);
  return { imported, skipped: notes.length - valid.length };
}

module.exports = { list, get, create, update, remove, exportAll, importMany };
