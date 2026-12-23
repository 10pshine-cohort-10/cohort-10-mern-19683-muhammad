const { expect } = require('chai');
const { diagnose, explain } = require('../scripts/checkSetup');

const fakeConn = (schema, { uniqueEmail = true } = {}) => ({
  async query(sql, params) {
    if (sql.includes('information_schema.tables')) return [Object.keys(schema).map((name) => ({ name }))];
    if (sql.includes('information_schema.statistics')) return [uniqueEmail ? [{ name: 'email' }] : []];
    return [(schema[params[1]] || []).map((name) => ({ name }))];
  },
});

describe('setup checker', () => {
  const good = {
    users: ['id', 'name', 'email', 'password_hash', 'created_at'],
    notes: ['id', 'user_id', 'title', 'content', 'created_at', 'updated_at'],
  };

  it('reports no problems for the correct schema', async () => {
    expect(await diagnose(fakeConn(good), 'notes_app')).to.deep.equal([]);
  });

  it('spots a users table without a unique email index', async () => {
    const problems = await diagnose(fakeConn(good, { uniqueEmail: false }), 'notes_app');
    expect(problems).to.have.length(1);
    expect(problems[0]).to.include('UNIQUE index on email');
  });

  it('does not look for the index when the users table is missing', async () => {
    const problems = await diagnose(fakeConn({ notes: good.notes }, { uniqueEmail: false }), 'notes_app');
    expect(problems).to.have.length(1);
    expect(problems[0]).to.include('"users" is missing');
  });

  it('spots the pass_hash column mistake', async () => {
    const problems = await diagnose(fakeConn({ ...good, users: ['id', 'name', 'email', 'pass_hash', 'created_at'] }), 'notes_app');
    expect(problems).to.have.length(1);
    expect(problems[0]).to.include('password_hash');
  });

  it('spots a missing table', async () => {
    const problems = await diagnose(fakeConn({ users: good.users }), 'notes_app');
    expect(problems[0]).to.include('"notes" is missing');
  });

  it('explains common connection errors in plain language', () => {
    expect(explain({ code: 'ECONNREFUSED' })).to.include('not running');
    expect(explain({ code: 'ER_ACCESS_DENIED_ERROR' })).to.include('DB_PASSWORD');
    expect(explain({ code: 'ER_BAD_DB_ERROR' })).to.include('schema.sql');
  });
});
