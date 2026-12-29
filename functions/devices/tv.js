const DefaultDevice = require('./default.js');
const { parseSynonymList, splitList } = require('../utilities.js');

class TV extends DefaultDevice {
  static get type() {
    return 'action.devices.types.TV';
  }

  static getTraits(item) {
    const traits = [
      'action.devices.traits.AppSelector',
      'action.devices.traits.InputSelector',
      'action.devices.traits.MediaState',
      'action.devices.traits.OnOff',
      'action.devices.traits.TransportControl',
      'action.devices.traits.Volume'
    ];
    const members = this.getMembers(item);
    if ('tvChannel' in members) traits.push('action.devices.traits.Channel');
    return traits;
  }

  static get requiredItemTypes() {
    return ['Group'];
  }

  static matchesDeviceType(item) {
    return super.matchesDeviceType(item) && Object.keys(this.getMembers(item)).length > 0;
  }

  static getAttributes(item) {
    const config = this.getConfig(item);
    const members = this.getMembers(item);
    const attributes = {
      availableApplications: [],
      availableInputs: [],
      transportControlSupportedCommands: [],
      volumeMaxLevel: 100,
      volumeCanMuteAndUnmute: 'tvMute' in members
    };
    if ('tvVolume' in members) {
      if (Number.isFinite(Number(config.volumeMaxLevel))) {
        attributes.volumeMaxLevel = Number(config.volumeMaxLevel);
      }
      if (Number.isFinite(Number(config.volumeDefaultPercentage))) {
        attributes.volumeDefaultPercentage = Number(config.volumeDefaultPercentage);
      }
      if (Number.isFinite(Number(config.levelStepSize))) {
        attributes.levelStepSize = Number(config.levelStepSize);
      }
    }
    if ('tvTransport' in members) {
      attributes.supportPlaybackState = true;
      attributes.transportControlSupportedCommands = ['NEXT', 'PREVIOUS', 'PAUSE', 'RESUME'];
      if ('transportControlSupportedCommands' in config) {
        attributes.transportControlSupportedCommands = splitList(config.transportControlSupportedCommands).map((s) =>
          s.toUpperCase()
        );
      }
    }
    if ('tvInput' in members && 'availableInputs' in config) {
      parseSynonymList(config.availableInputs).forEach(([key, synonyms]) => {
        attributes.availableInputs.push({ key, names: [{ name_synonym: synonyms, lang: config.lang || 'en' }] });
      });
      attributes.orderedInputs = config.orderedInputs === true;
    }
    if ('tvChannel' in members && 'availableChannels' in config) {
      attributes.availableChannels = [];
      this.parseChannels(config.availableChannels).forEach(({ number, key, names }) => {
        attributes.availableChannels.push({ key, names, number });
      });
    }
    if ('tvApplication' in members && 'availableApplications' in config) {
      parseSynonymList(config.availableApplications).forEach(([key, synonyms]) => {
        attributes.availableApplications.push({ key, names: [{ name_synonym: synonyms, lang: config.lang || 'en' }] });
      });
    }
    return attributes;
  }

  static getState(item) {
    const state = {};
    const members = this.getMembers(item);
    for (const member in members) {
      switch (member) {
        case 'tvPower':
          state.on = this.applyInverted(item, members[member].state === 'ON');
          break;
        case 'tvMute':
          state.isMuted = this.applyInverted(item, members[member].state === 'ON');
          break;
        case 'tvInput':
          state.currentInput = members[member].state;
          break;
        case 'tvTransport':
          state.playbackState = members[member].state;
          break;
        case 'tvVolume':
          state.currentVolume = Math.round(parseFloat(members[member].state)) || 0;
          break;
        case 'tvChannel':
          state.channelNumber = members[member].state;
          try {
            state.channelName = this.getChannelMap(item)[members[member].state][0];
          } catch (error) {
            //
          }
          break;
        case 'tvApplication':
          state.currentApplication = members[member].state;
      }
    }
    return state;
  }

  static get supportedMembers() {
    return [
      { name: 'tvApplication', types: ['Number', 'String'] },
      { name: 'tvChannel', types: ['Number', 'String'] },
      { name: 'tvVolume', types: ['Number', 'Dimmer'] },
      { name: 'tvInput', types: ['Number', 'String'] },
      { name: 'tvTransport', types: ['Player'] },
      { name: 'tvPower', types: ['Switch'] },
      { name: 'tvMute', types: ['Switch'] }
    ];
  }

  /**
   * Parses "number=key=name:name,..." entries. Only the number is required.
   * @param {string} list
   */
  static parseChannels(list) {
    return splitList(list)
      .map((entry) => entry.split('=').map((s) => s.trim()))
      .filter(([number]) => number)
      .map(([number, key, names = '']) => {
        const id = key || number;
        const synonyms = names
          .split(':')
          .map((s) => s.trim())
          .filter(Boolean);
        return { number, key: id, names: synonyms.length ? synonyms : [id] };
      });
  }

  static getChannelMap(item) {
    const config = this.getConfig(item);
    const channelMap = {};
    if ('availableChannels' in config) {
      this.parseChannels(config.availableChannels).forEach(({ number, key, names }) => {
        channelMap[number] = [...names, key];
      });
    }
    return channelMap;
  }

  static getApplicationMap(item) {
    const config = this.getConfig(item);
    const applicationMap = {};
    if ('availableApplications' in config) {
      parseSynonymList(config.availableApplications).forEach(([key, synonyms]) => {
        applicationMap[key] = [...synonyms, key];
      });
    }
    return applicationMap;
  }
}

module.exports = TV;
