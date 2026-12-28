const DefaultCommand = require('./default.js');

class SetModes extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.SetModes';
  }

  static validateParams(params) {
    return 'updateModeSettings' in params && typeof params.updateModeSettings === 'object';
  }

  static getItemName(device) {
    const deviceType = this.getDeviceType(device);
    if (deviceType.startsWith('DynamicModes')) {
      return this.requireMember(device, 'modesCurrentMode', 'Device has no modesCurrentMode member configured');
    }
    if (['AirPurifier', 'Fan', 'Hood', 'ACUnit'].includes(deviceType)) {
      return this.requireMember(device, 'fanMode', 'Device has no fanMode member configured');
    }
    return device.id;
  }

  static convertParamsToValue(params) {
    const mode = Object.keys(params.updateModeSettings)[0];
    return params.updateModeSettings[mode].toString();
  }

  static getResponseStates(params) {
    const mode = Object.keys(params.updateModeSettings)[0];
    return {
      currentModeSettings: {
        [mode]: params.updateModeSettings[mode]
      }
    };
  }
}

module.exports = SetModes;
