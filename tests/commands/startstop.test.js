const Command = require('../../functions/commands/startstop.js');

describe('StartStop Command', () => {
  test('validateParams', () => {
    expect(Command.validateParams({})).toBe(false);
    expect(Command.validateParams({ start: true })).toBe(true);
    expect(Command.validateParams({ start: '1' })).toBe(false);
  });

  describe('convertParamsToValue', () => {
    test('convertParamsToValue', () => {
      expect(Command.convertParamsToValue({ start: true }, {}, {})).toBe('ON');
      expect(Command.convertParamsToValue({ start: false }, {}, {})).toBe('OFF');
    });

    test('convertParamsToValue Rollershutter', () => {
      const device = { customData: { itemType: 'Rollershutter' } };
      expect(Command.convertParamsToValue({ start: true }, {}, device)).toBe('MOVE');
      expect(Command.convertParamsToValue({ start: false }, {}, device)).toBe('STOP');
    });

    test('convertParamsToValue Contact', () => {
      const device = { customData: { itemType: 'Contact' } };
      expect(() => {
        Command.convertParamsToValue({}, {}, device);
      }).toThrow();
    });

    test('convertParamsToValue inverted', () => {
      const device = { customData: { inverted: true } };
      expect(Command.convertParamsToValue({ start: true }, {}, device)).toBe('OFF');
      expect(Command.convertParamsToValue({ start: false }, {}, device)).toBe('ON');
    });
  });

  test('getResponseStates', () => {
    expect(Command.getResponseStates({ start: true })).toStrictEqual({ isRunning: true, isPaused: false });
    expect(Command.getResponseStates({ start: false })).toStrictEqual({ isRunning: false, isPaused: true });
  });

  test('checkCurrentState', () => {
    expect.assertions(4);

    expect(Command.checkCurrentState('ON', 'OFF', { start: true })).toBeUndefined();
    try {
      Command.checkCurrentState('ON', 'ON', { start: true });
    } catch (e) {
      expect(e.errorCode).toBe('alreadyStarted');
    }

    expect(Command.checkCurrentState('OFF', 'ON', { start: false })).toBeUndefined();
    try {
      Command.checkCurrentState('OFF', 'OFF', { start: false });
    } catch (e) {
      expect(e.errorCode).toBe('alreadyStopped');
    }
  });

  describe('getItemName', () => {
    test('getItemName - simple device', () => {
      const device = { id: 'SimpleDevice' };
      expect(Command.getItemName(device)).toBe('SimpleDevice');
    });

    test('getItemName - Vacuum with vacuumPower member', () => {
      const device = {
        id: 'VacuumGroup',
        customData: {
          deviceType: 'Vacuum',
          members: {
            vacuumPower: 'VacuumPowerSwitch'
          }
        }
      };
      expect(Command.getItemName(device)).toBe('VacuumPowerSwitch');
    });

    test('getItemName - Vacuum without vacuumPower member', () => {
      const device = {
        id: 'VacuumGroup',
        customData: {
          deviceType: 'Vacuum',
          members: {}
        }
      };
      expect(() => {
        Command.getItemName(device);
      }).toThrow();
    });

    test('getItemName - Washer with washerPower member', () => {
      const device = {
        id: 'WasherGroup',
        customData: {
          deviceType: 'Washer',
          members: {
            washerPower: 'WasherPowerSwitch'
          }
        }
      };
      expect(Command.getItemName(device)).toBe('WasherPowerSwitch');
    });

    test('getItemName - Washer without washerPower member', () => {
      const device = {
        id: 'WasherGroup',
        customData: {
          deviceType: 'Washer',
          members: {}
        }
      };
      expect(() => {
        Command.getItemName(device);
      }).toThrow();
    });

    test('getItemName - Dishwasher with washerPower member', () => {
      const device = {
        id: 'DishwasherGroup',
        customData: {
          deviceType: 'Dishwasher',
          members: {
            washerPower: 'DishwasherPowerSwitch'
          }
        }
      };
      expect(Command.getItemName(device)).toBe('DishwasherPowerSwitch');
    });

    test('getItemName - Dishwasher without washerPower member', () => {
      const device = {
        id: 'DishwasherGroup',
        customData: {
          deviceType: 'Dishwasher',
          members: {}
        }
      };
      expect(() => {
        Command.getItemName(device);
      }).toThrow();
    });

    test('getItemName - Oven with ovenRunning member', () => {
      const device = {
        id: 'OvenGroup',
        customData: {
          deviceType: 'Oven',
          members: {
            ovenRunning: 'OvenRunningSwitch'
          }
        }
      };
      expect(Command.getItemName(device)).toBe('OvenRunningSwitch');
    });

    test('getItemName - Oven without ovenRunning member', () => {
      const device = {
        id: 'OvenGroup',
        customData: {
          deviceType: 'Oven',
          members: {}
        }
      };
      expect(() => {
        Command.getItemName(device);
      }).toThrow();
    });

    test('getItemName - PressureCooker with pressureCookerRunning member', () => {
      const device = {
        id: 'PressureCookerGroup',
        customData: {
          deviceType: 'PressureCooker',
          members: {
            pressureCookerRunning: 'PressureCookerRunningSwitch'
          }
        }
      };
      expect(Command.getItemName(device)).toBe('PressureCookerRunningSwitch');
    });

    test('getItemName - PressureCooker without pressureCookerRunning member', () => {
      const device = {
        id: 'PressureCookerGroup',
        customData: {
          deviceType: 'PressureCooker',
          members: {}
        }
      };
      expect(() => {
        Command.getItemName(device);
      }).toThrow();
    });
  });

  const shutter = (shutterPositionItemType) => ({
    id: 'Group',
    customData: {
      deviceType: 'Shutter',
      itemType: 'Group',
      members: { shutterPosition: 'Position' },
      shutterPositionItemType
    }
  });

  test('a group shutter stops its Rollershutter position item', () => {
    expect(Command.getItemName(shutter('Rollershutter'))).toBe('Position');
    expect(Command.convertParamsToValue({ start: false }, {}, shutter('Rollershutter'))).toBe('STOP');
  });

  test.each(['Dimmer', 'Number'])('a group shutter with a %s position cannot be stopped', (type) => {
    expect(() => Command.getItemName(shutter(type))).toThrow('cannot be stopped');
  });
});
