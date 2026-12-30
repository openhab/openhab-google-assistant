const DefaultCommand = require('./default.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class SetFanSpeed extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.SetFanSpeed';
  }

  static validateParams(params) {
    return (
      ('fanSpeed' in params && typeof params.fanSpeed === 'string') ||
      ('fanSpeedPercent' in params && typeof params.fanSpeedPercent === 'number')
    );
  }

  static getItemName(device) {
    const deviceType = this.getDeviceType(device);
    if (['AirPurifier', 'Fan', 'Hood', 'ACUnit'].includes(deviceType) && this.getItemType(device) === 'Group') {
      return this.requireMember(device, 'fanSpeed', 'Device has no fanSpeed member configured');
    }
    if (deviceType === 'Humidifier' && this.getItemType(device) === 'Group') {
      return this.requireMember(device, 'humidifierFanSpeed', 'Humidifier has no humidifierFanSpeed member configured');
    }
    return device.id;
  }

  static convertParamsToValue(params, _, device) {
    // named speeds are item values already, only percentages are inverted
    if (params.fanSpeed || !this.invertsSpeed(device)) {
      return (params.fanSpeed || params.fanSpeedPercent).toString();
    }
    return this.invertPercent(device, params.fanSpeedPercent).toString();
  }

  // for groups `inverted` covers power only, humidifiers never invert their speed
  static invertsSpeed(device) {
    return this.getItemType(device) !== 'Group' && this.getDeviceType(device) !== 'Humidifier';
  }

  static getResponseStates(params, _, device) {
    // Match convertParamsToValue's truthiness-based precedence: fanSpeed wins only when truthy
    const usesFanSpeed = !!params.fanSpeed;
    const states = {
      currentFanSpeedPercent: usesFanSpeed ? Number(params.fanSpeed) : params.fanSpeedPercent
    };
    if (usesFanSpeed) {
      if (this.invertsSpeed(device)) {
        states.currentFanSpeedPercent = this.invertPercent(device, states.currentFanSpeedPercent);
      }
      states.currentFanSpeedSetting = params.fanSpeed;
    }
    return states;
  }

  static checkCurrentState(target, state, params, item, device) {
    const targetNum = parseFloat(target);
    const stateNum = parseFloat(state);

    if (!isNaN(targetNum) && !isNaN(stateNum)) {
      if (Math.abs(targetNum - stateNum) < 1) {
        // item values are reversed on inverted devices, so pick the limit by the percentage Google gets back
        const percent = device ? this.getResponseStates(params, item, device).currentFanSpeedPercent : stateNum;
        let errorCode = ERROR_CODES.ALREADY_IN_STATE;
        if (percent >= 100) errorCode = ERROR_CODES.MAX_SPEED_REACHED;
        else if (percent <= 0) errorCode = ERROR_CODES.MIN_SPEED_REACHED;
        throw new GoogleAssistantError(errorCode, 'Fan speed is already at the requested level');
      }
      return;
    }

    if (typeof target === 'string' && typeof state === 'string' && target === state) {
      throw new GoogleAssistantError(ERROR_CODES.ALREADY_IN_STATE, 'Fan speed is already at the requested setting');
    }
  }
}

module.exports = SetFanSpeed;
