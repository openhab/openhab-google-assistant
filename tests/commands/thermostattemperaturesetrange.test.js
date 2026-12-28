const Command = require('../../functions/commands/thermostattemperaturesetrange.js');

const HIGH = 'thermostatTemperatureSetpointHigh';
const LOW = 'thermostatTemperatureSetpointLow';
const range = (low, high) => ({ [HIGH]: high, [LOW]: low });
const member = (name, ga, state) => ({ name, type: 'Number', state, metadata: { ga: { value: ga } } });
const thermostat = (config = {}) => ({
  name: 'Thermostat',
  type: 'Group',
  metadata: { ga: { value: 'THERMOSTAT', config } },
  members: [member('High', HIGH, '24'), member('Low', LOW, '22')]
});
const device = { id: 'Thermostat', customData: { members: { [HIGH]: 'High', [LOW]: 'Low' } } };

describe('ThermostatTemperatureSetRange Command', () => {
  test('validateParams', () => {
    expect(Command.validateParams({})).toBe(false);
    expect(Command.validateParams({ [HIGH]: 20 })).toBe(false);
    expect(Command.validateParams(range(18, 20))).toBe(true);
  });

  test.each([
    [range(20, 20), {}, 'lockedToRange'],
    [range(20, 20.3), {}, 'rangeTooClose'],
    [range(8, 20), { thermostatTemperatureRange: '10,30' }, 'valueOutOfRange'],
    [range(20, 35), { thermostatTemperatureRange: '10,30' }, 'valueOutOfRange']
  ])('validateRange rejects %j', (params, config, errorCode) => {
    expect(() => Command.validateRange(params, thermostat(config))).toThrow(expect.objectContaining({ errorCode }));
  });

  test('getWrites converts to Fahrenheit', () => {
    expect(Command.getWrites(device, range(18, 20), thermostat({ useFahrenheit: true }))).toStrictEqual([
      ['High', '68'],
      ['Low', '64']
    ]);
  });

  const fahrenheit = (low, high) => {
    const item = thermostat({ useFahrenheit: true });
    item.members = [member('High', HIGH, high), member('Low', LOW, low)];
    return item;
  };

  test('getWrites rejects a range that rounds to one Fahrenheit value', () => {
    expect(() => Command.getWrites(device, range(20.3, 20.8), fahrenheit('60', '75'))).toThrow('too close');
  });

  test('getWrites orders by the rounded values, so they never meet in between', () => {
    expect(Command.getWrites(device, range(18, 20.2), fahrenheit('68', '75'))).toStrictEqual([
      ['Low', '64'],
      ['High', '68']
    ]);
  });

  test('getWrites requires both members', () => {
    expect(() => Command.getWrites({ id: 'Thermostat' }, range(18, 20), thermostat())).toThrow('member configured');
  });

  test('execute returns both new values', async () => {
    const apiHandler = { getItem: () => Promise.resolve(thermostat()), sendCommand: () => Promise.resolve() };

    const [response] = await Command.execute(apiHandler, [device], range(18, 20));

    expect(response).toStrictEqual({
      ids: ['Thermostat'],
      status: 'SUCCESS',
      states: { ...range(18, 20), online: true }
    });
  });

  test('execute writes nothing without the acknowledgement', async () => {
    const sendCommand = jest.fn();
    const apiHandler = { getItem: () => Promise.resolve(thermostat()), sendCommand };
    const protectedDevice = { ...device, customData: { ...device.customData, ackNeeded: true } };

    const [response] = await Command.execute(apiHandler, [protectedDevice], range(18, 20));

    expect(response.challengeNeeded).toStrictEqual({ type: 'ackNeeded' });
    expect(sendCommand).not.toHaveBeenCalled();
  });
});
