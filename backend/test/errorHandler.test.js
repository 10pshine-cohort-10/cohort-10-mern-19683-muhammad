const { expect } = require('chai');
const sinon = require('sinon');
const { BadRequestError } = require('../src/errors');
const { errorHandler, notFound } = require('../src/middleware/errorHandler');

const makeRes = () => {
  const res = {};
  res.status = sinon.stub().returns(res);
  res.json = sinon.stub().returns(res);
  return res;
};

describe('errorHandler', () => {
  it('logs unexpected errors and hides their message', () => {
    const req = { log: { error: sinon.spy(), warn: sinon.spy() } };
    const res = makeRes();
    errorHandler(new Error('db password leaked'), req, res, () => {});
    expect(req.log.error.calledOnce).to.equal(true);
    expect(res.status.calledWith(500)).to.equal(true);
    expect(res.json.firstCall.args[0].error.message).to.not.include('leaked');
  });

  it('passes the message of client errors through', () => {
    const req = { log: { error: sinon.spy(), warn: sinon.spy() } };
    const res = makeRes();
    errorHandler(new BadRequestError('Enter your name.'), req, res, () => {});
    expect(req.log.warn.calledOnce).to.equal(true);
    expect(res.json.firstCall.args[0].error.message).to.equal('Enter your name.');
  });

  it('never logs or returns the text of a malformed JSON body', () => {
    const req = { log: { error: sinon.spy(), warn: sinon.spy() } };
    const res = makeRes();
    const parseError = Object.assign(new SyntaxError('Unexpected token in JSON: {"password":"secret123"'), { status: 400, type: 'entity.parse.failed' });
    errorHandler(parseError, req, res, () => {});
    expect(JSON.stringify(req.log.warn.firstCall.args)).to.not.include('secret123');
    expect(res.json.firstCall.args[0].error.message).to.equal('The request body is not valid JSON.');
  });

  it('uses a generic message for other client errors that are not ours', () => {
    const req = { log: { error: sinon.spy(), warn: sinon.spy() } };
    const res = makeRes();
    errorHandler(Object.assign(new Error('internal detail'), { status: 400 }), req, res, () => {});
    expect(res.json.firstCall.args[0].error.message).to.equal('The request could not be processed.');
  });

  it('notFound forwards a 404 error that names the route', () => {
    const next = sinon.spy();
    notFound({ method: 'GET', originalUrl: '/x' }, {}, next);
    expect(next.firstCall.args[0].status).to.equal(404);
    expect(next.firstCall.args[0].message).to.equal('GET /x does not exist.');
  });
});
