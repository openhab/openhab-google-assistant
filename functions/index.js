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
 * Main entry point for incoming intents from Google Assistant.
 *
 * @author Mehmet Arziman - Initial contribution
 * @author Michael Krug - Rework
 *
 */
const OpenHAB = require('./openhab.js');
const ApiHandler = require('./apihandler.js');
const config = require('./config.js');
const { describeError } = require('./utilities.js');

const INTENT_HANDLERS = {
  'action.devices.SYNC': 'onSync',
  'action.devices.QUERY': 'onQuery',
  'action.devices.EXECUTE': 'onExecute',
  'action.devices.DISCONNECT': 'onDisconnect'
};

// the handler holds the user's token, so every request gets its own
const createOpenHAB = () => new OpenHAB(new ApiHandler(config));

/**
 * HTTP entry point. The request body is never logged, it may carry PINs.
 */
exports.openhabGoogleAssistant = async (request, response) => {
  try {
    const intent = request.body?.inputs?.[0]?.intent;
    if (!Object.hasOwn(INTENT_HANDLERS, intent)) {
      throw new Error('unknown intent');
    }
    const result = await createOpenHAB()[INTENT_HANDLERS[intent]](request.body, request.headers);
    response.status(200).json(result);
  } catch (error) {
    console.error(`openhabGoogleAssistant - request failed: ${describeError(error)}`);
    response.status(500).json({ error: 'internal error' });
  }
};
