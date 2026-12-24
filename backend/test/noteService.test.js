const { expect } = require('chai');
const sinon = require('sinon');
const noteRepository = require('../src/repositories/noteRepository');
const noteService = require('../src/services/noteService');

const rejects = async (promise, status) => {
  try {
    await promise;
  } catch (err) {
    expect(err.status).to.equal(status);
    return;
  }
  throw new Error('expected a rejection');
};

describe('noteService', () => {
  afterEach(() => sinon.restore());

  it('lists notes with a trimmed search and a whitelisted sort', async () => {
    const find = sinon.stub(noteRepository, 'findAllByUser').resolves([]);
    await noteService.list(1, { search: '  milk ', sort: 'drop table' });
    expect(find.firstCall.args).to.deep.equal([1, { search: 'milk', sort: 'newest' }]);
  });

  it('creates a note, trims the title and strips scripts', async () => {
    const create = sinon.stub(noteRepository, 'create').resolves(5);
    sinon.stub(noteRepository, 'findById').resolves({ id: 5 });
    await noteService.create(1, { title: '  Plan ', content: '<p>Hi</p><script>alert(1)</script>' });
    expect(create.firstCall.args[1]).to.deep.equal({ title: 'Plan', content: '<p>Hi</p>' });
  });

  it('rejects an empty or oversized title', async () => {
    await rejects(noteService.create(1, { title: '   ' }), 400);
    await rejects(noteService.create(1, { title: 'x'.repeat(201) }), 400);
  });

  it('throws 404 when a note is missing', async () => {
    sinon.stub(noteRepository, 'findById').resolves(null);
    await rejects(noteService.get(1, 9), 404);
    await rejects(noteService.update(1, 9, { title: 'A' }), 404);
  });

  it('updates an existing note', async () => {
    sinon.stub(noteRepository, 'findById').resolves({ id: 2, title: 'New' });
    const update = sinon.stub(noteRepository, 'update').resolves(true);
    const note = await noteService.update(1, 2, { title: 'New', content: '' });
    expect(update.calledOnce).to.equal(true);
    expect(note.title).to.equal('New');
  });

  it('removes a note or throws 404', async () => {
    const remove = sinon.stub(noteRepository, 'remove');
    remove.onFirstCall().resolves(true);
    remove.onSecondCall().resolves(false);
    await noteService.remove(1, 2);
    await rejects(noteService.remove(1, 3), 404);
  });

  it('exports notes without internal ids', async () => {
    sinon.stub(noteRepository, 'findAllByUser').resolves([{ id: 1, user_id: 1, title: 'A', content: 'b', created_at: 'd' }]);
    expect(await noteService.exportAll(1)).to.deep.equal([{ title: 'A', content: 'b', createdAt: 'd' }]);
  });

  it('imports valid notes and reports the skipped ones', async () => {
    const createMany = sinon.stub(noteRepository, 'createMany').resolves(2);
    const result = await noteService.importMany(1, [{ title: 'A', content: 'x' }, { title: ' ' }, null, { title: 'B' }]);
    expect(createMany.firstCall.args[1]).to.have.length(2);
    expect(result).to.deep.equal({ imported: 2, skipped: 2 });
  });

  it('rejects a bad import payload', async () => {
    await rejects(noteService.importMany(1, 'nope'), 400);
    await rejects(noteService.importMany(1, new Array(501).fill({ title: 'A' })), 400);
  });
});
