const DefaultCommand = require('./default.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

class Mute extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.mute';
  }

  static validateParams(params) {
    return 'mute' in params && typeof params.mute === 'boolean';
  }

  static getItemName(device) {
    if (this.getDeviceType(device) === 'TV') {
      const members = this.getMembers(device);
      if ('tvMute' in members) {
        return members.tvMute;
      }
      if ('tvVolume' in members) {
        return members.tvVolume;
      }
      throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'TV has no tvMute or tvVolume member configured');
    }
    return device.id;
  }

  static convertParamsToValue(params, item, device) {
    let itemType = this.getItemType(device);
    if (this.getDeviceType(device) === 'TV') {
      const members = this.getMembers(device);
      if ('tvMute' in members) {
        itemType = 'Switch';
      }
    }
    let mute = params.mute;
    if (itemType !== 'Switch') {
      if (!mute) {
        // without a mute switch there is no previous volume to restore
        throw new GoogleAssistantError(ERROR_CODES.NOT_SUPPORTED, 'Unmute needs a mute switch item');
      }
      return '0';
    }
    if (this.isInverted(device)) {
      mute = !mute;
    }
    return mute ? 'ON' : 'OFF';
  }

  static getResponseStates(params) {
    return {
      isMuted: params.mute
    };
  }
}

module.exports = Mute;
