const DefaultDevice = require('./default.js');

class Switch extends DefaultDevice {
  static get type() {
    return 'action.devices.types.SWITCH';
  }

  static getTraits() {
    return ['action.devices.traits.OnOff'];
  }

  static getAttributes(item) {
    const attributes = {
      queryOnlyOnOff: this.getConfig(item).queryOnly === true
    };
    return attributes;
  }

  static get requiredItemTypes() {
    return ['Switch'];
  }

  static getState(item) {
    return {
      on: this.applyInverted(item, item.state === 'ON')
    };
  }
}

module.exports = Switch;
