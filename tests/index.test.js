const OpenHAB = require('../functions/openhab.js');
const { openhabGoogleAssistant } = require('../functions/index.js');

describe('index', () => {
  test('every request gets its own token holder', async () => {
    const handlers = [];
    const onSync = jest.spyOn(OpenHAB.prototype, 'onSync').mockImplementation(function () {
      handlers.push(this._apiHandler);
      return Promise.resolve({ requestId: '1', payload: { devices: [] } });
    });
    const body = { requestId: '1', inputs: [{ intent: 'action.devices.SYNC' }] };

    await openhabGoogleAssistant(body, {});
    await openhabGoogleAssistant(body, {});

    expect(handlers).toHaveLength(2);
    expect(handlers[0]).not.toBe(handlers[1]);
    onSync.mockRestore();
  });
});
