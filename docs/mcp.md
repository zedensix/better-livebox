# AI assistants

Better Livebox is also an [MCP](https://modelcontextprotocol.io) server: an
assistant can look at your network, find out what is wrong and change settings.

- "Why is my internet slow?"
- "Which devices are connected that I haven't named?"
- "Open port 25565 to the home server."
- "Turn the guest Wi-Fi on for the evening."

## Connect it

You need [HTTPS](deployment.md#https), and an address the assistant can reach:
one that runs in the cloud can't see a server that only exists at home.

1. In the assistant, add a custom connector with this address:

   ```text
   https://livebox.example.com/mcp
   ```

2. It opens Better Livebox. Sign in and approve the access.

Connected assistants are listed on the **Applications** page, where you can
revoke them.

## What it can do

The tools are the operations of the [REST API](api.md). Those that can cut or
expose something (turning the Wi-Fi off, blocking a device, changing the DHCP
range, setting a DMZ, restarting) are marked destructive, so that the assistant
can ask you first. Whether it does is up to the assistant.

It never sees a Wi-Fi password, and can't do a factory reset.
