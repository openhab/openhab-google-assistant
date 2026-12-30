const DefaultDevice = require('./default.js');

class Lock extends DefaultDevice {
  static get type() {
    return 'action.devices.types.LOCK';
  }

  static getTraits() {
    return ['action.devices.traits.LockUnlock'];
  }

  static get requiredItemTypes() {
    return ['Switch', 'Contact'];
  }

  static getState(item) {
    return {
      isLocked: this.applyInverted(item, item.state === 'ON' || item.state === 'CLOSED')
    };
  }
}

module.exports = Lock;
