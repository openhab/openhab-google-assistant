const Device = require('../../functions/devices/tv.js');

describe('TV Device', () => {
  test('matchesDeviceType', () => {
    expect(
      Device.matchesDeviceType({
        metadata: {
          ga: {
            value: 'TV'
          }
        }
      })
    ).toBe(false);
    expect(
      Device.matchesDeviceType({
        metadata: {
          ga: {
            value: 'TV'
          }
        },
        members: [
          {
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvPower'
              }
            }
          }
        ]
      })
    ).toBe(true);
  });

  test('matchesItemType', () => {
    expect(Device.matchesItemType({ type: 'Switch' })).toBe(false);
    expect(Device.matchesItemType({ type: 'Group' })).toBe(true);
  });

  describe('getTraits', () => {
    test('getTraits only power', () => {
      const item = {
        members: [
          {
            state: 'ON',
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvPower'
              }
            }
          }
        ]
      };
      expect(Device.getTraits(item)).toStrictEqual([
        'action.devices.traits.AppSelector',
        'action.devices.traits.InputSelector',
        'action.devices.traits.MediaState',
        'action.devices.traits.OnOff',
        'action.devices.traits.TransportControl',
        'action.devices.traits.Volume'
      ]);
    });

    test('getTraits all members', () => {
      const item = {
        members: [
          {
            state: '1',
            type: 'Number',
            metadata: {
              ga: {
                value: 'tvChannel'
              }
            }
          },
          {
            state: '50',
            type: 'Dimmer',
            metadata: {
              ga: {
                value: 'tvVolume'
              }
            }
          },
          {
            state: 'input1',
            type: 'String',
            metadata: {
              ga: {
                value: 'tvInput'
              }
            }
          },
          {
            state: 'PLAYING',
            type: 'Player',
            metadata: {
              ga: {
                value: 'tvTransport'
              }
            }
          },
          {
            state: 'ON',
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvPower'
              }
            }
          },
          {
            state: 'OFF',
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvMute'
              }
            }
          },
          {
            state: 'youtube',
            type: 'String',
            metadata: {
              ga: {
                value: 'tvApplication'
              }
            }
          }
        ]
      };
      expect(Device.getTraits(item)).toStrictEqual([
        'action.devices.traits.AppSelector',
        'action.devices.traits.InputSelector',
        'action.devices.traits.MediaState',
        'action.devices.traits.OnOff',
        'action.devices.traits.TransportControl',
        'action.devices.traits.Volume',
        'action.devices.traits.Channel'
      ]);
    });
  });

  describe('getAttributes', () => {
    test('getAttributes no config', () => {
      const item = {
        metadata: {
          ga: {
            config: {}
          }
        },
        members: [
          {
            type: 'Dimmer',
            metadata: {
              ga: {
                value: 'tvVolume'
              }
            }
          },
          {
            type: 'Player',
            metadata: {
              ga: {
                value: 'tvTransport'
              }
            }
          }
        ]
      };
      expect(Device.getAttributes(item)).toStrictEqual({
        supportPlaybackState: true,
        transportControlSupportedCommands: ['NEXT', 'PREVIOUS', 'PAUSE', 'RESUME'],
        volumeCanMuteAndUnmute: false,
        availableApplications: [],
        availableInputs: [],
        volumeMaxLevel: 100
      });
    });

    test('getAttributes volume', () => {
      const item = {
        metadata: {
          ga: {
            config: {
              volumeDefaultPercentage: '20',
              volumeMaxLevel: '80',
              levelStepSize: '10'
            }
          }
        },
        members: [
          {
            type: 'Number',
            metadata: {
              ga: {
                value: 'tvVolume'
              }
            }
          }
        ]
      };
      expect(Device.getAttributes(item)).toStrictEqual({
        levelStepSize: 10,
        volumeCanMuteAndUnmute: false,
        volumeDefaultPercentage: 20,
        volumeMaxLevel: 80,
        availableApplications: [],
        availableInputs: [],
        transportControlSupportedCommands: []
      });
    });

    test('getAttributes transport, mute', () => {
      const item = {
        metadata: {
          ga: {
            config: {
              transportControlSupportedCommands: 'PAUSE,RESUME'
            }
          }
        },
        members: [
          {
            type: 'Player',
            metadata: {
              ga: {
                value: 'tvTransport'
              }
            }
          },
          {
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvMute'
              }
            }
          }
        ]
      };
      expect(Device.getAttributes(item)).toStrictEqual({
        supportPlaybackState: true,
        transportControlSupportedCommands: ['PAUSE', 'RESUME'],
        volumeCanMuteAndUnmute: true,
        availableApplications: [],
        availableInputs: [],
        volumeMaxLevel: 100
      });
    });

    test('getAttributes inputs', () => {
      const item = {
        metadata: {
          ga: {
            config: {
              availableInputs: 'input1=hdmi1,input2=hdmi2'
            }
          }
        },
        members: [
          {
            type: 'String',
            metadata: {
              ga: {
                value: 'tvInput'
              }
            }
          }
        ]
      };
      expect(Device.getAttributes(item)).toStrictEqual({
        availableInputs: [
          {
            key: 'input1',
            names: [
              {
                lang: 'en',
                name_synonym: ['hdmi1']
              }
            ]
          },
          {
            key: 'input2',
            names: [
              {
                lang: 'en',
                name_synonym: ['hdmi2']
              }
            ]
          }
        ],
        orderedInputs: false,
        volumeCanMuteAndUnmute: false,
        availableApplications: [],
        transportControlSupportedCommands: [],
        volumeMaxLevel: 100
      });
    });

    test('getAttributes channels', () => {
      const item = {
        metadata: {
          ga: {
            config: {
              availableChannels: '1=channel1=ARD,2=channel2=ZDF'
            }
          }
        },
        members: [
          {
            type: 'Number',
            metadata: {
              ga: {
                value: 'tvChannel'
              }
            }
          }
        ]
      };
      expect(Device.getAttributes(item)).toStrictEqual({
        availableChannels: [
          {
            key: 'channel1',
            names: ['ARD'],
            number: '1'
          },
          {
            key: 'channel2',
            names: ['ZDF'],
            number: '2'
          }
        ],
        availableApplications: [],
        availableInputs: [],
        transportControlSupportedCommands: [],
        volumeMaxLevel: 100,
        volumeCanMuteAndUnmute: false
      });
    });

    test('getAttributes only requires the channel number', () => {
      const item = {
        metadata: { ga: { config: { availableChannels: '1,2=two,3=three=Three:Drei,' } } },
        members: [{ name: 'Channel', type: 'String', state: '3', metadata: { ga: { value: 'tvChannel' } } }]
      };

      expect(Device.getAttributes(item).availableChannels).toStrictEqual([
        { key: '1', names: ['1'], number: '1' },
        { key: 'two', names: ['two'], number: '2' },
        { key: 'three', names: ['Three', 'Drei'], number: '3' }
      ]);
    });
  });

  test('getAttributes applications', () => {
    const item = {
      metadata: {
        ga: {
          config: {
            availableApplications: 'youtube=YouTube,netflix=Netflix'
          }
        }
      },
      members: [
        {
          type: 'String',
          metadata: {
            ga: {
              value: 'tvApplication'
            }
          }
        }
      ]
    };
    expect(Device.getAttributes(item)).toStrictEqual({
      availableApplications: [
        {
          key: 'youtube',
          names: [
            {
              lang: 'en',
              name_synonym: ['YouTube']
            }
          ]
        },
        {
          key: 'netflix',
          names: [
            {
              lang: 'en',
              name_synonym: ['Netflix']
            }
          ]
        }
      ],
      volumeCanMuteAndUnmute: false,
      availableInputs: [],
      transportControlSupportedCommands: [],
      volumeMaxLevel: 100
    });
  });

  test('getMembers', () => {
    expect(Device.getMembers({ members: [{}] })).toStrictEqual({});
    expect(Device.getMembers({ members: [{ metadata: { ga: { value: 'invalid' } } }] })).toStrictEqual({});
    const item = {
      members: [
        {
          name: 'Channel',
          state: '1',
          type: 'Number',
          metadata: {
            ga: {
              value: 'tvChannel'
            }
          }
        },
        {
          name: 'Volume',
          state: '50',
          type: 'Dimmer',
          metadata: {
            ga: {
              value: 'tvVolume'
            }
          }
        },
        {
          name: 'Input',
          state: 'input1',
          type: 'String',
          metadata: {
            ga: {
              value: 'tvInput'
            }
          }
        },
        {
          name: 'Transport',
          state: 'PLAY',
          type: 'Player',
          metadata: {
            ga: {
              value: 'tvTransport'
            }
          }
        },
        {
          name: 'Power',
          state: 'ON',
          type: 'Switch',
          metadata: {
            ga: {
              value: 'tvPower'
            }
          }
        },
        {
          name: 'Mute',
          state: 'OFF',
          type: 'Switch',
          metadata: {
            ga: {
              value: 'tvMute'
            }
          }
        },
        {
          name: 'Application',
          state: 'youtube',
          type: 'String',
          metadata: {
            ga: {
              value: 'tvApplication'
            }
          }
        }
      ]
    };
    expect(Device.getMembers(item)).toStrictEqual({
      tvChannel: {
        name: 'Channel',
        state: '1',
        type: 'Number'
      },
      tvInput: {
        name: 'Input',
        state: 'input1',
        type: 'String'
      },
      tvMute: {
        name: 'Mute',
        state: 'OFF',
        type: 'Switch'
      },
      tvPower: {
        name: 'Power',
        state: 'ON',
        type: 'Switch'
      },
      tvTransport: {
        name: 'Transport',
        state: 'PLAY',
        type: 'Player'
      },
      tvVolume: {
        name: 'Volume',
        state: '50',
        type: 'Dimmer'
      },
      tvApplication: {
        name: 'Application',
        state: 'youtube',
        type: 'String'
      }
    });
  });

  test('getChannelMap', () => {
    const item = {
      metadata: {
        ga: {
          config: {
            availableChannels: '20=channel1=Channel 1:Kanal 1,10=channel2=Channel 2:Kanal 2'
          }
        }
      }
    };
    expect(Device.getChannelMap(item)).toStrictEqual({
      10: ['Channel 2', 'Kanal 2', 'channel2'],
      20: ['Channel 1', 'Kanal 1', 'channel1']
    });
  });

  test('getApplicationMap', () => {
    const item = {
      metadata: {
        ga: {
          config: {
            availableApplications: 'youtube=YouTube:Tube,netflix=Net Flix:Flix'
          }
        }
      }
    };
    expect(Device.getApplicationMap(item)).toStrictEqual({
      youtube: ['YouTube', 'Tube', 'youtube'],
      netflix: ['Net Flix', 'Flix', 'netflix']
    });
  });

  describe('getState', () => {
    test('getState', () => {
      const item = {
        type: 'Group',
        metadata: {
          ga: {
            value: 'TV',
            config: {
              transportControlSupportedCommands: 'PAUSE,RESUME',
              availableInputs: 'input1=hdmi1,input2=hdmi2',
              availableChannels: '1=channel1=ARD,2=channel2=ZDF',
              availableApplications: 'youtube=YouTube'
            }
          }
        },
        members: [
          {
            state: '1',
            type: 'Number',
            metadata: {
              ga: {
                value: 'tvChannel'
              }
            }
          },
          {
            state: '50 %',
            type: 'Dimmer',
            metadata: {
              ga: {
                value: 'tvVolume'
              }
            }
          },
          {
            state: 'input1',
            type: 'String',
            metadata: {
              ga: {
                value: 'tvInput'
              }
            }
          },
          {
            state: 'PLAYING',
            type: 'Player',
            metadata: {
              ga: {
                value: 'tvTransport'
              }
            }
          },
          {
            state: 'ON',
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvPower'
              }
            }
          },
          {
            state: 'OFF',
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvMute'
              }
            }
          },
          {
            state: 'youtube',
            type: 'String',
            metadata: {
              ga: {
                value: 'tvApplication'
              }
            }
          }
        ]
      };
      expect(Device.getState(item)).toStrictEqual({
        playbackState: 'PLAYING',
        channelName: 'ARD',
        channelNumber: '1',
        currentInput: 'input1',
        currentApplication: 'youtube',
        currentVolume: 50,
        isMuted: false,
        on: true
      });
    });

    test('getState only channel without map', () => {
      const item = {
        type: 'Group',
        members: [
          {
            state: '1',
            type: 'Number',
            metadata: {
              ga: {
                value: 'tvChannel'
              }
            }
          }
        ]
      };
      expect(Device.getState(item)).toStrictEqual({
        channelNumber: '1'
      });
    });

    test('getState only power, mute', () => {
      const item = {
        type: 'Group',
        metadata: {
          ga: {
            value: 'TV'
          }
        },
        members: [
          {
            state: '50.43',
            type: 'Number',
            metadata: {
              ga: {
                value: 'tvVolume'
              }
            }
          },
          {
            state: 'ON',
            type: 'Switch',
            metadata: {
              ga: {
                value: 'tvPower'
              }
            }
          }
        ]
      };
      expect(Device.getState(item)).toStrictEqual({
        currentVolume: 50,
        on: true
      });
    });
  });
});
