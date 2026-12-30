const DefaultDevice = require('./default.js');

class Valve extends DefaultDevice {
  static get type() {
    return 'action.devices.types.VALVE';
  }

  static getTraits() {
    return ['action.devices.traits.OpenClose'];
  }

  static get requiredItemTypes() {
    return ['Switch'];
  }

  static getState(item) {
    return {
      openPercent: this.applyInverted(item, item.state === 'ON') ? 100 : 0
    };
  }
}

module.exports = Valve;
