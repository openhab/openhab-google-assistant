const DefaultCommand = require('./default.js');

class Locate extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.Locate';
  }

  static validateParams() {
    return true; // No required parameters for locate command
  }

  static getItemName(device) {
    if (this.getDeviceType(device) === 'Vacuum') {
      return this.requireMember(device, 'vacuumLocate', 'Vacuum has no vacuumLocate member configured');
    }
    return device.id;
  }

  static convertParamsToValue() {
    return 'ON'; // Locate command sends ON to trigger the locate function
  }

  static checkCurrentState() {
    return;
  }
}

module.exports = Locate;
