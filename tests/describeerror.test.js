const { describeError } = require('../functions/utilities.js');

describe('describeError', () => {
  test('names a system error without quoting its message', () => {
    const error = new TypeError('"Bearer secret" is an invalid header value', { cause: { code: 'ENOTFOUND' } });

    expect(describeError(error)).toBe('{"name":"TypeError","code":"ENOTFOUND"}');
  });

  test('keeps only allowlisted fields of a plain object', () => {
    const error = { statusCode: 401, message: 'secret', headers: { Authorization: 'Bearer secret' } };

    expect(describeError(error)).toBe('{"statusCode":401}');
  });

  test('copes with a missing error', () => {
    expect(describeError(null)).toBe('{}');
  });
});
