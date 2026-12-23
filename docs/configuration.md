# Configuration

Better Livebox reads a handful of environment variables. Everything else (email,
sign-in methods, the Livebox's password) is set from the interface.

| Variable          | Default                          | What it does                                                                                                             |
| ----------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `AUTH_SECRET`     | none, **required**               | Signs sessions and encrypts the stored secrets. At least 32 characters.                                                  |
| `ORIGIN`          | the request's address            | The public URL, like `https://livebox.example.com`. Set it on plain HTTP, where the server would otherwise assume HTTPS. |
| `LIVEBOX_URL`     | `http://192.168.1.1`             | The Livebox's address. Overrides the one entered in the interface.                                                       |
| `ADMIN_PASSWORD`  | none                             | The Livebox's admin password. Overrides the one entered in the interface.                                                |
| `DATA_PATH`       | `data/better-livebox.sqlite`     | The SQLite file. The Docker image keeps it in the `/data` volume.                                                        |
| `HOST`            | `0.0.0.0`                        | The address to listen on.                                                                                                |
| `PORT`            | `3000`                           | The port to listen on.                                                                                                   |
| `BODY_SIZE_LIMIT` | `512K`, `2M` in the Docker image | The largest request accepted. The speed test sends 1 MB at a time.                                                       |

## With Docker Compose

Add them under `environment` in your `compose.yaml`, then run
`docker compose up -d` again. To use another port, change the first number in
`ports` (`8080:3000`) and the port in `ORIGIN`.

## About AUTH_SECRET

It encrypts the Livebox's password, the SMTP password and the SSO client
secrets. If you lose or change it, everyone is signed out and those secrets have
to be entered again.
