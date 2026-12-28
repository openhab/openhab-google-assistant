const DefaultCommand = require('./default.js');

class SetInput extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.SetInput';
  }

  static validateParams(params) {
    return 'newInput' in params && typeof params.newInput === 'string';
  }

  static getItemName(device) {
    return this.requireMember(device, 'tvInput', 'TV has no tvInput member configured');
  }

  static convertParamsToValue(params) {
    return params.newInput;
  }

  static getResponseStates(params) {
    return {
      currentInput: params.newInput
    };
  }
}

module.exports = SetInput;
