const DefaultDevice = require('./default.js');

class PressureCooker extends DefaultDevice {
  static get type() {
    return 'action.devices.types.PRESSURECOOKER';
  }

  static getTraits(item) {
    const traits = [];
    const members = this.getMembers(item);

    if ('pressureCookerPower' in members) {
      traits.push('action.devices.traits.OnOff');
    }
    if ('pressureCookerRunning' in members) {
      traits.push('action.devices.traits.StartStop');
    }

    return traits;
  }

  static get requiredItemTypes() {
    return ['Group'];
  }

  static matchesDeviceType(item) {
    return super.matchesDeviceType(item) && Object.keys(this.getMembers(item)).length > 0;
  }

  static get supportedMembers() {
    return [
      { name: 'pressureCookerPower', types: ['Switch'] },
      { name: 'pressureCookerRunning', types: ['Switch'] }
    ];
  }

  static getAttributes(item) {
    const attributes = {};
    const members = this.getMembers(item);

    if ('pressureCookerRunning' in members) {
      attributes.pausable = false;
    }

    return attributes;
  }

  static getState(item) {
    const state = {};
    const members = this.getMembers(item);

    if ('pressureCookerPower' in members) {
      state.on = this.applyInverted(item, members.pressureCookerPower.state === 'ON');
    }

    if ('pressureCookerRunning' in members) {
      state.isRunning = this.applyInverted(item, members.pressureCookerRunning.state === 'ON');
      state.isPaused = false;
    }

    return state;
  }
}

module.exports = PressureCooker;
