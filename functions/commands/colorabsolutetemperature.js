const DefaultCommand = require('./default.js');
const { convertMired, convertRgbToHsv, convertKelvinToRgb } = require('../utilities.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class ColorAbsoluteTemperature extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.ColorAbsolute';
  }

  static validateParams(params) {
    return (
      'color' in params &&
      typeof params.color === 'object' &&
      'temperature' in params.color &&
      typeof params.color.temperature === 'number'
    );
  }

  static requiresItem(device) {
    return this.getDeviceType(device) !== 'SpecialColorLight';
  }

  static getItemName(device) {
    if (this.getDeviceType(device) === 'SpecialColorLight') {
      const members = this.getMembers(device);
      if ('lightColorTemperature' in members) {
        return members.lightColorTemperature;
      }
      throw new GoogleAssistantError(
        ERROR_CODES.NOT_SUPPORTED,
        'SpecialColorLight has no lightColorTemperature member configured'
      );
    }
    return device.id;
  }

  static convertParamsToValue(params, item, device) {
    if (this.getDeviceType(device) === 'SpecialColorLight') {
      try {
        const customData = device.customData || {};
        const colorUnit = customData.colorUnit;
        if (colorUnit === 'kelvin') {
          return params.color.temperature.toString();
        }
        if (colorUnit === 'mired') {
          return convertMired(params.color.temperature).toString();
        }
        const { temperatureMinK, temperatureMaxK } = customData.colorTemperatureRange;
        let percent = ((params.color.temperature - temperatureMinK) / (temperatureMaxK - temperatureMinK)) * 100;
        if (customData.colorTemperatureInverted) {
          percent = 100 - percent;
        }
        return percent.toString();
      } catch (error) {
        return '0';
      }
    }
    const hsv = convertRgbToHsv(convertKelvinToRgb(params.color.temperature));
    const hsvArray = item.state.split(',').map((val) => Number(val));
    // the brightness is taken over from the current state, so it has to be known
    if (isNaN(hsvArray[2])) {
      throw new GoogleAssistantError(ERROR_CODES.DEVICE_NOT_READY, `Current color is unknown: ${item.state}`);
    }
    return [Math.round(hsv.hue * 100) / 100, Math.round(hsv.saturation * 1000) / 10, hsvArray[2]].join(',');
  }

  static getResponseStates(params) {
    return {
      color: {
        temperatureK: params.color.temperature
      }
    };
  }
}

module.exports = ColorAbsoluteTemperature;
