const { findDeviceType } = require('../../functions/deviceMatcher.js');

const member = (ga, type, state) => ({ name: ga, type, state, metadata: { ga: { value: ga } } });

// commands flip these values for inverted items, so the reported state has to flip too
describe('inverted devices report flipped states', () => {
  test.each([
    ['LIGHT', 'Dimmer', '50', [], 'on'],
    ['LIGHT', 'Color', '0,100,50', [], 'on'],
    ['FAN', 'Dimmer', '50', [], 'on'],
    ['FAN', 'Group', 'NULL', [member('fanPower', 'Switch', 'ON')], 'on'],
    ['AC_UNIT', 'Group', 'NULL', [member('fanPower', 'Switch', 'ON')], 'on'],
    [
      'SPECIALCOLORLIGHT',
      'Group',
      'NULL',
      [member('lightPower', 'Switch', 'ON'), member('lightColor', 'Color', 'NULL')],
      'on'
    ],
    [
      'SPECIALCOLORLIGHT',
      'Group',
      'NULL',
      [member('lightBrightness', 'Dimmer', '50'), member('lightColor', 'Color', 'NULL')],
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

  test('a fan group without fanPower keeps the on state derived from its speed', () => {
    const item = {
      type: 'Group',
      members: [member('fanSpeed', 'Dimmer', '50')],
      metadata: { ga: { value: 'FAN', config: { inverted: true } } }
    };

    expect(findDeviceType(item).getState(item).on).toBe(true);
  });
});
