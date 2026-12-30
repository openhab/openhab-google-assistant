/* eslint-disable no-unused-vars */
const { splitList } = require('../utilities.js');
const packageVersion = require('../package.json').version;

const BOOLEAN_OPTIONS = [
  'ackNeeded',
  'blocking',
  'checkState',
  'colorTemperatureInverted',
  'discreteOnly',
  'inverted',
  'isRechargeable',
  'ordered',
  'orderedInputs',
  'pinOnDisarmOnly',
  'queryOnly',
  'sceneReversible',
  'supportsContinuousRotation',
  'supportsDegrees',
  'tfaAck',
  'useFahrenheit'
];

class DefaultDevice {
  static get type() {
    return '';
  }

  /**
   * @param {object} item
   * @returns {Array<string>}
   */
  static getTraits(item) {
    return [];
  }

  /**
   * @returns {Array<string>}
   */
  static get requiredItemTypes() {
    return [];
  }

  /**
   * @param {object} item
   * @returns {boolean}
   */
  static matchesDeviceType(item) {
    return !!(
      item.metadata?.ga && this.type.toLowerCase() === `action.devices.types.${item.metadata.ga.value}`.toLowerCase()
    );
  }

  /**
   * @param {object} item
   */
  static matchesItemType(item) {
    return !!(
      !this.requiredItemTypes.length ||
      this.requiredItemTypes.includes((item.groupType || item.type || '').split(':')[0])
    );
  }

  /**
   * @param {object} item
   */
  static getAttributes(item) {
    return {};
  }

  /**
   * @param {object} item
   */
  static getConfig(item) {
    const config = item?.metadata?.ga?.config || {};
    // quoted values arrive as text; other text stays as it is, so e.g. ackNeeded="yes" does not turn off
    const flags = {};
    for (const option of BOOLEAN_OPTIONS) {
      const value = typeof config[option] === 'string' && config[option].toLowerCase();
      // inverted has always read any other text as false
      if (value === 'true' || value === 'false' || (option === 'inverted' && value !== false)) {
        flags[option] = value === 'true';
      }
    }
    return { ...config, ...flags };
  }

  /**
   * Commands flip on/off values for inverted items, so reported states have to be flipped the same way
   * @param {object} item
   * @param {boolean} value
   */
  static applyInverted(item, value) {
    return this.getConfig(item).inverted === true ? !value : value;
  }

  /**
   * @param {object} item
   * @param {number} percent value of the openHAB item
   */
  static applyInvertedPercent(item, percent) {
    return this.getConfig(item).inverted === true ? 100 - percent : percent;
  }

  /**
   * @param {object} item
   */
  static getMetadata(item) {
    const config = this.getConfig(item);
    const itemType = item.groupType || item.type;
    const deviceName = config.name || item.label || item.name;
    const metadata = {
      id: item.name,
      type: this.type,
      traits: this.getTraits(item),
      name: {
        name: deviceName,
        defaultNames: [deviceName],
        nicknames: [deviceName, ...(item.metadata?.synonyms ? splitList(item.metadata.synonyms.value) : [])]
      },
      willReportState: false,
      roomHint: config.roomHint,
      structureHint: config.structureHint,
      deviceInfo: {
        manufacturer: 'openHAB',
        model: `${itemType}:${item.name}`,
        hwVersion: '3.0.0',
        swVersion: packageVersion
      },
      attributes: this.getAttributes(item),
      customData: {
        deviceType: this.name,
        itemType: itemType
      }
    };
    if (!!config.inverted === true) {
      metadata.customData.inverted = true;
    }
    if (!!config.checkState === true) {
      metadata.customData.checkState = true;
    }
    if (!!config.ackNeeded === true || !!config.tfaAck === true) {
      metadata.customData.ackNeeded = true;
    }
    // unquoted PINs in .items files arrive as numbers; Google sends the spoken PIN as a string
    const pin = [config.pinNeeded, config.tfaPin].find((value) => value || value === 0);
    if (pin !== undefined) {
      metadata.customData.pinNeeded = String(pin);
      if (config.pinOnDisarmOnly === true) {
        metadata.customData.pinOnDisarmOnly = true;
      }
    }
    if (config.waitForStateChange) {
      metadata.customData.waitForStateChange = parseInt(config.waitForStateChange);
    }
    if (this.supportedMembers.length) {
      const members = this.getMembers(item);
      metadata.customData.members = {};
      for (const member in members) {
        metadata.customData.members[member] = members[member].name;
      }
    }
    return metadata;
  }

  /**
   * @param {object} item
   */
  static getState(item) {
    return {};
  }

  /**
   * @returns {Array<object>}
   */
  static get supportedMembers() {
    return [];
  }

  /**
   * Gets supported members from an openHAB group item
   * @param {object} item - The openHAB item with potential members
   * @returns {object} Mapped members with their names and states
   */
  static getMembers(item) {
    const supportedMembers = this.supportedMembers;
    const members = {};
    // Early return if no members or supportedMembers
    if (!item.members?.length || !supportedMembers.length) {
      return members;
    }
    item.members.forEach((member) => {
      // Skip members without Google Assistant metadata
      if (!member.metadata?.ga?.value) {
        return;
      }
      const memberType = (member.groupType || member.type || '').split(':')[0];
      const gaValue = member.metadata.ga.value.toLowerCase();
      // Find matching supported member by type and name
      const matchedType = supportedMembers.find(
        (supportedMember) =>
          supportedMember.types.includes(memberType) && supportedMember.name.toLowerCase() === gaValue
      );
      if (matchedType) {
        members[matchedType.name] = {
          name: member.name,
          state: member.state,
          type: memberType
        };
      }
    });
    return members;
  }
}

module.exports = DefaultDevice;
