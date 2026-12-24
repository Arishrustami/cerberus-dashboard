# Cerberus Defense Grid

**Founder and developer: [Arish Rustami](https://github.com/Arishrustami)** · [Hermes Home Node](https://github.com/Arishrustami/hermes-home-node)

[Project page](https://arishrustami.github.io/cerberus-dashboard/) · **[Launch the interactive demo](https://arishrustami.github.io/cerberus-dashboard/demo.html)** · [Screenshot gallery](https://arishrustami.github.io/cerberus-dashboard/#gallery) · [Original command center](https://arishrustami.github.io/cerberus-dashboard/dashboard.html)

Cerberus brings security alerts, network activity and backup power into a rotating dashboard. Rustami’s design pairs hands-free monitoring with an operator’s view of power use: which devices are drawing power, how much the switch has reserved, and which connections need to stay available.

[![Fictional 24-port switch with measured power, reserved power and two UPS indicators](docs/switch.webp)](https://arishrustami.github.io/cerberus-dashboard/demo.html)

## Try a simulated outage

1. Open the demo and choose **Simulate outage**. The switch view opens and the first UPS changes to battery power.
2. Select **Display A** and choose **Simulate PoE off**. Check the measured total after closing the dialog.
3. Select the same port to restore simulated power. **Restore utility** changes the power source. Reloading resets all changes.

The demo advances every 12 seconds on larger displays. Press **P** to pause or resume, or use **←** and **→** to step through pages. Compact screens and reduced-motion preferences start paused.

| Overview | Traffic |
| --- | --- |
| [![Overview with sample feed and alert counts](docs/overview.webp)](docs/overview.webp) | [![Simulated network samples](docs/traffic.webp)](docs/traffic.webp) |
| **Port detail** | **Alert queue** |
| [![Individual port statistics](docs/ports.webp)](docs/ports.webp) | [![Fictional incident queue](docs/alerts.webp)](docs/alerts.webp) |

## Scope and privacy

This repository contains the **public presentation and simulation**. The private installation uses authenticated monitoring, feed freshness checks, alert escalation and recovery. The public site runs on static files with fictional data. There are no credentials, collector connections, live controls or production deployment instructions in the demo. It cannot monitor a network or predict real battery life.

The site uses no application analytics, advertising, tracking cookies or persistent browser storage. GitHub Pages may log requests for security. See [privacy and terms](https://arishrustami.github.io/cerberus-dashboard/#privacy), [security reporting](SECURITY.md) and [release history](CHANGELOG.md).

## Rights

© 2026 Arish Rustami. All rights reserved in eligible original contributions. AI-assisted development was used. Public visibility does not grant an open-source license. Existing licenses, applicable law and GitHub’s platform terms remain in effect. Third-party names and marks belong to their owners; no endorsement is implied. See [COPYRIGHT.md](COPYRIGHT.md).
