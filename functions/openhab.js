/**
 * Copyright (c) 2010-2025 Contributors to the openHAB project
 *
 * See the NOTICE file(s) distributed with this work for additional
 * information.
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * http://www.eclipse.org/legal/epl-2.0
 *
 * SPDX-License-Identifier: EPL-2.0
 */

/**
 * openHAB handler for incoming intents from Google Assistant platform
 *
 * @author Mehmet Arziman - Initial contribution
 * @author Michael Krug - Rework
 *
 */
const { describeError } = require('./utilities.js');
const Thermostat = require('./devices/thermostat.js');
const findDeviceType = require('./deviceMatcher').findDeviceType;
const findCommandHandler = require('./commandMatcher').findCommandHandler;
const { ERROR_CODES, GoogleAssistantError } = require('./googleErrorCodes');

class OpenHAB {
  /**
   * @param {object} apiHandler
   */
  constructor(apiHandler) {
    this._apiHandler = apiHandler;
  }

  /**
   * @param {object} headers
   */
  setTokenFromHeader(headers) {
    this._apiHandler.authToken = headers.authorization ? headers.authorization.split(' ')[1] : null;
  }

  onDisconnect() {
    return {};
  }

  /**
   * @param {object} body
   * @param {object} headers
   */
  async onSync(body, headers) {
    console.log('openhabGoogleAssistant - onSync');

    this.setTokenFromHeader(headers);

    const payload = await this.handleSync().catch((error) => ({
      errorCode: error?.statusCode === 401 ? ERROR_CODES.AUTH_EXPIRED : ERROR_CODES.ACTION_NOT_AVAILABLE,
      status: 'ERROR',
      devices: []
    }));

    return {
      requestId: body.requestId,
      payload: payload
    };
  }

  /**
   * @param {object} body
   * @param {object} headers
   */
  async onQuery(body, headers) {
    const devices = body?.inputs?.[0]?.payload?.devices || [];

    console.log(`openhabGoogleAssistant - onQuery - devices: ${devices.map((d) => d.id)}`);

    this.setTokenFromHeader(headers);

    const payload = await this.handleQuery(devices).catch(() => ({
      errorCode: ERROR_CODES.ACTION_NOT_AVAILABLE,
      status: 'ERROR',
      devices: {}
    }));

    return {
      requestId: body.requestId,
      payload: payload
    };
  }

  /**
   * @param {object} body
   * @param {object} headers
   */
  async onExecute(body, headers) {
    const commands = body?.inputs?.[0]?.payload?.commands || [];

    // never log the raw request: it carries the configured and the spoken PIN
    const summary = commands.map((c) => ({
      devices: c.devices?.map((d) => d.id),
      commands: c.execution?.map((e) => e.command)
    }));
    console.log(`openhabGoogleAssistant - onExecute - commands: ${JSON.stringify(summary)}`);

    this.setTokenFromHeader(headers);

    const payload = await this.handleExecute(commands).catch(() => ({
      errorCode: ERROR_CODES.ACTION_NOT_AVAILABLE,
      status: 'ERROR',
      commands: []
    }));

    return {
      requestId: body.requestId,
      payload: payload
    };
  }

  handleSync() {
    return this._apiHandler.getItems().then((items) => {
      const discoveredDevicesList = [];
      items = items.filter((item) => item.metadata && item.metadata.ga);
      items.forEach((item) => {
        item.members = items.filter((member) => member.groupNames && member.groupNames.includes(item.name));
        // one broken item config must not hide all other devices
        try {
          const DeviceType = findDeviceType(item);
          if (DeviceType) {
            console.log(
              `openhabGoogleAssistant - handleSync - SYNC is adding: ${item.type}:${item.name}` +
                ` with type: ${DeviceType.type}`
            );
            discoveredDevicesList.push(DeviceType.getMetadata(item));
          }
        } catch (error) {
          console.error(`openhabGoogleAssistant - handleSync - skipping ${item.name}: ${describeError(error)}`);
        }
      });
      return { devices: discoveredDevicesList };
    });
  }

  /**
   * @param {array} devices
   */
  handleQuery(devices) {
    const payload = { devices: {} };
    const promises = devices.map((device) =>
      this._apiHandler
        .getItem(device.id)
        .then((item) => {
          const DeviceType = findDeviceType(item);
          if (!DeviceType) {
            throw new GoogleAssistantError(
              ERROR_CODES.DEVICE_NOT_FOUND,
              `Device type not found for item: ${item.type} ${item.name}`
            );
          }
          // only a plain group takes its state from members, any other item has to know its own
          const readsMembers = (item.groupType || item.type) === 'Group' && DeviceType.supportedMembers.length;
          if (['NULL', 'UNDEF'].includes(item.state) && !readsMembers) {
            throw new GoogleAssistantError(
              ERROR_CODES.DEVICE_NOT_READY,
              `Item state is ${item.state}: ${item.type} ${item.name}`
            );
          }
          const states = DeviceType.getState(item);
          const hasBlockingStatusReport =
            Array.isArray(states.currentStatusReport) && states.currentStatusReport.some((report) => report.blocking);
          payload.devices[device.id] = {
            status: hasBlockingStatusReport ? 'EXCEPTIONS' : 'SUCCESS',
            online: true,
            ...states
          };
        })
        .catch((error) => {
          console.error(`openhabGoogleAssistant - handleQuery - getItem: ERROR ${describeError(error)}`);
          let errorCode = error.errorCode || ERROR_CODES.DEVICE_OFFLINE;
          if (error.statusCode === 401) {
            errorCode = ERROR_CODES.AUTH_EXPIRED;
          } else if (error.statusCode === 404) {
            errorCode = ERROR_CODES.DEVICE_NOT_FOUND;
          } else if (error.statusCode === 406) {
            errorCode = ERROR_CODES.DEVICE_NOT_READY;
          }
          payload.devices[device.id] = {
            status: 'ERROR',
            errorCode
          };
          if (error.debugString) {
            payload.devices[device.id].debugString = error.debugString;
          }
        })
    );

    return Promise.all(promises).then(() => payload);
  }

  /**
   * @param {array} commands
   */
  handleExecute(commands) {
    const promises = [];
    commands.forEach((command) => {
      command.execution.forEach((execution) => {
        // Special handling of ThermostatTemperatureSetRange that requires updating two values
        if (execution.command === 'action.devices.commands.ThermostatTemperatureSetRange') {
          const SetHigh = findCommandHandler(
            'action.devices.commands.ThermostatTemperatureSetpointHigh',
            execution.params
          );
          const SetLow = findCommandHandler(
            'action.devices.commands.ThermostatTemperatureSetpointLow',
            execution.params
          );
          if (SetHigh && SetLow) {
            // per device, so that one failing thermostat does not hold back the others
            const setRange = async (device) => {
              const run = (handler) =>
                handler.execute(this._apiHandler, [device], execution.params, execution.challenge);
              const unchanged = (responses) => responses[0].errorCode === ERROR_CODES.ALREADY_IN_STATE;

              const challenge = SetHigh.handleAuthPin(device, execution.challenge, execution.params);
              if (challenge) return [challenge];

              let writeOrder;
              try {
                // validate both values before writing either, so a rejected range changes nothing
                const item = await this._apiHandler.getItem(device.id);
                SetHigh.getResponseStates(execution.params, item);
                SetLow.getResponseStates(execution.params, item);
                // moving the range below the current one has to start with the low value, or the two would cross
                const currentLow = Thermostat.getState(item).thermostatTemperatureSetpointLow;
                const movesBelow = execution.params.thermostatTemperatureSetpointHigh <= currentLow;
                writeOrder = movesBelow ? [SetLow, SetHigh] : [SetHigh, SetLow];
              } catch (error) {
                return [SetHigh.getErrorResponse(device, error)];
              }

              // with checkState, one value being set already must not stop the other one
              const first = await run(writeOrder[0]);
              if (first[0].status !== 'SUCCESS' && !unchanged(first)) return first;
              const second = await run(writeOrder[1]);
              return unchanged(second) && first[0].status === 'SUCCESS' ? first : second;
            };
            promises.push(
              Promise.all(command.devices.map(setRange))
                .then((responses) => responses.flat())
                .catch((error) => {
                  if (error.challengeNeeded) {
                    return {
                      ids: command.devices.map((device) => device.id),
                      status: 'ERROR',
                      errorCode: ERROR_CODES.CHALLENGE_NEEDED,
                      challengeNeeded: error.challengeNeeded
                    };
                  }
                  return {
                    ids: command.devices.map((device) => device.id),
                    status: 'ERROR',
                    errorCode: error.errorCode || ERROR_CODES.DEVICE_OFFLINE,
                    ...(error.debugString && { debugString: error.debugString })
                  };
                })
            );
            return;
          }
        }
        const CommandHandler = findCommandHandler(execution.command, execution.params);
        if (!CommandHandler) {
          console.error(`openhabGoogleAssistant - handleExecute - functionNotSupported: ERROR ${execution.command}`);
          promises.push(
            Promise.resolve({
              ids: command.devices.map((device) => device.id),
              status: 'ERROR',
              errorCode: ERROR_CODES.FUNCTION_NOT_SUPPORTED
            })
          );
          return;
        }
        promises.push(
          CommandHandler.execute(this._apiHandler, command.devices, execution.params, execution.challenge).catch(
            (error) => {
              if (error.challengeNeeded) {
                return {
                  ids: command.devices.map((device) => device.id),
                  status: 'ERROR',
                  errorCode: ERROR_CODES.CHALLENGE_NEEDED,
                  challengeNeeded: error.challengeNeeded
                };
              }
              return {
                ids: command.devices.map((device) => device.id),
                status: 'ERROR',
                errorCode: error.errorCode || ERROR_CODES.DEVICE_OFFLINE,
                ...(error.debugString && { debugString: error.debugString })
              };
            }
          )
        );
      });
    });

    return Promise.all(promises).then((responseDetails) => {
      let responses = [];
      responseDetails.forEach((response) => (responses = responses.concat(response)));
      return { commands: responses };
    });
  }
}

module.exports = OpenHAB;
