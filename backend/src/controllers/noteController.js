const noteService = require('../services/noteService');
const realtime = require('../realtime');
const { asyncHandler } = require('../utils');
const { BadRequestError } = require('../errors');

const parseId = (value) => {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id < 1) throw new BadRequestError('The note id must be a positive number.');
  return id;
};

const notify = (req, type, id) => {
  req.log.info({ userId: req.user.id, noteId: id, type }, `note ${type}`);
  realtime.emit(req.user.id, 'notes:changed', { type, id });
};

exports.list = asyncHandler(async (req, res) => {
  res.json({ notes: await noteService.list(req.user.id, req.query) });
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ note: await noteService.get(req.user.id, parseId(req.params.id)) });
});

exports.create = asyncHandler(async (req, res) => {
  const note = await noteService.create(req.user.id, req.body);
  notify(req, 'created', note.id);
  res.status(201).json({ note });
});

exports.update = asyncHandler(async (req, res) => {
  const note = await noteService.update(req.user.id, parseId(req.params.id), req.body);
  notify(req, 'updated', note.id);
  res.json({ note });
});

exports.remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await noteService.remove(req.user.id, id);
  notify(req, 'deleted', id);
  res.status(204).end();
});

exports.exportNotes = asyncHandler(async (req, res) => {
  const notes = await noteService.exportAll(req.user.id);
  req.log.info({ userId: req.user.id, count: notes.length }, 'notes exported');
  res.json({ notes });
});

exports.importNotes = asyncHandler(async (req, res) => {
  const result = await noteService.importMany(req.user.id, req.body && req.body.notes);
  notify(req, 'imported');
  res.status(201).json(result);
});
