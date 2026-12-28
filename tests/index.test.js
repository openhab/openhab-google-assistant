const OpenHAB = require('../functions/openhab.js');
const { openhabGoogleAssistant } = require('../functions/index.js');

const createResponse = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });

const call = async (intent) => {
  const response = createResponse();
  const body = { requestId: '1', inputs: [{ intent }] };
  await openhabGoogleAssistant({ body, headers: { authorization: 'Bearer token' } }, response);
  return { status: response.status.mock.calls[0][0], body: response.json.mock.calls[0][0] };
};

const rejected = { status: 500, body: { error: 'internal error' } };

describe('index', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test.each([
    ['action.devices.SYNC', 'onSync'],
    ['action.devices.QUERY', 'onQuery'],
    ['action.devices.EXECUTE', 'onExecute'],
    ['action.devices.DISCONNECT', 'onDisconnect']
  ])('%s is answered by %s', async (intent, method) => {
    const handler = jest.spyOn(OpenHAB.prototype, method).mockReturnValue({ handledBy: method });

    expect(await call(intent)).toStrictEqual({ status: 200, body: { handledBy: method } });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test.each(['action.devices.UNKNOWN', 'toString', undefined])('intent %s is rejected', async (intent) => {
    expect(await call(intent)).toStrictEqual(rejected);
  });

  test('a request without a body is rejected', async () => {
    const response = createResponse();

    await openhabGoogleAssistant({ headers: {} }, response);

    expect(response.status).toHaveBeenCalledWith(500);
  });

  test('a failing handler does not leak its error message', async () => {
    jest.spyOn(OpenHAB.prototype, 'onSync').mockRejectedValue(new Error('secret'));

    expect(await call('action.devices.SYNC')).toStrictEqual(rejected);
  });

  test('every request gets its own token holder', async () => {
    const handlers = [];
    jest.spyOn(OpenHAB.prototype, 'onSync').mockImplementation(function () {
      handlers.push(this._apiHandler);
      return Promise.resolve({});
    });

    await call('action.devices.SYNC');
    await call('action.devices.SYNC');

    expect(handlers[0]).not.toBe(handlers[1]);
  });
});
