# Troubleshooting

## The setup code is refused

It is valid for 15 minutes and dropped after five wrong tries. Print a new one
from the page and read the last `Setup code` line of the log.

## I'm sent back to the sign-in page

On plain HTTP, `ORIGIN` must be set to the exact address you open, port included.
Without it the server assumes HTTPS, and the browser drops the session.

## "Cross-site POST requests are forbidden"

Your reverse proxy doesn't pass the original `Host` header. With nginx:

```nginx
proxy_set_header Host $host;
```

## The Livebox can't be reached

- Open its address from the machine running Better Livebox:
  `curl -I http://192.168.1.1`.
- Check the address and password under **Settings → Livebox**. They can't be
  changed there when `LIVEBOX_URL` or `ADMIN_PASSWORD` is set.
- The password is the one of Orange's interface, not your Orange account's.

## Stored passwords can't be read

`AUTH_SECRET` changed. Put the old one back, or enter the Livebox, SMTP and SSO
secrets again.

## I forgot my password

See [Forgotten password](authentication.md#forgotten-password).

## The provider refuses the sign-in

The callback URL must match exactly, with the scheme and host of `ORIGIN`. "No
account uses this email here" means that the email of your account at the
provider isn't the one of your Better Livebox account.
