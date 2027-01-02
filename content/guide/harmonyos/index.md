---
title: Developing for HarmonyOS
description: Build native HarmonyOS apps with NativeScript, ArkUI and direct access to ArkTS and C APIs.
contributors:
  - triniwiz
---

NativeScript can target HarmonyOS in addition to Android and iOS. JavaScript runs on the app's main thread, next to ArkTS. You can import the system's ArkTS modules (`@kit.*`, `@ohos.*`), call the C APIs of the HarmonyOS SDK directly, and use your own ArkTS and C/C++ code. `@nativescript/core` UI components render as native [ArkUI](https://developer.huawei.com/consumer/en/arkui/) components.

```ts
import { deviceInfo } from '@kit.BasicServicesKit' // ArkTS
import { host } from 'ns:arkts'

console.log(deviceInfo.marketName)
console.log(getpid()) // C

host.uiContext.getPromptAction().showToast({ message: 'Hello' })
```

::: warning Experimental
The HarmonyOS platform is experimental. APIs, tooling and requirements may change between releases, and some features available on Android and iOS are not implemented yet (see [Known limitations](#known-limitations)). So far it has been tested on OpenHarmony emulators, not on HarmonyOS devices. Please report issues on [GitHub](https://github.com/NativeScript/NativeScript/issues) or in [our Community Discord](https://nativescript.org/discord).
:::

## Requirements

- macOS, Windows or Linux with [DevEco Studio](https://developer.huawei.com/consumer/en/deveco-studio/) or Huawei's command line tools.
- A device or emulator with HarmonyOS 5.0.0 (API 12) or later. Phones, tablets, 2-in-1 devices and watches are supported.

Follow the [HarmonyOS setup guide](/setup/harmonyos) to prepare your environment.

## Adding HarmonyOS to a project

The HarmonyOS runtime is distributed as the [`@nativescript/harmonyos`](https://www.npmjs.com/package/@nativescript/harmonyos) package:

```bash
ns platform add harmonyos
```

This adds `@nativescript/harmonyos` to the `devDependencies` of your `package.json`. You can also install it directly:

```bash
npm install --save-dev @nativescript/harmonyos
```

The CLI creates a DevEco Studio project in `platforms/harmonyos` the first time you prepare, build or run the app for HarmonyOS. If the project has no `App_Resources/HarmonyOS` folder, the CLI adds the default one.

::: tip
HarmonyOS support requires versions of `@nativescript/core` and `@nativescript/webpack` or `@nativescript/vite` that include the HarmonyOS platform. Make sure your project uses the latest ones.
:::

The app's bundle name is your app [`id`](/configuration/nativescript#id), or [`harmonyos.id`](/configuration/nativescript#harmonyos-id).

### JavaScript engines

`@nativescript/harmonyos` runs your app on V8. The runtime is also available on other JavaScript engines, as separate packages. Add exactly one of them to `devDependencies`, and the CLI uses it:

| Package                           | Engine                                           | Debugger | `Intl`                                          |
| --------------------------------- | ------------------------------------------------ | -------- | ----------------------------------------------- |
| `@nativescript/harmonyos`         | V8 (recommended)                                 | Yes      | English, [more languages](#languages) available |
| `@nativescript/harmonyos-hermes`  | [Hermes](https://github.com/facebook/hermes)     | Yes      | No                                              |
| `@nativescript/harmonyos-quickjs` | [QuickJS](https://github.com/quickjs-ng/quickjs) | No       | No                                              |
| `@nativescript/harmonyos-jsvm`    | JSVM, the V8 that is part of HarmonyOS           | Untested | Untested                                        |

Hermes, QuickJS and JSVM make the app considerably smaller. JSVM isn't available on OpenHarmony. ArkTS and C APIs work the same on all of them.

::: warning No JIT on phones
HarmonyOS only lets apps generate machine code with a permission that phones don't grant. The runtime checks for it when the app starts. Without it, V8 interprets JavaScript, which is slower for heavy computations, and `WebAssembly` isn't available. Emulators may allow it, so measure performance on a device.
:::

### Languages

To keep the app small, `Intl`, `localeCompare()` and `toLocaleString()` only know English in `@nativescript/harmonyos`. Add the data for other languages with:

```bash
npm install @nativescript/harmonyos-icu
```

There is nothing to import, the runtime finds it when the app starts.

## Signing the app

Devices only install signed apps. There are two ways to sign them:

**With DevEco Studio.** Build the app once, open `platforms/harmonyos` in DevEco Studio, sign in, and enable **File › Project Structure › Signing Configs › Automatically generate signature** with the device connected. Later builds with the CLI use the same signature, until you remove the `platforms` folder.

**With a file.** Add a `signing.json5` to `App_Resources/HarmonyOS`. This keeps the signature when `platforms` is removed, and works on CI. See [Publishing to AppGallery](/guide/publishing/huawei-appgallery#signing).

OpenHarmony emulators also install unsigned apps.

## Running the app

```bash
ns run harmonyos
```

The app is built, installed and launched on the connected devices. Console output is streamed to your terminal, and file changes are synced to the running app, with HMR where the bundler supports it.

See [Running on HarmonyOS](/guide/running#running-on-harmonyos) and [Debugging on HarmonyOS](/guide/debugging#debugging-on-harmonyos) for more details.

## Writing platform-specific code

HarmonyOS follows the same conventions as the other platforms.

### Platform files

Files ending in `.harmonyos.ts` (also `.harmonyos.js`, `.harmonyos.css`, `.harmonyos.scss`, ...) are only included in HarmonyOS builds:

```
my-component/
├── index.android.ts
├── index.ios.ts
└── index.harmonyos.ts
```

::: warning Note
HarmonyOS builds only pick up `.harmonyos.*` files, they never fall back to `.ios.*` or `.android.*`. If a module has platform files, add a `.harmonyos.*` variant (or a shared file without a platform suffix).
:::

### Platform conditionals

The `__HARMONYOS__` global is replaced at build time, so the code for other platforms is removed from the bundle:

```ts
if (__HARMONYOS__) {
  // HarmonyOS only
}
```

At runtime you can also check `Device.os`, or import `isHarmonyOS`:

```ts
import { Device, isHarmonyOS } from '@nativescript/core'

console.log(Device.os) // 'HarmonyOS'
console.log(isHarmonyOS) // true
```

### Platform specific markup and CSS

```xml
<StackLayout>
  <harmonyos>
    <Label text="Only shown on HarmonyOS" />
  </harmonyos>
  <Label harmonyos:text="Hello HarmonyOS" ios:text="Hello iOS" android:text="Hello Android" />
</StackLayout>
```

```css
.ns-harmonyos .title {
  font-size: 24;
}
```

## Accessing native APIs

### ArkTS

Import the system's modules by name, as in ArkTS:

```ts
import { window } from '@kit.ArkUI'
import { host } from 'ns:arkts'

const main = await window.getLastWindow(host.context)
await main.setPreferredOrientation(window.Orientation.LANDSCAPE)
```

The runtime's own `ns:arkts` module connects your code to the app around it:

| Export             | Description                                                                                                             |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `host.context`     | The `UIAbilityContext`, which many system APIs ask for                                                                  |
| `host.ability`     | The `UIAbility`                                                                                                         |
| `host.windowStage` | The `WindowStage`, once the window is created                                                                           |
| `host.uiContext`   | The `UIContext` of the app's page, once it's shown                                                                      |
| `on()`, `off()`    | Listen to the ability's events: `launch`, `newWant`, `foreground`, `background`, `configuration`, ...                   |
| `load(name)`       | Loads an ArkTS module: a system one, a package, or [a file of your app](/guide/native-code/harmonyos#adding-arkts-code) |
| `release(object)`  | Lets an object that extends an ArkTS class be collected, see [Lifetime](/guide/extending-classes-harmonyos#lifetime)    |

Read [HarmonyOS Marshalling](/guide/harmonyos-marshalling) to learn how values are converted between JavaScript, ArkTS and C, and [Extending ArkTS classes](/guide/extending-classes-harmonyos) to subclass them.

Run `ns typings harmonyos` to add the typings of these modules and of the C APIs to your project, see [Generating TypeScript types](/guide/native-code/generate-typings#generate-types-for-harmonyos).

### C

The functions, structs, enums and constants of the SDK's C APIs (the NDK) are available as globals, named exactly as in their headers. This includes libc, ArkUI's native API, native drawing, image, sensors, hilog and many more:

```ts
console.log(OH_BatteryInfo_GetCapacity())
OH_LOG_Print(LogType.LOG_APP, LogLevel.INFO, 0, 'MyApp', '%{public}s', 'Hello')
```

Every `@nativescript/core` view exposes its ArkUI node (an `ArkUI_NodeHandle`) through `nativeView`:

```ts
const size = new ArkUI_IntSize()
OH_ArkUI_NodeUtils_GetLayoutSize(page.nativeView, size)
console.log(size.width, size.height)
```

::: tip
In plugins, use `nativeView` rather than `nativeViewProtected`. Nodes of destroyed views are reused, except for those that were read from `nativeView`.
:::

### Permissions

Permissions are declared in `App_Resources/HarmonyOS/entry/src/main/module.json5`. By default the app only has access to the internet. See [Permissions](/project-structure/app-resources#permissions).

Some permissions also have to be requested while the app runs:

```ts
import { abilityAccessCtrl } from '@kit.AbilityKit'
import { host } from 'ns:arkts'

const { authResults } = await abilityAccessCtrl
  .createAtManager()
  .requestPermissionsFromUser(host.context, ['ohos.permission.CAMERA'])
const granted = authResults[0] === 0
```

### Web APIs

The runtime also provides common web APIs as globals: `fetch`, `WebSocket`, `URL`, `TextEncoder`/`TextDecoder`, `AbortController`, `structuredClone`, `crypto.getRandomValues`, `crypto.randomUUID` and `crypto.subtle`, `performance`, `requestAnimationFrame` and `Worker`.

## App resources

HarmonyOS specific resources (app icon, version, permissions, ArkTS files) live in `App_Resources/HarmonyOS`. See [App_Resources › HarmonyOS](/project-structure/app-resources#harmonyos-specific-resources).

## Using plugins

Plugins written purely in JavaScript/TypeScript on top of `@nativescript/core` generally work on HarmonyOS. Plugins with native code need a HarmonyOS implementation (`.harmonyos.ts` files and, optionally, native code in `platforms/harmonyos`). See [Adding HarmonyOS native code](/guide/native-code/harmonyos#plugins).

## Publishing

Release builds produce the `.app` package that AppGallery asks for. See [Publishing to AppGallery](/guide/publishing/huawei-appgallery).

## Known limitations

The following are not implemented on HarmonyOS yet:

- More than one app window (`Application.openWindow()`)
- `sys://` images and icons
- Inset box shadows, and more than one `box-shadow` on a view. The first outer shadow is drawn.
- Font variation settings (`font-variation-settings`)
- `autocorrect` and `autocapitalizationType` on TextField and TextView
- `accessibilityValue`, `accessibilityState` and `accessibilityLiveRegion`. Labels, hints, roles and `accessibilityHidden` work.
- Interactive shared element transitions. Other page and shared element transitions work.
- `--debug-brk`

Some behaviors differ from other platforms:

- `Device.deviceType` reports `Tablet` or `Phone` based on the size of the screen.
- `Connectivity` needs the `ohos.permission.GET_NETWORK_INFO` [permission](/project-structure/app-resources#permissions), and throws `Permission denied` without it.
- A `TextField` or `TextView` that isn't `editable` can't be focused either.
- The status and navigation bars take the colors of the visible page, its ActionBar and its TabView.
