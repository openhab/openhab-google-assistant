const { findDeviceType } = require('../../functions/deviceMatcher.js');

const member = (ga, type, state) => ({ name: ga, type, state, metadata: { ga: { value: ga } } });

// commands flip these values for inverted items, so the reported state has to flip too
describe('inverted devices report flipped states', () => {
  test.each([
    ['LIGHT', 'Dimmer', '100', [], 'on'],
    ['FAN', 'Dimmer', '100', [], 'on'],
    ['FAN', 'Group', 'NULL', [member('fanPower', 'Switch', 'ON')], 'on'],
    ['AC_UNIT', 'Group', 'NULL', [member('fanPower', 'Switch', 'ON')], 'on'],
    [
      'SPECIALCOLORLIGHT',
      'Group',
      'NULL',
      [member('lightPower', 'Switch', 'ON'), member('lightColor', 'Color', 'NULL')],
      'on'
    ],
    ['TV', 'Group', 'NULL', [member('tvPower', 'Switch', 'ON')], 'on'],
    ['TV', 'Group', 'NULL', [member('tvMute', 'Switch', 'ON')], 'isMuted'],
    ['CHARGER', 'Group', 'NULL', [member('chargerCharging', 'Switch', 'ON')], 'isCharging']
  ])('%s %s', (ga, type, state, members, key) => {
    const item = (inverted) => ({ type, state, members, metadata: { ga: { value: ga, config: { inverted } } } });
    const read = (inverted) => findDeviceType(item(inverted)).getState(item(inverted))[key];

    expect(read(false)).toBe(true);
    expect(read(true)).toBe(false);
  });

  test.each([
    ['LIGHT', 'Dimmer', '20', [], 'brightness', 80],
    ['FAN', 'Dimmer', '20', [], 'currentFanSpeedPercent', 80],
    ['LIGHT', 'Color', '0,100,50', [], 'on', true],
    ['FAN', 'Group', 'NULL', [member('fanSpeed', 'Dimmer', '20')], 'currentFanSpeedPercent', 20],
    [
      'SPECIALCOLORLIGHT',
      'Group',
      'NULL',
      [member('lightBrightness', 'Dimmer', '20'), member('lightColor', 'Color', 'NULL')],
      'brightness',
      20
    ]
  ])('%s %s inverts single Dimmer and Number items only', (ga, type, state, members, key, percent) => {
    const item = { type, state, members, metadata: { ga: { value: ga, config: { inverted: true } } } };

    expect(findDeviceType(item).getState(item)[key]).toBe(percent);
  });

  test('a special color light without lightPower ignores inverted', () => {
    const item = {
      type: 'Group',
      metadata: { ga: { value: 'SPECIALCOLORLIGHT', config: { inverted: true } } },
      members: [member('lightBrightness', 'Dimmer', '80'), member('lightColor', 'Color', 'NULL')]
    };

    expect(findDeviceType(item).getState(item)).toMatchObject({ on: true, brightness: 80 });
  });
});
