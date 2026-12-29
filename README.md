# openHAB Google Assistant

This is the fulfillment service behind the openHAB integration for Google Home and Google Assistant.
It is a Node.js HTTP function running on [Cloud Run functions](https://cloud.google.com/functions).

A request flows like this:

1. Google sends a smart home intent (`SYNC`, `QUERY`, `EXECUTE` or `DISCONNECT`) to the function, together with the user's access token.
1. The function calls the openHAB REST API through [openHAB Cloud](https://github.com/openhab/openhab-cloud) with that token.
1. openHAB Cloud forwards the call to the user's openHAB server.

## Using openHAB with Google Assistant

You don't need anything from this page. Use the official integration with [myopenHAB.org](https://www.myopenhab.org) and follow the [usage documentation](docs/USAGE.md), which covers linking, item configuration and voice commands.

The rest of this page is for developers and for people running their own integration.

## Development

You need Node.js 22 or newer. CI and the deployed function use Node.js 26.

```shell
npm install
npm test
npm run lint
npm run fix   # apply automatic lint and format fixes
```

To run the function locally against an openHAB Cloud instance:

```shell
OH_HOST=myopenhab.org OH_PORT=443 OH_PATH=/rest/items/ npm start
```

The server listens on port 3000. Set `OH_SERVER_PORT` to change it.
It expects the same requests Google sends, including an `Authorization: Bearer <token>` header for anything that reaches openHAB.

## Running your own integration

You need:

* your own openHAB Cloud instance, reachable over HTTPS, with access to its database
* a Google Cloud project with billing enabled
* the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install)

### 1. Register an OAuth client in openHAB Cloud

Choose a client ID and a long random client secret, for example with `openssl rand -hex 32`.

Open the database of your openHAB Cloud instance with `mongosh`. With the openHAB Cloud Docker Compose setup, that is `docker compose exec mongodb mongosh openhab`. Then run:

```javascript
db.oauth2clients.insertOne({ name: 'Google Assistant', clientId: '<CLIENT_ID>', clientSecret: '<CLIENT_SECRET>', active: true })
db.oauth2scopes.insertOne({ name: 'google-assistant', description: 'Access for Google Assistant', valid: true })
```

`active` and `valid` are required. openHAB Cloud ignores entries without them.

### 2. Deploy the function

Enable the APIs:

```shell
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com logging.googleapis.com --project=<PROJECT_ID>
```

In new projects, the account that builds the function often lacks the permission to do so. Grant it to the default Compute Engine service account:

```shell
gcloud projects add-iam-policy-binding <PROJECT_ID> \
  --member=serviceAccount:<PROJECT_NUMBER>-compute@developer.gserviceaccount.com \
  --role=roles/cloudbuild.builds.builder
```

You find the project number with `gcloud projects describe <PROJECT_ID>`.

Deploy from the repository root:

```shell
gcloud functions deploy openhabGoogleAssistant \
  --gen2 \
  --project=<PROJECT_ID> \
  --region=us-central1 \
  --runtime=nodejs26 \
  --source=functions \
  --entry-point=openhabGoogleAssistant \
  --trigger-http \
  --allow-unauthenticated \
  --memory=256Mi \
  --timeout=180s \
  --set-env-vars=OH_HOST=<YOUR_OPENHAB_CLOUD_HOST>,OH_PORT=443,OH_PATH=/rest/items/
```

* `OH_HOST` is a host name without `https://`.
* `--allow-unauthenticated` is required because Google calls the function without Google Cloud credentials. The user's openHAB Cloud token protects the data.

The function URL is `https://us-central1-<PROJECT_ID>.cloudfunctions.net/openhabGoogleAssistant`. Check it with:

```shell
curl -X POST <FUNCTION_URL> -H 'Content-Type: application/json' \
  -d '{"requestId":"1","inputs":[{"intent":"action.devices.SYNC"}]}'
```

Without a token, the expected answer contains `"errorCode":"authExpired"`.

If you still have a 1st gen function, follow Google's [upgrade guide](https://cloud.google.com/functions/1stgendocs/migrating/upgrade-gen1-functions) first. It keeps the function URL.

### 3. Create the integration

In the [Google Home Developer Console](https://console.home.google.com), create a project and add a cloud-to-cloud integration, as described in [Google's guide](https://developers.home.google.com/cloud-to-cloud/integration/create).

| Setting | Value |
| --- | --- |
| Cloud fulfillment URL | your function URL |
| Client ID and client secret | the values from step 1 |
| Authorization URL | `https://<YOUR_OPENHAB_CLOUD_HOST>/oauth2/authorize` |
| Token URL | `https://<YOUR_OPENHAB_CLOUD_HOST>/oauth2/token` |
| Scope | `google-assistant` |

The console also asks for a name, device types and an app icon. You don't need to submit the integration for certification to use it yourself.

### 4. Link and test

1. In the Developer Console, open your integration's test page and start a test. See [Test a cloud-to-cloud integration](https://developers.home.google.com/cloud-to-cloud/test).
1. In the Google Home app, signed in with the same Google account, [link a service](https://support.google.com/googlehome/answer/9159862) and pick your integration. Test integrations are marked `[test]`.
1. Sign in to your openHAB Cloud instance and allow access.

To let another Google account test the integration, give it access to the Google Cloud project. That account then has to open the integration in the Developer Console and start a test itself, before the integration shows up in its Google Home app.

After changing item metadata, say "Hey Google, sync my devices".

## Maintaining the official integration

The CI/CD workflow deploys from Git:

| Trigger | Deploys |
| --- | --- |
| pushing a tag | `openhabGoogleAssistant_test` |
| publishing a release | `openhabGoogleAssistant` (production) |

* Pushing a tag also creates a draft release with the tag's name. Publishing any release deploys to production, so delete drafts for test tags.
* The function URL is registered with Google. Don't rename the production function or move it to another region.
* The test function is not public. Call it with `-H "X-Serverless-Authorization: Bearer $(gcloud auth print-identity-token)"`.

## Logs and troubleshooting

```shell
gcloud functions logs read openhabGoogleAssistant --gen2 --region=us-central1 --project=<PROJECT_ID> --limit=50
```

* **"Unknown scope" while linking:** check that the `google-assistant` scope exists with `valid: true`, see step 1.
* **Linking fails at sign-in:** check that the OAuth client has `active: true` and that the client ID and secret match.
* **The function answers 403:** it is not public. Deploy with `--allow-unauthenticated`.

## Limitations

* Report State is not implemented. Devices are announced with `willReportState: false`.
