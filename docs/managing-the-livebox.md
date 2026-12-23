# Managing the Livebox

Changes apply to the router at once. Better Livebox keeps the router's answers
for up to five minutes, so a change made in Orange's interface can take that long
to show.

## Devices

The list shows what is connected and what has been. Open a device to rename it,
change its type, give it a fixed address or see its open ports. **Categorize**
guesses the type of the devices the Livebox couldn't identify from their names.

![The devices](images/devices.webp)

The map places Wi-Fi devices around the router by signal quality.

![The Wi-Fi map](images/map.webp)

### Block a device

A blocked device loses internet access until you allow it again. Don't block the
one you are using.

## Wi-Fi

![Wi-Fi settings](images/wifi.webp)

- **Name, password and channel** can be changed for one band, or the name and
  password for all of them. The devices concerned have to join again.
- Giving one band a different name turns off the Livebox's "same name on every
  band" mode.
- **Guest network**: internet only, with its own name and password, and an
  optional delay after which it turns itself off. The form always shows "Never"
  for that delay, even when one is running.
- **Turning the Wi-Fi off** from a wireless device cuts you off too: you will
  need a cable or the button on the Livebox to turn it back on.

A stored Wi-Fi password is never shown.

## Port forwarding

![Port forwarding](images/ports.webp)

Rules you created can be edited or deleted. Those opened by a device through UPnP
are read-only. Renaming a rule deletes it and creates it again; if the Livebox
refuses the new one, the old one is put back.

**UPnP** lets consoles and software open the ports they need. The **DMZ** sends
every connection that no rule catches to a single device, which exposes it fully:
use a rule instead whenever you can.

## DHCP

Set the range and duration of the addresses handed out, and reserve one for a
device that must keep it. The range has to stay inside the Livebox's network and
can't contain its own address. Only turn the DHCP server off if another one takes
over: new devices would no longer get an address.

## Firewall

The levels are the Livebox's own, for IPv4 and IPv6. **Medium** is Orange's
default. You can also choose whether the router answers pings from the internet.

![The firewall](images/firewall.webp)

## Restart

Under **Settings → Livebox**. Internet, Wi-Fi, phone and TV are down for a few
minutes. A factory reset is deliberately not available.
