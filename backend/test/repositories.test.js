const { expect } = require('chai');
const sinon = require('sinon');
const db = require('../src/db');
const noteRepository = require('../src/repositories/noteRepository');
const userRepository = require('../src/repositories/userRepository');

describe('repositories', () => {
  afterEach(() => sinon.restore());

  describe('noteRepository', () => {
    it('scopes every list query to the user and adds search + sort', async () => {
      const query = sinon.stub(db, 'query').resolves([[{ id: 1 }]]);
      const rows = await noteRepository.findAllByUser(4, { search: 'milk', sort: 'title' });
      const [sql, params] = query.firstCall.args;
      expect(rows).to.have.length(1);
      expect(sql).to.include('WHERE user_id = ?').and.include('LIKE').and.include('ORDER BY title ASC');
      expect(params).to.deep.equal([4, '%milk%', '%milk%']);
    });

    it('falls back to newest-first ordering for unknown sorts', async () => {
      const query = sinon.stub(db, 'query').resolves([[]]);
      await noteRepository.findAllByUser(1, { sort: 'unknown' });
      expect(query.firstCall.args[0]).to.include('ORDER BY updated_at DESC');
    });

    it('finds one note or returns null', async () => {
      const query = sinon.stub(db, 'query');
      query.onFirstCall().resolves([[{ id: 2 }]]);
      query.onSecondCall().resolves([[]]);
      expect(await noteRepository.findById(2, 1)).to.deep.equal({ id: 2 });
      expect(await noteRepository.findById(3, 1)).to.equal(null);
    });

    it('creates, updates and removes', async () => {
      const query = sinon.stub(db, 'query');
      query.onCall(0).resolves([{ insertId: 11 }]);
      query.onCall(1).resolves([{ affectedRows: 1 }]);
      query.onCall(2).resolves([{ affectedRows: 0 }]);
      expect(await noteRepository.create(1, { title: 'A', content: 'b' })).to.equal(11);
      expect(await noteRepository.update(11, 1, { title: 'A', content: 'b' })).to.equal(true);
      expect(await noteRepository.remove(11, 1)).to.equal(false);
    });

    it('bulk inserts and skips empty lists', async () => {
      const query = sinon.stub(db, 'query').resolves([{ affectedRows: 2 }]);
      expect(await noteRepository.createMany(1, [])).to.equal(0);
      expect(query.called).to.equal(false);
      expect(await noteRepository.createMany(1, [{ title: 'A', content: '' }, { title: 'B', content: '' }])).to.equal(2);
    });
  });

  describe('userRepository', () => {
    it('finds by email and id, and creates users', async () => {
      const query = sinon.stub(db, 'query');
      query.onCall(0).resolves([[{ id: 1 }]]);
      query.onCall(1).resolves([[]]);
      query.onCall(2).resolves([{ insertId: 9 }]);
      expect(await userRepository.findByEmail('a@b.com')).to.deep.equal({ id: 1 });
      expect(await userRepository.findById(2)).to.equal(null);
      expect(await userRepository.create({ name: 'A', email: 'a@b.com', passwordHash: 'h' })).to.equal(9);
    });
  });
});
