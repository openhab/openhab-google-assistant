const DefaultCommand = require('./default.js');

class MediaPrevious extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.mediaPrevious';
  }

  static getItemName(device) {
    return this.requireMember(device, 'tvTransport', 'TV has no tvTransport member configured');
  }

  static convertParamsToValue() {
    return 'PREVIOUS';
  }
}

module.exports = MediaPrevious;
