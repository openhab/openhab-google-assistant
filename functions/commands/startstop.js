const DefaultCommand = require('./default.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class StartStop extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.StartStop';
  }

  static validateParams(params) {
    return 'start' in params && typeof params.start === 'boolean';
  }

  static convertParamsToValue(params, _, device) {
    const itemType = this.getItemType(device);
    if (itemType === 'Contact') {
      throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'Contact items cannot be used with StartStop command');
    }
    if (itemType === 'Rollershutter' || 'shutterPosition' in this.getMembers(device)) {
      return params.start ? 'MOVE' : 'STOP';
    }
    let start = params.start;
    if (this.isInverted(device)) {
      start = !start;
    }
    return start ? 'ON' : 'OFF';
  }

  static getItemName(device) {
    const members = this.getMembers(device);
    if ('shutterPosition' in members) {
      // only Rollershutter items understand STOP
      if ((device.customData?.shutterPositionItemType || 'Rollershutter') !== 'Rollershutter') {
        throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'Shutter position item cannot be stopped');
      }
      return members.shutterPosition;
    }
    if (this.getDeviceType(device) === 'Vacuum') {
      return this.requireMember(device, 'vacuumPower', 'Vacuum has no vacuumPower member configured');
    }
    if (['Washer', 'Dishwasher'].includes(this.getDeviceType(device))) {
      return this.requireMember(
        device,
        'washerPower',
        `${this.getDeviceType(device)} has no washerPower member configured`
      );
    }
    if (this.getDeviceType(device) === 'Oven') {
      return this.requireMember(device, 'ovenRunning', 'Oven has no ovenRunning member configured');
    }
    if (this.getDeviceType(device) === 'PressureCooker') {
      return this.requireMember(
        device,
        'pressureCookerRunning',
        'PressureCooker has no pressureCookerRunning member configured'
      );
    }
    return device.id;
  }

  static getResponseStates(params) {
    return {
      isRunning: params.start,
      isPaused: !params.start
    };
  }

  static checkCurrentState(target, state, params) {
    if (target === state) {
      throw new GoogleAssistantError(
        params.start ? ERROR_CODES.ALREADY_STARTED : ERROR_CODES.ALREADY_STOPPED,
        `Device is already ${params.start ? 'started' : 'stopped'}`
      );
    }
  }
}

module.exports = StartStop;
