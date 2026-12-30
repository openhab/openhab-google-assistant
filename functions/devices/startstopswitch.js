const DefaultDevice = require('./default.js');

class StartStopSwitch extends DefaultDevice {
  static getTraits() {
    return ['action.devices.traits.StartStop'];
  }

  static get requiredItemTypes() {
    return ['Switch'];
  }

  static getAttributes() {
    return { pausable: false };
  }

  static getState(item) {
    return {
      isRunning: this.applyInverted(item, item.state === 'ON')
    };
  }
}

module.exports = StartStopSwitch;
