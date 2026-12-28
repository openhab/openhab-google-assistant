const DefaultCommand = require('./default.js');

class MediaNext extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.mediaNext';
  }

  static getItemName(device) {
    return this.requireMember(device, 'tvTransport', 'TV has no tvTransport member configured');
  }

  static convertParamsToValue() {
    return 'NEXT';
  }
}

module.exports = MediaNext;
