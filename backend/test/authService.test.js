const { expect } = require('chai');
const sinon = require('sinon');
const bcrypt = require('bcryptjs');
const userRepository = require('../src/repositories/userRepository');
const authService = require('../src/services/authService');

const rejects = async (promise, status, message) => {
  try {
    await promise;
  } catch (err) {
    expect(err.status).to.equal(status);
    if (message) expect(err.message).to.equal(message);
    return;
  }
  throw new Error('expected a rejection');
};

describe('authService', () => {
  afterEach(() => sinon.restore());

  describe('signup', () => {
    it('creates a user, hashes the password and returns a token', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);
      const create = sinon.stub(userRepository, 'create').resolves(7);
      const result = await authService.signup({ name: ' Sara ', email: 'SARA@Mail.com', password: 'password123' });
      expect(result.user).to.deep.equal({ id: 7, name: 'Sara', email: 'sara@mail.com' });
      expect(authService.verifyToken(result.token).id).to.equal(7);
      expect(create.firstCall.args[0].passwordHash).to.not.equal('password123');
    });

    it('rejects a duplicate email with 409', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves({ id: 1 });
      await rejects(authService.signup({ name: 'A', email: 'a@b.com', password: 'password123' }), 409);
    });

    it('rejects invalid input with 400', async () => {
      await rejects(authService.signup({ email: 'a@b.com', password: 'password123' }), 400, 'Enter your name.');
      await rejects(authService.signup({ name: 'A', email: 'nope', password: 'password123' }), 400, 'Enter a valid email.');
      await rejects(authService.signup({ name: 'A', email: 'a@b.com', password: 'short' }), 400);
    });
  });

  describe('input checks', () => {
    it('rejects credentials that are not text with 400 instead of crashing', async () => {
      await rejects(authService.signup({ name: 123, email: 'a@b.com', password: 'password123' }), 400, 'Name must be text.');
      await rejects(authService.signup({ name: 'A', email: ['a@b.com'], password: 'password123' }), 400, 'Email must be text.');
      await rejects(authService.signup({ name: 'A', email: 'a@b.com', password: { x: 1 } }), 400, 'Password must be text.');
      await rejects(authService.login({ email: 123, password: 'password123' }), 400, 'Email must be text.');
      await rejects(authService.login({ email: 'a@b.com', password: 42 }), 400, 'Password must be text.');
    });

    it('rejects a name or email longer than the database columns', async () => {
      await rejects(authService.signup({ name: 'n'.repeat(101), email: 'a@b.com', password: 'password123' }), 400);
      await rejects(authService.signup({ name: 'A', email: `${'e'.repeat(250)}@b.com`, password: 'password123' }), 400);
    });

    it('turns a duplicate insert (two signups at once) into 409 and keeps other errors', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);
      const create = sinon.stub(userRepository, 'create');
      create.onFirstCall().rejects(Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }));
      create.onSecondCall().rejects(Object.assign(new Error('connection lost'), { code: 'ECONNRESET' }));
      await rejects(authService.signup({ name: 'A', email: 'a@b.com', password: 'password123' }), 409);
      try {
        await authService.signup({ name: 'A', email: 'a@b.com', password: 'password123' });
        throw new Error('expected a rejection');
      } catch (err) {
        expect(err.code).to.equal('ECONNRESET');
      }
    });
  });

  describe('login', () => {
    it('returns the user and a token for valid credentials', async () => {
      const hash = await bcrypt.hash('password123', 4);
      sinon.stub(userRepository, 'findByEmail').resolves({ id: 3, name: 'Sara', email: 'a@b.com', password_hash: hash });
      const result = await authService.login({ email: 'a@b.com', password: 'password123' });
      expect(result.user).to.deep.equal({ id: 3, name: 'Sara', email: 'a@b.com' });
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
      const hash = await bcrypt.hash('password123', 4);
      const find = sinon.stub(userRepository, 'findByEmail');
      find.onFirstCall().resolves({ id: 3, password_hash: hash });
      find.onSecondCall().resolves(null);
      const messages = [];
      for (const password of ['wrong-password', 'password123']) {
        try {
          await authService.login({ email: 'a@b.com', password });
        } catch (err) {
          expect(err.status).to.equal(401);
          messages.push(err.message);
        }
      }
      expect(messages).to.have.length(2);
      expect(messages[0]).to.equal(messages[1]);
    });
  });

  describe('verifyToken and getProfile', () => {
    it('throws 401 for a bad token', () => {
      expect(() => authService.verifyToken('garbage')).to.throw().with.property('status', 401);
    });

    it('returns a profile or throws 404', async () => {
      const find = sinon.stub(userRepository, 'findById');
      find.onFirstCall().resolves({ id: 1, name: 'A' });
      find.onSecondCall().resolves(null);
      expect((await authService.getProfile(1)).name).to.equal('A');
      await rejects(authService.getProfile(2), 404);
    });
  });
});
