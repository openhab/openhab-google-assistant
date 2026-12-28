const DefaultCommand = require('./default.js');
const Thermostat = require('../devices/thermostat.js');
const { convertCelsiusToFahrenheit, describeError } = require('../utilities.js');
const { ERROR_CODES, GoogleAssistantError } = require('../googleErrorCodes.js');

const HIGH = 'thermostatTemperatureSetpointHigh';
const LOW = 'thermostatTemperatureSetpointLow';

/**
 * The only command that writes two items, so it has its own execute flow.
 */
class ThermostatTemperatureSetRange extends DefaultCommand {
  static get type() {
    return 'action.devices.commands.ThermostatTemperatureSetRange';
  }

  static validateParams(params) {
    return typeof params[HIGH] === 'number' && typeof params[LOW] === 'number';
  }

  static execute(apiHandler, devices, params, challenge) {
    return Promise.all(devices.map((device) => this.executeDevice(apiHandler, device, params, challenge)));
  }

  static async executeDevice(apiHandler, device, params, challenge) {
    const pinResponse = this.handleAuthPin(device, challenge, params);
    if (pinResponse) return pinResponse;

    try {
      const item = await apiHandler.getItem(device.id);
      this.validateRange(params, item);
      const states = { ...Thermostat.getState(item), [HIGH]: params[HIGH], [LOW]: params[LOW] };

      const writes = this.getWrites(device, params, item);

      const ackResponse = this.handleAuthAck(device, challenge, states);
      if (ackResponse) return ackResponse;

      for (const [itemName, value] of writes) {
        await apiHandler.sendCommand(itemName, value);
      }
      return { ids: [device.id], status: 'SUCCESS', states: { ...states, online: true } };
    } catch (error) {
      console.error(`openhabGoogleAssistant - ${this.type}: ERROR ${describeError(error)}`);
      return this.getErrorResponse(device, error);
    }
  }

  /**
   * Both values are checked before anything is written, so a rejected range changes nothing.
   */
  static validateRange(params, item) {
    const high = params[HIGH];
    const low = params[LOW];
    if (high <= low) {
      throw new GoogleAssistantError(ERROR_CODES.LOCKED_TO_RANGE, 'High setpoint must be above the low setpoint');
    }
    if (high - low < 0.5) {
      throw new GoogleAssistantError(ERROR_CODES.RANGE_TOO_CLOSE, 'Setpoint range is too close to adjust');
    }
    const range = Thermostat.getAttributes(item).thermostatTemperatureRange;
    if (range && low < range.minThresholdCelsius) {
      throw new GoogleAssistantError(ERROR_CODES.VALUE_OUT_OF_RANGE, 'Temperature below minimum allowed');
    }
    if (range && high > range.maxThresholdCelsius) {
      throw new GoogleAssistantError(ERROR_CODES.VALUE_OUT_OF_RANGE, 'Temperature above maximum allowed');
    }
  }

  /**
   * @returns {Array<[string, string]>} item and value pairs, in the order they have to be written
   */
  static getWrites(device, params, item) {
    const [high, low] = [HIGH, LOW].map((name) => {
      const itemName = this.requireMember(device, name, `Thermostat has no ${name} member configured`);
      const value = Thermostat.useFahrenheit(item) ? convertCelsiusToFahrenheit(params[name]) : params[name];
      return [itemName, value.toString()];
    });

    // compare what is actually written: rounding to Fahrenheit can collapse a narrow range
    if (Number(high[1]) <= Number(low[1])) {
      throw new GoogleAssistantError(ERROR_CODES.RANGE_TOO_CLOSE, 'Setpoint range is too close to adjust');
    }

    // moving the range below the current one has to start with the low value, or the two would cross
    const currentLow = parseFloat(item.members?.find((m) => m.name === low[0])?.state);
    let writes = Number(high[1]) <= currentLow ? [low, high] : [high, low];

    if (device.customData?.checkState) {
      writes = writes.filter(([itemName, value]) => {
        const member = item.members?.find((m) => m.name === itemName);
        return !member || this.getNormalizedState(member) !== value;
      });
      if (!writes.length) {
        throw new GoogleAssistantError(ERROR_CODES.ALREADY_IN_STATE, 'Device is already in the requested state');
      }
    }
    return writes;
  }
}

module.exports = ThermostatTemperatureSetRange;
