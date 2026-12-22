# TODO

The only backlog. Each entry is a `- [ ]` checkbox: put `**[WIP]**` after the
box while it's being worked on, and delete the entry once it's done.

## Small

- [ ] The dashboard's RAM card reads "698 KB / 1.88 MB": `DeviceInfo.MemoryStatus`
  answers in kilobytes and `formatBytes` treats them as bytes.
- [ ] The sign-in logs the Livebox session context id at debug level.
- [ ] `/devices/map` overflows by 24px at 390px wide (connector lines), its nodes
  overlap on phones, and the map is capped with `max-w-4xl`.
- [ ] `/api/docs` is Scalar's English page with its "Ask AI", "Generate MCP" and
  "Deploy" chrome: hide those through its configuration.

## Medium

- [ ] None of the router writes has run against a real Livebox yet: adding,
  editing and deleting a port forwarding rule, UPnP, setting and removing the
  DMZ, the DHCP range, adding and deleting a static lease, the firewall level,
  the ping answer, the Wi-Fi switch, name, password and channel, the guest
  network and its timer, WPS, blocking a device and the restart. The parameters
  follow the Livebox 7 API docs and LiveboxMonitor; try each once from the UI.
- [ ] Single sign-on, the email link and the email code haven't run against a
  real OpenID provider or SMTP server yet: try Pangolin or Authentik, and an
  SMTP account, once each.
- [ ] Forgetting the admin password with no other method on locks you out: add a
  reset through the server log, like the setup code.
