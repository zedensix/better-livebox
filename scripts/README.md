# Livebox API Discovery Scripts

## discover-api.ts

Comprehensive script to discover and document available Livebox API endpoints.

### Usage

```bash
# Discover all known endpoints and generate reports
bun scripts/discover-api.ts

# Test a specific endpoint
bun scripts/discover-api.ts --service NMC --method getWANStatus

# Test custom service
bun scripts/discover-api.ts --service Firewall --method getPortForwarding
```

### Environment Variables

Set your Livebox password before running:

```bash
export LIVEBOX_PASSWORD='your-password-here'
```

### Output

The script generates three files in `scripts/output/`. They hold your router's
raw answers (public IP, serial number, MAC addresses, device names), so git
ignores them: don't share them as is.

1. **discovery-results.json** - Full JSON results with all data
2. **discovered-types.ts** - TypeScript type definitions ready to use
3. **discovery-report.md** - Human-readable markdown report

### Adding New Services

Edit `KNOWN_SERVICES` array in the script to add more endpoints to test:

```typescript
{ service: "YourService", method: "yourMethod", description: "Description" }
```

## Tips for Discovery

Common Livebox service patterns:

- `NMC.*` - Network Management Center services
- `DeviceInfo.*` - Device and system information
- `Firewall.*` - Firewall and port configuration
- `NeMo.Intf.*` - Network interfaces
- `DHCPv4.*` - DHCP server configuration
- `VoiceService.*` - VoIP/phone services

Common methods:

- `get` - Retrieve current configuration/status
- `set` - Update configuration
- `getDevices` - List devices
- `find` - Search with criteria
