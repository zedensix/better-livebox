# REST API

Everything the interface does to the router is available over HTTP.

## Get a token

Create an application on the **Applications** page. Give it read access, write
access, or both. You get a client ID and a client secret, shown once.

![Applications](images/applications.webp)

Exchange them for an access token, valid for one hour:

```bash
curl -u "$CLIENT_ID:$CLIENT_SECRET" \
  -d grant_type=client_credentials \
  https://livebox.example.com/oauth/token
```

## Call it

```bash
curl -H "Authorization: Bearer $TOKEN" \
  https://livebox.example.com/api/v1/devices
```

Turn on the guest Wi-Fi for two hours:

```bash
curl -X PUT -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"enabled": true, "hours": 2}' \
  https://livebox.example.com/api/v1/wifi/guest
```

Every endpoint is described on your own instance at `/api/docs`, from the OpenAPI
spec at `/api/openapi.json`.

## Good to know

- Changes apply to the router at once, without confirmation.
- Wi-Fi passwords can be set, never read.
- A factory reset is not available.
- Deleting an application revokes its tokens.
