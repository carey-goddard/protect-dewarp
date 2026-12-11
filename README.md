# Protect Dewarp

Enable native fisheye dewarping for third-party ONVIF cameras in UniFi Protect.

**Status:** Experimental beta | **Licence:** MIT | **Developed by:** Goddard Business Solutions (GBS), Canada

## Overview

UniFi Protect supports third-party ONVIF cameras, but compatible third-party fisheye cameras may not expose the native dewarping controls available to UniFi cameras.

Protect Dewarp is a browser userscript that enables Protect's existing dewarping functionality for recognised fisheye cameras by modifying camera capability metadata within the browser.

No additional server, camera proxy, video transcoding or NVR firmware modification is required. The script does not introduce a separate authentication mechanism or grant access to cameras outside the user's existing Protect permissions.

## Features

- Native interactive fisheye dewarping.
- Live viewing and recorded playback.
- Local Protect access and remote access through `unifi.ui.com`.
- Automatic detection of recognised Hikvision fisheye model families.
- Browser-side processing with no telemetry or external service dependency.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome or Edge.
2. Open the userscript source in this repository and copy its contents.
3. Create a new script in Tampermonkey, replace the default contents and save.
4. For local access, replace `10.0.0.1` in the script's `@match` directive with your console's actual address.
5. Open UniFi Protect and refresh the page.
6. Open a supported fisheye camera and use Protect's native dewarping controls.

If navigating from another UniFi application into Protect, a full page refresh may be required to activate the script.

## Compatibility

### Confirmed testing

| Component | Result |
| --- | --- |
| UniFi Protect 7.4 | Tested |
| Hikvision DS-2CD2955FWD-IS | Tested |
| Local live view and playback | Tested |
| Remote live view and playback | Tested |
| Remote camera settings save and persistence after disabling the script | Tested |

Testing is limited to the developer's environment and is not a guarantee of compatibility with other installations.

### Additional recognised model families

The userscript includes the following additional Hikvision model prefixes. Detection does not establish dewarping compatibility; these models require individual validation.

| Model prefix | Model prefix |
| --- | --- |
| DS-2CD2935FWD | DS-2CD6332FWD |
| DS-2CD2955G0 | DS-2CD3956G2 |
| DS-2CD6362F (including DS-2CD6362F-IV) | DS-2CD6365G0 |
| DS-2CD6365G1 | DS-2CD6W65G1 |
| DS-2XM6365G0 | DS-2CD6395G2 |
| DS-2CD63C2F | DS-2CD63C5G0 |
| DS-2CD63C5G1 | DS-2XM63C5G0 |
| DS-2CD63165G1 | DS-2CD63165G2 |

Other manufacturers are not currently included in the automatic detection list.

## How it works

For local access, the script intercepts Protect bootstrap responses through Fetch and XMLHttpRequest and adjusts fisheye capability metadata for recognised cameras.

For remote access, it discovers the relevant Protect React component and hooks its rendering method to apply the same capability changes.

The script enables the existing fisheye capability, disables the conflicting PTZ capability in the browser-side metadata and supplies mounting position information. It does not implement its own dewarping engine.

## Known limitations

- Recognised cameras default to ceiling mounting.
- The camera must provide a suitable circular fisheye image.
- Only the listed model families are automatically detected.
- Protect updates may break the script because it relies on undocumented internal behaviour.
- Camera configuration writes are not explicitly isolated from modified capability metadata. Remote settings persistence has been tested, but other configurations and local settings writes require further validation.
- Long-term recording reliability and broader camera compatibility have not been established.
- This is currently a userscript, not a standalone browser extension.

## Troubleshooting

- Verify that Tampermonkey and the userscript are enabled.
- Confirm the current Protect URL matches one of the script's `@match` directives.
- Refresh Protect after navigating from another UniFi application.
- Check the browser developer console for messages beginning with `[GBS Dewarp]`.
- Confirm that the camera model is recognised and its stream contains a circular fisheye image.
- If unexpected behaviour occurs, disable the userscript and refresh Protect. Verify normal camera operation and any settings changed while the script was active.

## Contributing

Camera compatibility reports, bug reports and pull requests are welcome. When reporting an issue, include:

- Camera manufacturer and exact model.
- UniFi Protect version and console model.
- Browser and userscript version.
- Local or remote access method.
- Whether live view and playback work.
- Relevant, sanitised console errors.

Do not submit credentials, session tokens, private console URLs, customer information or identifiable surveillance footage.

## Roadmap

- Broader third-party fisheye camera compatibility.
- Manual camera selection and per-camera mounting configuration.
- Improved handling of single-page application navigation.
- Standalone Chrome and Edge extension.

## Disclaimer

Protect Dewarp is an independent community project. It is not affiliated with, endorsed by or supported by Ubiquiti Inc. UniFi and UniFi Protect are trademarks of their respective owners.

This project relies on undocumented application behaviour and may stop working after updates. Use it at your own risk, review applicable vendor terms and validate it in a non-critical environment before relying on it in production. It is provided without warranty or guaranteed support.

## Licence

Released under the MIT Licence. See [LICENSE](LICENSE) for details.

Copyright (c) 2026 Goddard Business Solutions.
