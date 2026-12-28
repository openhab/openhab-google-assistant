const OpenHAB = require('../functions/openhab.js');
const packageVersion = require('../functions/package.json').version;

describe('OpenHAB', () => {
  test('setTokenFromHeader', () => {
    const openHAB = new OpenHAB({ authToken: '' });
    openHAB.setTokenFromHeader({});
    expect(openHAB._apiHandler.authToken).toBe(null);
    openHAB.setTokenFromHeader({ authorization: 'Bearer token' });
    expect(openHAB._apiHandler.authToken).toBe('token');
  });

  test('onDisconnect', () => {
    const openHAB = new OpenHAB({});
    expect(openHAB.onDisconnect()).toStrictEqual({});
  });

  describe('onSync', () => {
    const openHAB = new OpenHAB({});

    beforeEach(() => {
      jest.spyOn(openHAB, 'handleSync').mockReset();
    });

    test('onSync failure', async () => {
      const handleSyncMock = jest.spyOn(openHAB, 'handleSync');
      handleSyncMock.mockRejectedValue(null);
      const result = await openHAB.onSync({ requestId: '1234' }, {});
      expect(handleSyncMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: {
          devices: [],
          errorCode: 'actionNotAvailable',
          status: 'ERROR'
        }
      });
    });

    test('onSync empty', async () => {
      const handleSyncMock = jest.spyOn(openHAB, 'handleSync');
      const payload = { devices: [] };
      handleSyncMock.mockResolvedValue(payload);
      const result = await openHAB.onSync({ requestId: '1234' }, {});
      expect(handleSyncMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: payload
      });
    });

    test('onSync reports an expired login', async () => {
      const openHAB = new OpenHAB({ getItems: () => Promise.reject({ statusCode: 401 }) });

      const result = await openHAB.onSync({ requestId: '1' }, {});

      expect(result.payload.errorCode).toBe('authExpired');
    });
  });

  describe('handleSync', () => {
    const getItemsMock = jest.fn();

    const apiHandler = {
      getItems: getItemsMock
    };

    const openHAB = new OpenHAB(apiHandler);

    beforeEach(() => {
      getItemsMock.mockClear();
    });

    test('handleSync no matching items', async () => {
      getItemsMock.mockResolvedValue([{ name: 'TestItem' }]);
      const result = await openHAB.handleSync();
      expect(getItemsMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({ devices: [] });
    });

    test('handleSync single switch', async () => {
      getItemsMock.mockReturnValue(
        Promise.resolve([
          {
            type: 'Switch',
            name: 'SwitchItem',
            label: 'Switch Item',
            metadata: { ga: { value: 'Switch', config: { queryOnly: true } } }
          }
        ])
      );
      const result = await openHAB.handleSync();
      expect(getItemsMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: [
          {
            attributes: {
              queryOnlyOnOff: true
            },
            customData: {
              deviceType: 'Switch',
              itemType: 'Switch'
            },
            deviceInfo: {
              manufacturer: 'openHAB',
              model: 'Switch:SwitchItem',
              hwVersion: '3.0.0',
              swVersion: packageVersion
            },
            id: 'SwitchItem',
            name: {
              defaultNames: ['Switch Item'],
              name: 'Switch Item',
              nicknames: ['Switch Item']
            },
            roomHint: undefined,
            structureHint: undefined,
            traits: ['action.devices.traits.OnOff'],
            type: 'action.devices.types.SWITCH',
            willReportState: false
          }
        ]
      });
    });

    test('handleSync switch and light group', async () => {
      getItemsMock.mockReturnValue(
        Promise.resolve([
          {
            type: 'Switch',
            name: 'SwitchItem',
            label: 'Switch Item',
            metadata: { ga: { value: 'Switch' } }
          },
          {
            type: 'Group',
            name: 'LightItem',
            label: 'Light Item',
            metadata: { ga: { value: 'SpecialColorLight' } }
          },
          {
            type: 'Color',
            name: 'LightColor',
            label: 'Light Color',
            groupNames: ['LightItem'],
            metadata: { ga: { value: 'lightColor' } }
          },
          {
            type: 'Switch',
            name: 'LightPower',
            label: 'Light Power',
            groupNames: ['LightItem'],
            metadata: { ga: { value: 'lightPower' } }
          }
        ])
      );
      const result = await openHAB.handleSync();
      expect(getItemsMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: [
          {
            attributes: {
              queryOnlyOnOff: false
            },
            customData: {
              deviceType: 'Switch',
              itemType: 'Switch'
            },
            deviceInfo: {
              manufacturer: 'openHAB',
              model: 'Switch:SwitchItem',
              hwVersion: '3.0.0',
              swVersion: packageVersion
            },
            id: 'SwitchItem',
            name: {
              defaultNames: ['Switch Item'],
              name: 'Switch Item',
              nicknames: ['Switch Item']
            },
            roomHint: undefined,
            structureHint: undefined,
            traits: ['action.devices.traits.OnOff'],
            type: 'action.devices.types.SWITCH',
            willReportState: false
          },
          {
            attributes: {
              colorModel: 'hsv'
            },
            customData: {
              deviceType: 'SpecialColorLight',
              itemType: 'Group',
              members: {
                lightColor: 'LightColor',
                lightPower: 'LightPower'
              }
            },
            deviceInfo: {
              manufacturer: 'openHAB',
              model: 'Group:LightItem',
              hwVersion: '3.0.0',
              swVersion: packageVersion
            },
            id: 'LightItem',
            name: {
              defaultNames: ['Light Item'],
              name: 'Light Item',
              nicknames: ['Light Item']
            },
            roomHint: undefined,
            structureHint: undefined,
            traits: [
              'action.devices.traits.OnOff',
              'action.devices.traits.Brightness',
              'action.devices.traits.ColorSetting'
            ],
            type: 'action.devices.types.LIGHT',
            willReportState: false
          }
        ]
      });
    });

    test('handleSync skips an item with a broken config', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      jest.spyOn(require('../functions/devices/tv.js'), 'getMetadata').mockImplementation(() => {
        throw new TypeError('broken config');
      });
      const openHAB = new OpenHAB({
        getItems: () =>
          Promise.resolve([
            {
              name: 'BrokenTV',
              type: 'Group',
              metadata: { ga: { value: 'TV', config: {} } }
            },
            { name: 'Player', type: 'Player', groupNames: ['BrokenTV'], metadata: { ga: { value: 'tvTransport' } } },
            { name: 'Switch', type: 'Switch', metadata: { ga: { value: 'SWITCH' } } }
          ])
      });

      const result = await openHAB.handleSync();

      expect(result.devices.map((device) => device.id)).toStrictEqual(['Switch']);

      jest.restoreAllMocks();
    });
  });

  describe('onQuery', () => {
    const openHAB = new OpenHAB({});

    beforeEach(() => {
      jest.spyOn(openHAB, 'handleQuery').mockReset();
    });

    test('onQuery failure', async () => {
      const handleQueryMock = jest.spyOn(openHAB, 'handleQuery');
      handleQueryMock.mockRejectedValue(null);
      const result = await openHAB.onQuery({ requestId: '1234' }, {});
      expect(handleQueryMock).toHaveBeenCalledTimes(1);
      expect(handleQueryMock).toHaveBeenCalledWith([]);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: {
          devices: {},
          errorCode: 'actionNotAvailable',
          status: 'ERROR'
        }
      });
    });

    test('onQuery empty', async () => {
      const handleQueryMock = jest.spyOn(openHAB, 'handleQuery');
      const payload = { devices: {} };
      handleQueryMock.mockResolvedValue(payload);
      const result = await openHAB.onQuery({ requestId: '1234' }, {});
      expect(handleQueryMock).toHaveBeenCalledTimes(1);
      expect(handleQueryMock).toHaveBeenCalledWith([]);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: payload
      });
    });

    test('onQuery', async () => {
      const handleQueryMock = jest.spyOn(openHAB, 'handleQuery');
      const payload = { devices: {} };
      handleQueryMock.mockResolvedValue(payload);
      const devices = [{ id: 'TestItem1' }, { id: 'TestItem2' }];
      const body = {
        requestId: '1234',
        inputs: [
          {
            intent: 'action.devices.QUERY',
            payload: {
              devices: devices
            }
          }
        ]
      };
      const result = await openHAB.onQuery(body, {});
      expect(handleQueryMock).toHaveBeenCalledTimes(1);
      expect(handleQueryMock).toHaveBeenCalledWith(devices);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: payload
      });
    });
  });

  describe('handleQuery', () => {
    const getItemMock = jest.fn();

    const apiHandler = {
      getItem: getItemMock
    };

    const openHAB = new OpenHAB(apiHandler);

    beforeEach(() => {
      getItemMock.mockReset();
    });

    test('handleQuery device offline', async () => {
      getItemMock.mockRejectedValue({ statusCode: 500 });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: {
          TestItem: {
            errorCode: 'deviceOffline',
            status: 'ERROR'
          }
        }
      });
    });

    test('handleQuery device not found', async () => {
      getItemMock.mockResolvedValue({ name: 'TestItem' });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: {
          TestItem: {
            debugString: 'Device type not found for item: undefined TestItem',
            errorCode: 'deviceNotFound',
            status: 'ERROR'
          }
        }
      });
    });

    test('handleQuery device not ready', async () => {
      getItemMock.mockReturnValue(
        Promise.resolve({
          name: 'TestItem',
          type: 'Group',
          groupType: 'Switch',
          state: 'NULL',
          metadata: { ga: { value: 'Switch' } }
        })
      );
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: {
          TestItem: {
            debugString: 'Item state is NULL: Group TestItem',
            errorCode: 'deviceNotReady',
            status: 'ERROR'
          }
        }
      });
    });

    test('handleQuery Switch', async () => {
      getItemMock.mockReturnValue(
        Promise.resolve({
          name: 'TestItem',
          type: 'Switch',
          state: 'ON',
          metadata: { ga: { value: 'Switch' } }
        })
      );
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: {
          TestItem: {
            status: 'SUCCESS',
            on: true,
            online: true
          }
        }
      });
    });

    test('handleQuery multiple devices', async () => {
      getItemMock.mockReturnValueOnce(
        Promise.resolve({
          name: 'TestItem',
          type: 'Switch',
          state: 'ON',
          metadata: { ga: { value: 'Switch' } }
        })
      );
      getItemMock.mockReturnValueOnce(
        Promise.resolve({
          name: 'TestItem2',
          type: 'Dimmer',
          state: '50',
          metadata: { ga: { value: 'Light' } }
        })
      );
      const result = await openHAB.handleQuery([{ id: 'TestItem' }, { id: 'TestItem2' }]);
      expect(getItemMock).toHaveBeenCalledTimes(2);
      expect(result).toStrictEqual({
        devices: {
          TestItem: {
            status: 'SUCCESS',
            on: true,
            online: true
          },
          TestItem2: {
            status: 'SUCCESS',
            brightness: 50,
            on: true,
            online: true
          }
        }
      });
    });

    test('handleQuery error with errorCode and debugString', async () => {
      getItemMock.mockRejectedValue({
        errorCode: 'valueOutOfRange',
        debugString: 'Temperature exceeds maximum supported range'
      });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(result).toStrictEqual({
        devices: {
          TestItem: {
            status: 'ERROR',
            errorCode: 'valueOutOfRange',
            debugString: 'Temperature exceeds maximum supported range'
          }
        }
      });
    });

    test('handleQuery SecuritySystem with blocking status report returns EXCEPTIONS', async () => {
      getItemMock.mockReturnValue(
        Promise.resolve({
          name: 'AlarmItem',
          type: 'Group',
          state: 'ON',
          metadata: { ga: { value: 'SecuritySystem' } },
          members: [
            {
              name: 'armed',
              type: 'Switch',
              metadata: { ga: { value: 'securitySystemArmed' } },
              state: 'ON'
            },
            {
              name: 'zone1',
              type: 'Contact',
              metadata: {
                ga: {
                  value: 'securitySystemZone',
                  config: { zoneType: 'OpenClose', blocking: true }
                }
              },
              state: 'OPEN'
            }
          ]
        })
      );
      const result = await openHAB.handleQuery([{ id: 'AlarmItem' }]);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: {
          AlarmItem: {
            status: 'EXCEPTIONS',
            isArmed: true,
            online: true,
            currentStatusReport: [
              {
                blocking: true,
                deviceTarget: 'zone1',
                priority: 1,
                statusCode: 'deviceOpen'
              }
            ]
          }
        }
      });
    });

    test('handleQuery SecuritySystem with non-blocking status report returns SUCCESS', async () => {
      getItemMock.mockReturnValue(
        Promise.resolve({
          name: 'AlarmItem',
          type: 'Group',
          state: 'ON',
          metadata: { ga: { value: 'SecuritySystem' } },
          members: [
            {
              name: 'armed',
              type: 'Switch',
              metadata: { ga: { value: 'securitySystemArmed' } },
              state: 'ON'
            },
            {
              name: 'zone1',
              type: 'Contact',
              metadata: {
                ga: {
                  value: 'securitySystemZone',
                  config: { zoneType: 'Motion', blocking: false }
                }
              },
              state: 'OPEN'
            }
          ]
        })
      );
      const result = await openHAB.handleQuery([{ id: 'AlarmItem' }]);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        devices: {
          AlarmItem: {
            status: 'SUCCESS',
            isArmed: true,
            online: true,
            currentStatusReport: [
              {
                blocking: false,
                deviceTarget: 'zone1',
                priority: 1,
                statusCode: 'motionDetected'
              }
            ]
          }
        }
      });
    });

    test('handleQuery reports an expired login', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const openHAB = new OpenHAB({ getItem: () => Promise.reject({ statusCode: 401 }) });

      const result = await openHAB.handleQuery([{ id: 'Item' }]);

      expect(result.devices.Item.errorCode).toBe('authExpired');
      jest.restoreAllMocks();
    });

    test('handleQuery reports an UNDEF item as not ready', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const openHAB = new OpenHAB({
        getItem: () =>
          Promise.resolve({ name: 'Item', type: 'Switch', state: 'UNDEF', metadata: { ga: { value: 'SWITCH' } } })
      });

      const result = await openHAB.handleQuery([{ id: 'Item' }]);

      expect(result.devices.Item.errorCode).toBe('deviceNotReady');
      jest.restoreAllMocks();
    });

    test.each([
      ['FAN', 'Dimmer'],
      ['HUMIDIFIER', 'Number'],
      ['BLINDS', 'Rollershutter']
    ])('handleQuery reports an UNDEF single item %s as not ready', async (value, type) => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const openHAB = new OpenHAB({
        getItem: () => Promise.resolve({ name: 'Item', type, state: 'UNDEF', metadata: { ga: { value } } })
      });

      const result = await openHAB.handleQuery([{ id: 'Item' }]);

      expect(result.devices.Item.errorCode).toBe('deviceNotReady');
      jest.restoreAllMocks();
    });
  });

  describe('onExecute', () => {
    const openHAB = new OpenHAB({});

    beforeEach(() => {
      jest.spyOn(openHAB, 'handleExecute').mockReset();
    });

    test('onExecute failure', async () => {
      const handleExecuteMock = jest.spyOn(openHAB, 'handleExecute');
      handleExecuteMock.mockRejectedValue(null);
      const result = await openHAB.onExecute({ requestId: '1234' }, {});
      expect(handleExecuteMock).toHaveBeenCalledTimes(1);
      expect(handleExecuteMock).toHaveBeenCalledWith([]);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: {
          commands: [],
          errorCode: 'actionNotAvailable',
          status: 'ERROR'
        }
      });
    });

    test('onExecute empty', async () => {
      const handleExecuteMock = jest.spyOn(openHAB, 'handleExecute');
      const payload = { commands: [] };
      handleExecuteMock.mockResolvedValue(payload);
      const result = await openHAB.onExecute({ requestId: '1234' }, {});
      expect(handleExecuteMock).toHaveBeenCalledTimes(1);
      expect(handleExecuteMock).toHaveBeenCalledWith([]);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: payload
      });
    });

    test('onExecute', async () => {
      const handleExecuteMock = jest.spyOn(openHAB, 'handleExecute');
      const payload = { commands: [] };
      handleExecuteMock.mockResolvedValue(payload);
      const commands = [
        {
          devices: [{ id: '123' }, { id: '456' }],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const body = {
        requestId: '1234',
        inputs: [
          {
            intent: 'action.devices.EXECUTE',
            payload: {
              commands: commands
            }
          }
        ]
      };
      const result = await openHAB.onExecute(body, {});
      expect(handleExecuteMock).toHaveBeenCalledTimes(1);
      expect(handleExecuteMock).toHaveBeenCalledWith(commands);
      expect(result).toStrictEqual({
        requestId: '1234',
        payload: payload
      });
    });

    test('onExecute and onQuery do not log PINs', async () => {
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const openHAB = new OpenHAB({});
      const devices = [{ id: 'Door', customData: { pinNeeded: '9876' } }];
      jest.spyOn(openHAB, 'handleExecute').mockResolvedValue({});
      jest.spyOn(openHAB, 'handleQuery').mockResolvedValue({});
      const execution = [{ command: 'action.devices.commands.LockUnlock', challenge: { pin: '5432' } }];

      await openHAB.onExecute({ inputs: [{ payload: { commands: [{ devices, execution }] } }] }, {});
      await openHAB.onQuery({ inputs: [{ payload: { devices } }] }, {});

      expect(JSON.stringify(log.mock.calls)).not.toMatch(/9876|5432/);

      jest.restoreAllMocks();
    });
  });

  describe('handleExecute', () => {
    const getItemMock = jest.fn();
    const sendCommandMock = jest.fn();

    const apiHandler = {
      getItem: getItemMock,
      sendCommand: sendCommandMock
    };

    const openHAB = new OpenHAB(apiHandler);

    beforeEach(() => {
      getItemMock.mockReset();
      sendCommandMock.mockReset();
    });

    test('handleExecute OnOff', async () => {
      sendCommandMock.mockResolvedValue(null);
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: {}
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(0);
      expect(sendCommandMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        commands: [
          {
            ids: ['TestItem'],
            states: {
              on: true,
              online: true
            },
            status: 'SUCCESS'
          }
        ]
      });
    });

    test('handleExecute error', async () => {
      sendCommandMock.mockReturnValue(Promise.reject({ errorCode: 0 }));
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: {}
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(0);
      expect(sendCommandMock).toHaveBeenCalledTimes(1);
      expect(result).toStrictEqual({
        commands: [
          {
            ids: ['TestItem'],
            errorCode: 'deviceOffline',
            status: 'ERROR'
          }
        ]
      });
    });

    test('handleExecute function not supported', async () => {
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: {}
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.Invalid',
              params: {}
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(0);
      expect(sendCommandMock).toHaveBeenCalledTimes(0);
      expect(result).toStrictEqual({
        commands: [
          {
            ids: ['TestItem'],
            errorCode: 'functionNotSupported',
            status: 'ERROR'
          }
        ]
      });
    });

    test('handleExecute ThermostatTemperatureSetRange', async () => {
      getItemMock.mockReturnValue(
        Promise.resolve({
          name: 'TestItem',
          type: 'Group',
          metadata: {
            ga: {
              value: 'Thermostat'
            }
          },
          members: [
            {
              name: 'High',
              state: '25',
              type: 'Number',
              metadata: {
                ga: {
                  value: 'thermostatTemperatureSetpointHigh'
                }
              }
            },
            {
              name: 'Low',
              state: '5',
              type: 'Number',
              metadata: {
                ga: {
                  value: 'thermostatTemperatureSetpointLow'
                }
              }
            }
          ]
        })
      );
      sendCommandMock.mockResolvedValue(null);
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: {
                members: {
                  thermostatTemperatureSetpointHigh: 'Test1',
                  thermostatTemperatureSetpointLow: 'Test2'
                }
              }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.ThermostatTemperatureSetRange',
              params: {
                thermostatTemperatureSetpointLow: 10,
                thermostatTemperatureSetpointHigh: 20
              }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(3);
      expect(sendCommandMock).toHaveBeenCalledTimes(2);
      expect(result).toStrictEqual({
        commands: [
          {
            ids: ['TestItem'],
            states: {
              thermostatTemperatureSetpointHigh: 25,
              thermostatTemperatureSetpointLow: 10,
              online: true
            },
            status: 'SUCCESS'
          }
        ]
      });
    });

    test('handleExecute ThermostatTemperatureSetRange short-circuits on SetHigh error', async () => {
      getItemMock.mockResolvedValue({
        name: 'TestItem',
        type: 'Group',
        metadata: { ga: { value: 'Thermostat' } },
        members: [
          {
            name: 'High',
            state: '25',
            type: 'Number',
            metadata: { ga: { value: 'thermostatTemperatureSetpointHigh' } }
          },
          { name: 'Low', state: '5', type: 'Number', metadata: { ga: { value: 'thermostatTemperatureSetpointLow' } } }
        ]
      });
      sendCommandMock.mockResolvedValue(null);
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: {
                ackNeeded: true,
                members: {
                  thermostatTemperatureSetpointHigh: 'Test1',
                  thermostatTemperatureSetpointLow: 'Test2'
                }
              }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.ThermostatTemperatureSetRange',
              params: {
                thermostatTemperatureSetpointLow: 10,
                thermostatTemperatureSetpointHigh: 20
              }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      // SetHigh requires ack — SetLow must not be called
      expect(sendCommandMock).not.toHaveBeenCalled();
      expect(result).toStrictEqual({
        commands: [
          {
            ids: ['TestItem'],
            status: 'ERROR',
            errorCode: 'challengeNeeded',
            challengeNeeded: { type: 'ackNeeded' },
            states: {
              thermostatTemperatureSetpointHigh: 20,
              thermostatTemperatureSetpointLow: 5
            }
          }
        ]
      });
    });

    test.each([
      ['only the high value is set already', '24', '20', [['Low', '18']], 'SUCCESS'],
      ['only the low value is set already', '26', '18', [['High', '24']], 'SUCCESS'],
      ['both values are set already', '24', '18', [], 'ERROR']
    ])('ThermostatTemperatureSetRange with checkState when %s', async (_, currentHigh, currentLow, sent, status) => {
      const member = (name, ga, state) => ({ name, type: 'Number', state, metadata: { ga: { value: ga } } });
      const sendCommand = jest.fn().mockResolvedValue();
      const openHAB = new OpenHAB({
        sendCommand,
        getItem: () =>
          Promise.resolve({
            name: 'Thermostat',
            type: 'Group',
            metadata: { ga: { value: 'THERMOSTAT' } },
            members: [
              member('High', 'thermostatTemperatureSetpointHigh', currentHigh),
              member('Low', 'thermostatTemperatureSetpointLow', currentLow)
            ]
          })
      });
      const members = { thermostatTemperatureSetpointHigh: 'High', thermostatTemperatureSetpointLow: 'Low' };

      const result = await openHAB.handleExecute([
        {
          devices: [{ id: 'Thermostat', customData: { deviceType: 'Thermostat', checkState: true, members } }],
          execution: [
            {
              command: 'action.devices.commands.ThermostatTemperatureSetRange',
              params: { thermostatTemperatureSetpointHigh: 24, thermostatTemperatureSetpointLow: 18 }
            }
          ]
        }
      ]);

      expect(sendCommand.mock.calls).toStrictEqual(sent);
      expect(result.commands.map((response) => response.status)).toStrictEqual([status]);
    });

    test('handleExecute reports an expired login', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {});
      const openHAB = new OpenHAB({ sendCommand: () => Promise.reject({ statusCode: 401 }) });

      const result = await openHAB.handleExecute([
        { devices: [{ id: 'Item' }], execution: [{ command: 'action.devices.commands.OnOff', params: { on: true } }] }
      ]);

      expect(result.commands[0].errorCode).toBe('authExpired');
      jest.restoreAllMocks();
    });

    test.each([
      [
        'moving the range down writes the low value first',
        18,
        20,
        [
          ['Low', '18'],
          ['High', '20']
        ]
      ],
      [
        'moving the range up writes the high value first',
        26,
        28,
        [
          ['High', '28'],
          ['Low', '26']
        ]
      ],
      ['an out of range value writes nothing', 18, 25, []]
    ])('ThermostatTemperatureSetRange: %s', async (_, low, high, sent) => {
      const member = (name, ga, state) => ({ name, type: 'Number', state, metadata: { ga: { value: ga } } });
      const sendCommand = jest.fn().mockResolvedValue();
      const openHAB = new OpenHAB({
        sendCommand,
        getItem: () =>
          Promise.resolve({
            name: 'Thermostat',
            type: 'Group',
            metadata: {
              ga: {
                value: 'THERMOSTAT',
                config: { thermostatTemperatureRange: low === 18 && high === 25 ? '20,30' : '10,30' }
              }
            },
            members: [
              member('High', 'thermostatTemperatureSetpointHigh', '24'),
              member('Low', 'thermostatTemperatureSetpointLow', '22')
            ]
          })
      });
      const members = { thermostatTemperatureSetpointHigh: 'High', thermostatTemperatureSetpointLow: 'Low' };

      await openHAB.handleExecute([
        {
          devices: [{ id: 'Thermostat', customData: { deviceType: 'Thermostat', members } }],
          execution: [
            {
              command: 'action.devices.commands.ThermostatTemperatureSetRange',
              params: { thermostatTemperatureSetpointHigh: high, thermostatTemperatureSetpointLow: low }
            }
          ]
        }
      ]);

      expect(sendCommand.mock.calls).toStrictEqual(sent);
    });
  });
});

describe('Error Code Propagation', () => {
  const getItemMock = jest.fn();
  const sendCommandMock = jest.fn();

  const apiHandler = {
    getItem: getItemMock,
    sendCommand: sendCommandMock
  };

  const openHAB = new OpenHAB(apiHandler);

  beforeEach(() => {
    getItemMock.mockReset();
    sendCommandMock.mockReset();
  });

  describe('QUERY error handling', () => {
    test('propagates errorCode from device/command', async () => {
      getItemMock.mockRejectedValue({
        errorCode: 'notSupported',
        debugString: 'Device does not support this operation'
      });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(result.devices.TestItem).toStrictEqual({
        status: 'ERROR',
        errorCode: 'notSupported',
        debugString: 'Device does not support this operation'
      });
    });

    test('maps statusCode 404 to deviceNotFound', async () => {
      getItemMock.mockRejectedValue({ statusCode: 404 });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(result.devices.TestItem.errorCode).toBe('deviceNotFound');
    });

    test('maps statusCode 406 to deviceNotReady', async () => {
      getItemMock.mockRejectedValue({ statusCode: 406 });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(result.devices.TestItem.errorCode).toBe('deviceNotReady');
    });

    test('defaults unmapped errors to deviceOffline', async () => {
      getItemMock.mockRejectedValue({ statusCode: 500, message: 'Unknown error' });
      const result = await openHAB.handleQuery([{ id: 'TestItem' }]);
      expect(result.devices.TestItem.errorCode).toBe('deviceOffline');
    });
  });

  describe('EXECUTE error handling', () => {
    test('returns functionNotSupported for unknown command', async () => {
      const commands = [
        {
          devices: [{ id: 'TestItem', customData: {} }],
          execution: [
            {
              command: 'action.devices.commands.UnknownCommand',
              params: {}
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'functionNotSupported'
      });
    });

    test('propagates GoogleAssistantError from command handler with debugString', async () => {
      getItemMock.mockResolvedValue({
        name: 'TestItem',
        type: 'Switch',
        state: 'ON',
        metadata: { ga: { value: 'Switch' } }
      });
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: {
                checkState: true
              }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(sendCommandMock).toHaveBeenCalledTimes(0);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'alreadyOn',
        debugString: 'Device is already on'
      });
    });

    test('propagates error without debugString when not provided', async () => {
      const { GoogleAssistantError, ERROR_CODES } = require('../functions/googleErrorCodes.js');
      sendCommandMock.mockRejectedValue(new GoogleAssistantError(ERROR_CODES.VALUE_OUT_OF_RANGE));
      const commands = [
        {
          devices: [{ id: 'TestItem', customData: {} }],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'valueOutOfRange'
      });
    });

    test('sendCommand errors default to deviceOffline when no specific error code', async () => {
      sendCommandMock.mockRejectedValue(new Error('Network failure'));
      const commands = [
        {
          devices: [{ id: 'TestItem', customData: {} }],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: false }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'deviceOffline'
      });
    });
  });

  describe('Challenge handling (PIN and ACK)', () => {
    test('returns PIN challenge when pinNeeded without pin provided', async () => {
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: { pinNeeded: '1234' }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(0);
      expect(sendCommandMock).toHaveBeenCalledTimes(0);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'challengeNeeded',
        challengeNeeded: {
          type: 'pinNeeded'
        }
      });
    });

    test('executes successfully when correct PIN provided', async () => {
      sendCommandMock.mockResolvedValue(null);
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: { pinNeeded: '1234' }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true },
              challenge: { pin: '1234' }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(sendCommandMock).toHaveBeenCalledTimes(1);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'SUCCESS',
        states: {
          on: true,
          online: true
        }
      });
    });

    test('returns challenge failed when wrong PIN provided', async () => {
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: { pinNeeded: '1234' }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true },
              challenge: { pin: '5678' }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(0);
      expect(sendCommandMock).toHaveBeenCalledTimes(0);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'challengeNeeded',
        challengeNeeded: {
          type: 'challengeFailedPinNeeded'
        }
      });
    });

    test('returns ACK challenge when ackNeeded without ack provided', async () => {
      getItemMock.mockResolvedValue({
        name: 'TestItem',
        type: 'Switch',
        state: 'OFF',
        metadata: { ga: { value: 'Switch' } }
      });
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: { ackNeeded: true }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(1);
      expect(sendCommandMock).toHaveBeenCalledTimes(0);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'ERROR',
        errorCode: 'challengeNeeded',
        states: {
          on: true
        },
        challengeNeeded: {
          type: 'ackNeeded'
        }
      });
    });

    test('executes successfully when ack provided', async () => {
      sendCommandMock.mockResolvedValue(null);
      const commands = [
        {
          devices: [
            {
              id: 'TestItem',
              customData: { ackNeeded: true }
            }
          ],
          execution: [
            {
              command: 'action.devices.commands.OnOff',
              params: { on: true },
              challenge: { ack: true }
            }
          ]
        }
      ];
      const result = await openHAB.handleExecute(commands);
      expect(getItemMock).toHaveBeenCalledTimes(0); // No item fetch when ack is provided
      expect(sendCommandMock).toHaveBeenCalledTimes(1);
      expect(result.commands[0]).toStrictEqual({
        ids: ['TestItem'],
        status: 'SUCCESS',
        states: {
          on: true,
          online: true
        }
      });
    });
  });
});
