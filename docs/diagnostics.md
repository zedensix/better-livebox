# Diagnostics

The page runs its checks on fresh data each time you open it, and gives advice
when one fails. AI assistants and scripts can run the same ones.

![Diagnostics](images/diagnostics.webp)

| Group         | Check                    | What it looks at                                    |
| ------------- | ------------------------ | --------------------------------------------------- |
| Internet      | Orange link              | The link between the Livebox and Orange             |
| Internet      | Public IPv4 address      | Whether you have a public IPv4 address              |
| Internet      | IPv6                     | Whether an IPv6 prefix is delegated to your network |
| Internet      | Livebox DNS              | Whether the Livebox resolves names, and how fast    |
| Internet      | Internet access          | The time to connect to a public server              |
| Local network | Wi-Fi                    | Whether it is on and working                        |
| Local network | DHCP addresses           | How many addresses are left to hand out             |
| Security      | Firewall                 | The IPv4 and IPv6 levels                            |
| Security      | Exposure to the internet | Port forwarding rules, UPnP and DMZ                 |
| Livebox       | Stability                | Uptime, and restarts after a crash                  |
| Livebox       | Memory                   | How much is used                                    |

The DNS and internet checks run from the machine hosting Better Livebox: they
contact the Livebox's DNS server, `1.1.1.1` and `9.9.9.9`. If they fail but your
devices work, look at that machine's connection first.

A check marked **Unknown** couldn't run, usually because the Livebox didn't
answer.
