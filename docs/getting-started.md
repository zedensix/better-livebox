# Getting started

From nothing to your Livebox in a better interface, in about five minutes.

You need a machine on the same network as the Livebox that stays on (a NAS, a
Raspberry Pi, a home server), with [Docker](https://docs.docker.com/engine/install/)
and git, and the admin password of your Livebox: the one you use on Orange's own
interface at `http://192.168.1.1`.

## 1. Get the code

```bash
git clone https://github.com/zedensix/better-livebox.git
cd better-livebox
```

## 2. Configure it

Copy the example file, and generate a secret:

```bash
cp .example.env .env
openssl rand -base64 32
```

In `.env`, paste the secret after `AUTH_SECRET=` and set `ORIGIN` to the address
you will open, with your machine's own:

```bash
ORIGIN=http://192.168.1.20:3000
```

Keep `AUTH_SECRET` safe: it
encrypts the passwords you store, and changing it makes them unreadable.
[Configuration](configuration.md) lists every variable.

## 3. Start it

```bash
docker compose up -d
```

The image runs on x86 and ARM machines, a Raspberry Pi included. If it can't be
pulled, Compose builds it from the source, which takes a few minutes.

## 4. Prove it's yours

Open the address you put in `ORIGIN`. A new instance asks for a 6-digit code that
only someone with access to the server can read:

```bash
docker compose logs app
```

Look for the line starting with `Setup code`. It is valid for 15 minutes, and
the page can print a new one.

## 5. Create the account and link the Livebox

Choose the email and password of the only account, the administrator. Then give
the Livebox's address and admin password: they are checked against the router
straight away, and the password is stored encrypted.

The interface follows your browser's language, English or French. To pick
another, use the list on the sign-in page or under **Settings → Account**.

![The dashboard](images/dashboard.webp)

## Next

- [Put it behind HTTPS](deployment.md#https), needed for passkeys and AI
  assistants.
- [Choose how you sign in](authentication.md).
- [See what you can change](managing-the-livebox.md) on the router.
