const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const app = require('../src/app');
const authService = require('../src/services/authService');
const noteService = require('../src/services/noteService');
const realtime = require('../src/realtime');
const { NotFoundError } = require('../src/errors');

describe('API (routes + controllers)', () => {
  const auth = () => ({ Authorization: `Bearer ${authService.signToken({ id: 1 })}` });

  beforeEach(() => sinon.stub(realtime, 'emit'));
  afterEach(() => sinon.restore());

  it('rejects notes requests without a valid token', async () => {
    await request(app).get('/api/notes').expect(401);
    await request(app).get('/api/notes').set('Authorization', 'Bearer nope').expect(401);
  });

  it("lists the signed-in user's notes", async () => {
    const list = sinon.stub(noteService, 'list').resolves([{ id: 1, title: 'A' }]);
    const res = await request(app).get('/api/notes?search=a&sort=title').set(auth()).expect(200);
    expect(res.body.notes).to.have.length(1);
    expect(list.firstCall.args).to.deep.equal([1, { search: 'a', sort: 'title' }]);
  });

  it('creates a note and emits a real-time event', async () => {
    sinon.stub(noteService, 'create').resolves({ id: 8, title: 'A' });
    const res = await request(app).post('/api/notes').set(auth()).send({ title: 'A' }).expect(201);
    expect(res.body.note.id).to.equal(8);
    expect(realtime.emit.calledWith(1, 'notes:changed', { type: 'created', id: 8 })).to.equal(true);
  });

  it('updates and deletes a note', async () => {
    sinon.stub(noteService, 'update').resolves({ id: 2, title: 'B' });
    sinon.stub(noteService, 'remove').resolves();
    await request(app).put('/api/notes/2').set(auth()).send({ title: 'B' }).expect(200);
    await request(app).delete('/api/notes/2').set(auth()).expect(204);
  });

  it('returns a 404 JSON error for a missing note and 400 for a bad id', async () => {
    sinon.stub(noteService, 'get').rejects(new NotFoundError('That note was not found.'));
    const res = await request(app).get('/api/notes/5').set(auth()).expect(404);
    expect(res.body.error.message).to.equal('That note was not found.');
    await request(app).get('/api/notes/abc').set(auth()).expect(400);
  });

  it('serves export before :id and accepts imports', async () => {
    sinon.stub(noteService, 'exportAll').resolves([{ title: 'A' }]);
    const importMany = sinon.stub(noteService, 'importMany').resolves({ imported: 1, skipped: 0 });
    const exported = await request(app).get('/api/notes/export').set(auth()).expect(200);
    expect(exported.body.notes).to.have.length(1);
    await request(app).post('/api/notes/import').set(auth()).send({ notes: [{ title: 'A' }] }).expect(201);
    expect(importMany.calledOnce).to.equal(true);
  });

  it('hides internal error details behind a 500', async () => {
    sinon.stub(noteService, 'list').rejects(new Error('ER_ACCESS_DENIED secret'));
    const res = await request(app).get('/api/notes').set(auth()).expect(500);
    expect(res.body.error.message).to.not.include('secret');
  });

  it('signs up, logs in and returns the profile', async () => {
    sinon.stub(authService, 'signup').resolves({ user: { id: 1 }, token: 't' });
    sinon.stub(authService, 'login').resolves({ user: { id: 1 }, token: 't' });
    sinon.stub(authService, 'getProfile').resolves({ id: 1, name: 'Sara' });
    await request(app).post('/api/auth/signup').send({}).expect(201);
    await request(app).post('/api/auth/login').send({}).expect(200);
    const res = await request(app).get('/api/users/me').set(auth()).expect(200);
    expect(res.body.user.name).to.equal('Sara');
  });

  it('answers health checks, unknown routes and malformed JSON', async () => {
    await request(app).get('/health').expect(200);
    await request(app).get('/nope').expect(404);
    await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad').expect(400);
  });
});
