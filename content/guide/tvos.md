---
title: Developing with tvOS
description: Build NativeScript apps for Apple TV with the same TypeScript, CSS and native APIs you use on iOS.
contributors:
  - NathanWalker
  - LorenzGit
---

Starting with NativeScript 9.2, you can build, run and test apps on [Apple TV](https://developer.apple.com/tvos/). The tvOS runtime, `@nativescript/tvos`, is a sibling of `@nativescript/ios`. Most of what you know about NativeScript on iOS carries over: UIKit views, CSS, `@nativescript/core` and direct access to native APIs.

::: info Note
You will need macOS with [Xcode](https://developer.apple.com/xcode/) and the tvOS platform installed. To run on a physical Apple TV, you also need an [Apple developer account](https://developer.apple.com/programs/enroll/).
:::

## Prerequisites

1. Install the latest NativeScript CLI (9.2 or newer):

```bash
npm install -g nativescript@latest
```

2. Install the tvOS platform and simulator runtime, either from **Xcode > Settings > Components** or from the terminal:

```bash
xcodebuild -downloadPlatform tvOS
```

3. Confirm an Apple TV simulator is available:

```bash
xcrun simctl list devices available | grep "Apple TV"
```

## Add tvOS to a project

A tvOS app is a regular NativeScript project with the tvOS runtime added as a dev dependency:

```json
{
  "dependencies": {
    "@nativescript/core": "~9.2.0"
  },
  "devDependencies": {
    "@nativescript/tvos": "~9.2.0",
    "@nativescript/webpack": "~5.0.0"
  }
}
```

Then add the platform:

```bash
ns platform add tvos
```

tvOS builds work with both `@nativescript/vite` and `@nativescript/webpack`. Both bundlers define `__TVOS__` and resolve `.tvos` files, falling back to `.ios` (see [Platform-specific code](#platform-specific-code)).

### App_Resources for tvOS

tvOS apps read their native configuration from `App_Resources/tvOS`, next to your existing `iOS` and `Android` folders. tvOS does not reuse the `Info.plist` or `build.xcconfig` from `App_Resources/iOS`. If `App_Resources/tvOS` does not exist, `ns platform add tvos` creates it with these defaults:

`App_Resources/tvOS/build.xcconfig`

```
TVOS_DEPLOYMENT_TARGET = 15.0
```

Set `TVOS_DEPLOYMENT_TARGET` to the lowest tvOS version your app supports. Current Xcode releases accept 15.0 or newer.

`App_Resources/tvOS/Info.plist`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>en</string>
  <key>CFBundleDisplayName</key>
  <string>${PRODUCT_NAME}</string>
  <key>CFBundleExecutable</key>
  <string>${EXECUTABLE_NAME}</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>${PRODUCT_NAME}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0.0</string>
  <key>CFBundleVersion</key>
  <string>1.0.0</string>
  <key>LSRequiresIPhoneOS</key>
  <true/>
  <key>UIApplicationSceneManifest</key>
  <dict>
    <key>UIApplicationPreferredDefaultSceneSessionRole</key>
    <string>UIWindowSceneSessionRoleApplication</string>
    <key>UIApplicationSupportsMultipleScenes</key>
    <false/>
  </dict>
</dict>
</plist>
```

`UIApplicationSceneManifest` is required: apps built with current tvOS SDKs must use the UIScene life cycle and stop at launch without it. You don't need `UIDeviceFamily`, because the tvOS project template already targets Apple TV (`TARGETED_DEVICE_FAMILY = 3`).

Files in `App_Resources/tvOS` are copied into the tvOS app the same way `App_Resources/iOS` files are for iOS, so put tvOS app icons and other assets here.

## Run on the Apple TV Simulator

```bash
ns run tvos --emulator
```

The CLI boots an Apple TV simulator if none is running, builds the app, installs it and keeps watching your sources for changes.

To build without running:

```bash
ns build tvos --emulator
```

tvOS simulator builds are arm64 only. There is no x86_64 tvOS slice, so an Apple silicon Mac is required.

## Run on a physical Apple TV

Pair your Apple TV with your Mac first: on the Apple TV open **Settings > Remotes and Devices > Remote App and Devices**, then in Xcode open **Window > Devices and Simulators** and pair it. Paired TVs appear in:

```bash
xcrun devicectl list devices
```

Run on a TV by name, UDID or CoreDevice identifier:

```bash
ns run tvos --device "Living Room"
```

Device builds need signing. Set your team in `App_Resources/tvOS/build.xcconfig` (`DEVELOPMENT_TEAM = ABCDE12345`) or pass `--team-id`.

On a physical Apple TV the CLI deploys through Apple's CoreDevice (`devicectl`). It builds, installs and launches the app, and with watch mode enabled it rebuilds and reinstalls when your sources change. Over this connection:

- HMR is not available; each change triggers a full rebuild and reinstall.
- The debugger cannot attach, and app console output is not streamed to the terminal.
- The Apple TV must be awake to launch the app.
- `ns device` does not list network-paired Apple TVs; use `xcrun devicectl list devices` instead.

Pass `--no-watch` for a single deploy.

## Build for the App Store

```bash
ns build tvos --for-appstore --release
```

`--for-appstore` builds for device and exports a distribution-signed IPA that you can upload with Xcode or Transporter.

## Platform-specific code

Inside `@nativescript/core`, tvOS counts as an iOS platform, so iOS code paths run on Apple TV unless you opt out:

- `isIOS` is `true` on tvOS.
- `isTvOS` (exported from `@nativescript/core`) is `true` only on tvOS.
- `Device.os` returns `'tvOS'`.

```ts
import { Device, isTvOS } from '@nativescript/core'

if (isTvOS) {
  console.log('Running on', Device.os) // tvOS
}
```

The bundler also defines `__TVOS__`, so tvOS-only code can be removed from other builds:

```ts
if (__TVOS__) {
  // tvOS only
}
```

`__APPLE__` is `true` on tvOS.

### Platform-specific files

A `.tvos` file takes precedence over its `.ios` counterpart when building for tvOS, and `.ios` files are used when no `.tvos` variant exists:

```
home.ios.ts    // iOS, and tvOS when home.tvos.ts is absent
home.tvos.ts   // tvOS only
home.android.ts
```

The same applies to `.css` and `.xml` files.

### XML

Scope parts of a view template to tvOS with a `<tvos>` block, or set a property only on tvOS with the `tvos:` prefix:

```xml
<tvos>
  <Label text="Only on Apple TV" />
</tvos>
<Label tvos:fontSize="48" text="Larger on the TV" />
```

`<ios>` blocks do not render on tvOS. Use `<apple>` for content shared by iOS, visionOS and tvOS.

### CSS

The root view gets an `.ns-tvos` class, which you can use to scope styles:

```css
.ns-tvos Label {
  font-size: 32;
}
```

## Plugins

Plugins do not need a separate tvOS folder. The CLI uses a plugin's `platforms/ios` native code (CocoaPods, Swift Package Manager and source files) for tvOS builds. A plugin works on tvOS only if its native code and the native APIs it calls are available on tvOS. If a pod or Swift package does not declare tvOS support, the build fails.

## Designing for the TV

Apple TV has no touch screen. Users move focus with the Siri Remote or a game controller, and the system focus engine highlights the focused view. Standard controls such as `Button`, `TextField` and `ListView` cells are focusable by default.

Some UIKit controls do not exist on tvOS, so these NativeScript components are not available on Apple TV:

- `DatePicker` and `TimePicker` (`UIDatePicker`)
- `Switch` (`UISwitch`)
- `Slider` (`UISlider`)
- `ListPicker` (`UIPickerView`)
- `WebView` (WebKit is not available on tvOS; creating one throws an error)

Use focusable alternatives, such as a `ListView` of choices or `Button`s that change a value, in tvOS-specific views.

Apple's [Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos) guidelines cover layout at 10-foot viewing distances, focus and the remote.

## Unit testing

`ns test tvos` runs your tests in the tvOS Simulator. It requires the Vitest runner:

```bash
ns test init --framework vitest
ns test tvos --emulator
```

The older Karma runner does not support tvOS.
