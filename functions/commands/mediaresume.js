const DefaultCommand = require('./default.js');

class MediaResume extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.mediaResume';
  }

  static getItemName(device) {
    return this.requireMember(device, 'tvTransport', 'TV has no tvTransport member configured');
  }

  static convertParamsToValue() {
    return 'PLAY';
  }
}

module.exports = MediaResume;
