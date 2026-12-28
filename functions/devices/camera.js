const DefaultDevice = require('./default.js');
const { splitList } = require('../utilities.js');

class Camera extends DefaultDevice {
  static get type() {
    return 'action.devices.types.CAMERA';
  }

  static getTraits() {
    return ['action.devices.traits.CameraStream'];
  }

  static getAttributes(item) {
    const config = this.getConfig(item);
    return {
      cameraStreamSupportedProtocols: splitList(config.protocols || 'hls,dash,smooth_stream,progressive_mp4'),
      cameraStreamNeedAuthToken: !!config.token,
      cameraStreamNeedDrmEncryption: false
    };
  }

  static get requiredItemTypes() {
    return ['String'];
  }
}

module.exports = Camera;
