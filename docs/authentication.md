# Authentication

There is one account, the administrator, created at setup. Under **Settings →
Sign-in** you choose the ways to sign in to it. You can't turn off the last one
that works for you.

![Sign-in settings](images/sign-in-settings.webp)

## Password and passkeys

Both are on by default. Add a passkey (Face ID, Windows Hello, a security key)
from **Settings → Account**. Browsers only allow them over
[HTTPS](deployment.md#https) or on `localhost`.

## Email link or code

Set your SMTP server under **Settings → Email** and send yourself a test. You
can then turn on:

- a link that signs you in when you open it;
- a 6-digit code to type.

Both work once and expire after 10 minutes.

## Single sign-on

Any OpenID Connect provider works: Pocket ID, Pangolin, Authentik, Keycloak,
Google.

1. In your provider, create a client with this callback URL, where `pocket-id`
   is the name you will give the provider, in lowercase with hyphens:

   ```text
   https://livebox.example.com/api/auth/callback/pocket-id
   ```

2. Under **Settings → Sign-in**, add the provider with its discovery URL
   (ending in `/.well-known/openid-configuration`), client ID and client secret.
3. Sign out, then use its button on the sign-in page.

It opens the account that has the same email, and never creates one: someone else
from your provider is refused.

## Forgotten password

On the sign-in page, choose **Forgot your password?**, then print a code in the
server's log and read it:

```bash
docker compose logs app
```

Enter it with your new password within 15 minutes. Every device is signed out.

The link is there as long as password sign-in is on.
