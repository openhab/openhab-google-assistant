const DefaultDevice = require('./default.js');
const { parseSynonymList, splitList } = require('../utilities.js');

class DynamicModesDevice extends DefaultDevice {
  static getTraits() {
    return ['action.devices.traits.Modes'];
  }

  static get requiredItemTypes() {
    return ['Group'];
  }

  static matchesDeviceType(item) {
    return super.matchesDeviceType(item) && !!this.getAttributes(item).availableModes;
  }

  static getAttributes(item) {
    const config = this.getConfig(item);
    const members = this.getMembers(item);
    if (!config.mode || !('modesSettings' in members) || ['NULL', 'UNDEF'].includes(members.modesSettings.state)) {
      return {};
    }
    const settings = parseSynonymList(members.modesSettings.state);
    if (!settings.length) {
      return {};
    }
    const modeNames = splitList(config.mode);
    const attributes = {
      availableModes: [
        {
          name: modeNames[0],
          name_values: [
            {
              name_synonym: modeNames,
              lang: config.lang || 'en'
            }
          ],
          settings: [],
          ordered: config.ordered === true
        }
      ]
    };
    settings.forEach(([name, synonyms]) => {
      attributes.availableModes[0].settings.push({
        setting_name: name,
        setting_values: [{ setting_synonym: [...new Set([...synonyms, name])], lang: config.lang || 'en' }]
      });
    });
    return attributes;
  }

  static getState(item) {
    const config = this.getConfig(item);
    const members = this.getMembers(item);
    const state = {};
    if (config.mode && 'modesCurrentMode' in members) {
      const modeNames = splitList(config.mode);
      state.currentModeSettings = {
        [modeNames[0]]: members.modesCurrentMode.state
      };
    }
    return state;
  }

  static get supportedMembers() {
    return [
      { name: 'modesCurrentMode', types: ['String', 'Number'] },
      { name: 'modesSettings', types: ['String'] }
    ];
  }
}

module.exports = DynamicModesDevice;
