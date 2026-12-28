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
const app = require('actions-on-google').smarthome();
const OpenHAB = require('./openhab.js');
const ApiHandler = require('./apihandler.js');
const config = require('./config.js');

// the handler holds the user's token, so every request gets its own
const createOpenHAB = () => new OpenHAB(new ApiHandler(config));

app.onDisconnect(() => createOpenHAB().onDisconnect());
app.onExecute((body, headers) => createOpenHAB().onExecute(body, headers));
app.onQuery((body, headers) => createOpenHAB().onQuery(body, headers));
app.onSync((body, headers) => createOpenHAB().onSync(body, headers));

exports.openhabGoogleAssistant = app;
