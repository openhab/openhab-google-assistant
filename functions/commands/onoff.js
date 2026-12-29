const DefaultCommand = require('./default.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class OnOff extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.OnOff';
  }

  static validateParams(params) {
    return 'on' in params && typeof params.on === 'boolean';
  }

  static getItemName(device) {
    const deviceType = this.getDeviceType(device);
    if (deviceType.startsWith('DynamicModes')) {
      throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'OnOff not supported for dynamic modes device');
    }
    const members = this.getMembers(device);
    if (deviceType === 'SpecialColorLight') {
      if ('lightPower' in members) {
        return members.lightPower;
      }
      return this.requireMember(device, 'lightBrightness', 'SpecialColorLight has no power or brightness member');
    }
    if (deviceType === 'TV') {
      return this.requireMember(device, 'tvPower', 'TV has no power member configured');
    }
    if (['AirPurifier', 'Fan', 'Hood', 'ACUnit'].includes(deviceType) && this.getItemType(device) === 'Group') {
      return this.requireMember(device, 'fanPower', 'Fan device has no power member configured');
    }
    if (deviceType === 'Humidifier' && this.getItemType(device) === 'Group') {
      return this.requireMember(device, 'humidifierPower', 'Humidifier has no power member configured');
    }
    if (deviceType === 'Oven') {
      return this.requireMember(device, 'ovenPower', 'Oven has no ovenPower member configured');
    }
    if (deviceType === 'PressureCooker') {
      return this.requireMember(
        device,
        'pressureCookerPower',
        'PressureCooker has no pressureCookerPower member configured'
      );
    }
    return device.id;
  }

  static convertParamsToValue(params, _, device) {
    let on = params.on;
    if (this.isInverted(device) && !this.sharesPowerAndValue(device)) {
      on = !on;
    }
    return on ? 'ON' : 'OFF';
  }

  // power and value are one number here (except single Dimmer lights and fans, which invert both), so no inversion
  static sharesPowerAndValue(device) {
    const deviceType = this.getDeviceType(device);
    if (deviceType === 'SpecialColorLight') {
      return !('lightPower' in this.getMembers(device));
    }
    if (deviceType === 'Humidifier') {
      return ['Dimmer', 'Number'].includes(this.getItemType(device));
    }
    return deviceType === 'ColorLight';
  }

  static getResponseStates(params) {
    return {
      on: params.on
    };
  }

  static checkCurrentState(target, state, params) {
    if (target === state) {
      throw new GoogleAssistantError(
        params.on ? ERROR_CODES.ALREADY_ON : ERROR_CODES.ALREADY_OFF,
        `Device is already ${params.on ? 'on' : 'off'}`
      );
    }
  }
}

module.exports = OnOff;
