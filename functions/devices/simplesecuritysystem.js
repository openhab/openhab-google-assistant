const DefaultDevice = require('./default.js');

class SimpleSecuritySystem extends DefaultDevice {
  static get type() {
    return 'action.devices.types.SECURITYSYSTEM';
  }

  static getTraits() {
    return ['action.devices.traits.ArmDisarm'];
  }

  static get requiredItemTypes() {
    return ['Switch'];
  }

  static getState(item) {
    return {
      isArmed: this.applyInverted(item, item.state === 'ON')
    };
  }
}

module.exports = SimpleSecuritySystem;
