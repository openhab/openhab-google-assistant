const DefaultCommand = require('./default.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class BrightnessAbsolute extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.BrightnessAbsolute';
  }

  static validateParams(params) {
    return 'brightness' in params && typeof params.brightness === 'number';
  }

  static getItemName(device) {
    if (this.getDeviceType(device) === 'SpecialColorLight') {
      return this.requireMember(
        device,
        'lightBrightness',
        'SpecialColorLight has no lightBrightness member configured'
      );
    }
    return device.id;
  }

  static convertParamsToValue(params, _, device) {
    // only a single Dimmer inverts its percentage, for groups and Color items `inverted` covers power only
    const isDimmer = this.getDeviceType(device) === 'DimmableLight';
    return (isDimmer ? this.invertPercent(device, params.brightness) : params.brightness).toString();
  }

  static getResponseStates(params) {
    return {
      brightness: params.brightness
    };
  }

  static checkCurrentState(target, state, params) {
    if (target === null || target === '' || state === null || state === '') {
      return;
    }
    const targetBrightness = Number(target);
    const currentBrightness = Number(state);

    if (!isNaN(targetBrightness) && !isNaN(currentBrightness)) {
      if (Math.abs(targetBrightness - currentBrightness) < 1) {
        throw new GoogleAssistantError(ERROR_CODES.ALREADY_IN_STATE, `Brightness is already at ${params.brightness}%`);
      }
    }
  }
}

module.exports = BrightnessAbsolute;
