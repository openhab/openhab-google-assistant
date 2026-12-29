const Device = require('../../functions/devices/default.js');
const packageVersion = require('../../functions/package.json').version;

describe('Default Device', () => {
  const item = {
    type: 'Number',
    state: '50',
    name: 'DefaultDevice',
    label: 'Default Device',
    metadata: {
      ga: {
        value: '',
        config: {
          ackNeeded: true,
          checkState: true,
          inverted: true,
          pinNeeded: '1234',
          pinOnDisarmOnly: true,
          waitForStateChange: '5'
        }
      },
      synonyms: {
        value: 'Standard Device'
      }
    }
  };

  test('matchesItemType', () => {
    expect(Device.matchesItemType({ type: 'Number' })).toBe(true);
  });

  test('getConfig', () => {
    expect(Device.getConfig(item)).toStrictEqual({
      ackNeeded: true,
      checkState: true,
      inverted: true,
      pinNeeded: '1234',
      pinOnDisarmOnly: true,
      waitForStateChange: '5'
    });
  });

  test('getState', () => {
    expect(Device.getState(item)).toStrictEqual({});
  });

  test('getMetadata', () => {
    expect(Device.getMetadata(item)).toStrictEqual({
      attributes: {},
      customData: {
        ackNeeded: true,
        checkState: true,
        deviceType: 'DefaultDevice',
        inverted: true,
        itemType: 'Number',
        pinNeeded: '1234',
        pinOnDisarmOnly: true,
        waitForStateChange: 5
      },
      deviceInfo: {
        manufacturer: 'openHAB',
        model: 'Number:DefaultDevice',
        hwVersion: '3.0.0',
        swVersion: packageVersion
      },
      id: 'DefaultDevice',
      name: {
        defaultNames: ['Default Device'],
        name: 'Default Device',
        nicknames: ['Default Device', 'Standard Device']
      },
      roomHint: undefined,
      structureHint: undefined,
      traits: [],
      type: '',
      willReportState: false
    });
  });

  test('getMetadata legacy', () => {
    const metadata = Device.getMetadata({
      metadata: {
        ga: {
          config: {
            tfaAck: true,
            tfaPin: '1234'
          }
        }
      }
    });
    expect(metadata.customData.ackNeeded).toBe(true);
    expect(metadata.customData.pinNeeded).toBe('1234');
  });

  test('getMetadata no label fallback', () => {
    const metadata = Device.getMetadata({
      type: 'Number',
      state: '50',
      name: 'DefaultDevice'
    });
    expect(metadata.name.name).toBe('DefaultDevice');
  });

  test.each([
    [{ pinNeeded: 1234 }, '1234'],
    [{ tfaPin: 0 }, '0']
  ])('is kept as a string: %j', (config, expected) => {
    const metadata = Device.getMetadata({ name: 'Lock', metadata: { ga: { config } } });
    expect(metadata.customData.pinNeeded).toBe(expected);
  });

  test.each([
    ['true', true],
    ['false', undefined]
  ])('quoted inverted="%s" is read like the unquoted value', (inverted, expected) => {
    const metadata = Device.getMetadata({ name: 'Item', metadata: { ga: { config: { inverted } } } });
    expect(metadata.customData.inverted).toBe(expected);
  });

  test.each([
    'ackNeeded',
    'blocking',
    'checkState',
    'colorTemperatureInverted',
    'discreteOnly',
    'inverted',
    'isRechargeable',
    'ordered',
    'orderedInputs',
    'pinOnDisarmOnly',
    'queryOnly',
    'sceneReversible',
    'supportsContinuousRotation',
    'supportsDegrees',
    'tfaAck',
    'useFahrenheit'
  ])('quoted %s is read as a boolean', (option) => {
    const read = (value) => Device.getConfig({ metadata: { ga: { config: { [option]: value } } } })[option];

    expect(read('true')).toBe(true);
    expect(read('TRUE')).toBe(true);
    expect(read('false')).toBe(false);
    expect(read(true)).toBe(true);
    expect(read(false)).toBe(false);
  });

  test('other text is left alone, except for inverted', () => {
    const config = Device.getConfig({
      metadata: { ga: { config: { ackNeeded: 'yes', inverted: 'yes', name: 'true', pinNeeded: '1234' } } }
    });

    expect(config).toStrictEqual({ ackNeeded: 'yes', inverted: false, name: 'true', pinNeeded: '1234' });
  });
});
