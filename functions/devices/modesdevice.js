const DefaultDevice = require('./default.js');
const { parseSynonymList, splitList } = require('../utilities.js');

class ModesDevice extends DefaultDevice {
  static getTraits() {
    return ['action.devices.traits.Modes'];
  }

  static matchesDeviceType(item) {
    return super.matchesDeviceType(item) && !!this.getAttributes(item).availableModes;
  }

  static getAttributes(item) {
    const config = this.getConfig(item);
    if (!config.mode || !config.settings) {
      return {};
    }
    const settings = parseSynonymList(config.settings);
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

  static get requiredItemTypes() {
    return ['Color', 'Dimmer', 'Number', 'Player', 'Rollershutter', 'String', 'Switch'];
  }

  static getState(item) {
    const config = this.getConfig(item);
    const state = {};
    if (config.mode && config.settings) {
      const modeNames = splitList(config.mode);
      state.currentModeSettings = {
        [modeNames[0]]: item.state
      };
    }
    return state;
  }
}

module.exports = ModesDevice;
