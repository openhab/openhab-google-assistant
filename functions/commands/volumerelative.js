const DefaultCommand = require('./default.js');
const TV = require('../devices/tv.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class VolumeRelative extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.volumeRelative';
  }

  static validateParams(params) {
    return 'relativeSteps' in params && typeof params.relativeSteps === 'number';
  }

  static requiresItem() {
    return true;
  }

  static getItemName(device) {
    if (this.getDeviceType(device) === 'TV') {
      const members = this.getMembers(device);
      if ('tvVolume' in members) {
        return members.tvVolume;
      }
      throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'TV has no tvVolume member configured');
    }
    return device.id;
  }

  static convertParamsToValue(params, item, device) {
    let state = item.state;
    if (this.getDeviceType(device) === 'TV') {
      const members = TV.getMembers(item);
      if ('tvVolume' in members) {
        state = members.tvVolume.state;
      } else {
        throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'TV has no tvVolume member configured');
      }
    }
    const level = parseInt(state) + params.relativeSteps;
    if (isNaN(level)) {
      throw new GoogleAssistantError(ERROR_CODES.DEVICE_NOT_READY, `Current volume is unknown: ${state}`);
    }
    return (level < 0 ? 0 : level > 100 ? 100 : level).toString();
  }

  static getResponseStates(params, item, device) {
    return {
      currentVolume: parseInt(this.convertParamsToValue(params, item, device))
    };
  }

  static checkCurrentState(target, state) {
    if (target === state) {
      const errorCode =
        state === '100'
          ? ERROR_CODES.VOLUME_ALREADY_MAX
          : state === '0'
            ? ERROR_CODES.VOLUME_ALREADY_MIN
            : ERROR_CODES.ALREADY_IN_STATE;
      const message =
        state === '100'
          ? 'Volume is already at maximum'
          : state === '0'
            ? 'Volume is already at minimum'
            : 'Volume is already at target level';
      throw new GoogleAssistantError(errorCode, message);
    }
  }
}

module.exports = VolumeRelative;
