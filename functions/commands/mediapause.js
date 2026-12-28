const DefaultCommand = require('./default.js');

class MediaPause extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.mediaPause';
  }

  static getItemName(device) {
    return this.requireMember(device, 'tvTransport', 'TV has no tvTransport member configured');
  }

  static convertParamsToValue() {
    return 'PAUSE';
  }
}

module.exports = MediaPause;
