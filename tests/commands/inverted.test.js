const BrightnessAbsolute = require('../../functions/commands/brightnessabsolute.js');
const OnOff = require('../../functions/commands/onoff.js');
const SetFanSpeed = require('../../functions/commands/setfanspeed.js');

const device = (deviceType, itemType) => ({ customData: { deviceType, itemType, inverted: true } });

describe('inverted percentages in commands', () => {
  test('a Color item ignores inverted for on/off', () => {
    expect(OnOff.convertParamsToValue({ on: true }, {}, device('ColorLight'))).toBe('ON');
  });

  test.each([
    ['DimmableLight', '20'],
    ['SpecialColorLight', '80'],
    ['ColorLight', '80']
  ])('%s gets %s for 80% brightness', (type, value) => {
    expect(BrightnessAbsolute.convertParamsToValue({ brightness: 80 }, {}, device(type))).toBe(value);
  });

  test.each([
    ['Fan', { fanSpeedPercent: 80 }, '20'],
    ['Fan', { fanSpeedPercent: 100 }, '0'],
    ['Fan', { fanSpeed: '50' }, '50'],
    ['Humidifier', { fanSpeedPercent: 80 }, '80'],
    ['ACUnit', { fanSpeedPercent: 80 }, '80', 'Group']
  ])('%s fan speed %j sends %s', (type, params, value, itemType = 'Dimmer') => {
    expect(SetFanSpeed.convertParamsToValue(params, {}, device(type, itemType))).toBe(value);
  });
});
