const { DEVICE_REGISTRY } = require('../../functions/deviceRegistry.js');
const SecuritySystem = require('../../functions/devices/securitysystem.js');
const Speaker = require('../../functions/devices/speaker.js');

const item = (config, members = []) => ({
  name: 'Item',
  type: 'Group',
  state: '1',
  members,
  metadata: { ga: { value: 'x', config } }
});

describe('device settings', () => {
  test('arm levels without a synonym use the level name', () => {
    const levels = SecuritySystem.getAttributes(item({ armLevels: 'L1,L2=Two,' })).availableArmLevels.levels;

    expect(levels.map((level) => [level.level_name, level.level_values[0].level_synonym])).toStrictEqual([
      ['L1', ['L1']],
      ['L2', ['Two']]
    ]);
  });

  test('volume settings that are not numbers fall back to the default', () => {
    const attributes = Speaker.getAttributes(item({ volumeMaxLevel: 'abc', levelStepSize: 'abc' }));

    expect(attributes).toStrictEqual({ volumeMaxLevel: 100, volumeCanMuteAndUnmute: false });
  });

  test.each([true, 5])('no device crashes on a setting of %s', (value) => {
    const settings = [
      'armLevels',
      'availableApplications',
      'availableChannels',
      'availableInputs',
      'colorTemperatureRange',
      'colorUnit',
      'fanModeName',
      'fanModeSettings',
      'fanSpeeds',
      'humidityRange',
      'mode',
      'protocols',
      'rotationDegreesRange',
      'settings',
      'states',
      'temperatureRange',
      'thermostatModes',
      'thermostatTemperatureRange',
      'transportControlSupportedCommands'
    ];
    const config = Object.fromEntries(settings.map((setting) => [setting, value]));

    DEVICE_REGISTRY.forEach((Device) => {
      const members = Device.supportedMembers.map((member) => ({
        name: member.name,
        type: member.types[0],
        state: '1',
        metadata: { ga: { value: member.name } }
      }));
      const device = { ...item({ ...config, sensorName: 's', valueUnit: 'u' }, members) };
      device.type = Device.requiredItemTypes[0] || 'Switch';

      expect(() => [Device.getMetadata(device), Device.getState(device)]).not.toThrow();
    });
  });
});

const DynamicModes = DEVICE_REGISTRY.find((Device) => Device.name === 'DynamicModesLight');

test.each(['', '   ', ',,'])('dynamic modes settings "%s" do not advertise a modes device', (state) => {
  const device = item({ mode: 'preset' }, [
    { name: 'Settings', type: 'String', state, metadata: { ga: { value: 'modesSettings' } } }
  ]);

  expect(DynamicModes.getAttributes(device)).toStrictEqual({});
});
