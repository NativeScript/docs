---
title: Developing for Samsung TVs
description: Build native Samsung TV (Tizen) apps with NativeScript, NUI controls and direct access to the .NET APIs of Tizen.
contributors:
  - triniwiz
---

NativeScript can target Samsung TVs in addition to Android and iOS. The TVs run Tizen, and a NativeScript app is a native Tizen .NET app there. JavaScript runs on the app's main thread and can use all .NET APIs of the TV directly. `@nativescript/core` UI components are made of controls from [NUI](https://docs.tizen.org/application/dotnet/api/TizenFX/latest/api/Tizen.NUI.html), Tizen's own UI toolkit, and work with the TV's remote.

```ts
const [found, model] = Tizen.System.Information.TryGetValue.of(System.String)(
  'http://tizen.org/system/model_name',
)
console.log(model)

const { Width, Height } = Tizen.NUI.Window.Instance.WindowSize
console.log(Width, Height) // 1920 1080
```

::: warning Experimental
The Tizen platform is experimental. APIs, tooling and requirements may change between releases, and some features available on Android and iOS are not implemented yet (see [Known limitations](#known-limitations)). So far it has been tested on a TV with Tizen 9.0. Please report issues on [GitHub](https://github.com/NativeScript/NativeScript/issues) or in [our Community Discord](https://nativescript.org/discord).
:::

## Requirements

- macOS, Windows or Linux with [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html).
- A Samsung TV with Tizen 8.0 or later in Developer mode. Tizen 8.0 came with the models of 2024. The CLI refuses older TVs, as they don't run these apps.

Follow the [Samsung TV setup guide](/setup/tizen) to prepare your environment.

## Adding Tizen to a project

The Tizen runtime is distributed as the [`@nativescript/tizen`](https://www.npmjs.com/package/@nativescript/tizen) package:

```bash
ns platform add tizen
```

This adds `@nativescript/tizen` to the `devDependencies` of your `package.json`. You can also install it directly:

```bash
npm install --save-dev @nativescript/tizen
```

If the project has no `App_Resources/Tizen` folder, the CLI adds the default one.

::: tip
Tizen support requires versions of `@nativescript/core` and `@nativescript/webpack` or `@nativescript/vite` that include the Tizen platform. Make sure your project uses the latest ones.
:::

The app's package id is your app [`id`](/configuration/nativescript#id), or [`tizen.id`](/configuration/nativescript#tizen-id).

### JavaScript engines

`@nativescript/tizen` runs your app on V8, with its JIT compiler and `WebAssembly`. The runtime is also available on [QuickJS](https://github.com/quickjs-ng/quickjs). Add exactly one of them to `devDependencies`, and the CLI uses it:

| Package                       | Engine           | Debugger | `Intl`                                          |
| ----------------------------- | ---------------- | -------- | ----------------------------------------------- |
| `@nativescript/tizen`         | V8 (recommended) | Yes      | English, [more languages](#languages) available |
| `@nativescript/tizen-quickjs` | QuickJS          | No       | No                                              |

QuickJS makes the app about 25 MB smaller, but runs JavaScript considerably slower. .NET and C APIs work the same on both.

### Languages

To keep the app small, `Intl`, `localeCompare()` and `toLocaleString()` only know English in `@nativescript/tizen`. Add the data for other languages with:

```bash
npm install @nativescript/tizen-icu
```

There is nothing to import, the runtime finds it when the app starts.

## Running the app

```bash
ns run tizen
```

The app is built, signed, installed and launched on the connected TVs. Console output is streamed to your terminal, and file changes are synced to the running app, with HMR where the bundler supports it.

See [Running on Samsung TVs](/guide/running#running-on-samsung-tvs) and [Debugging on Samsung TVs](/guide/debugging#debugging-on-samsung-tvs) for more details.

## Designing for a TV

### Screen size

Apps are drawn at 1920x1080 pixels, on 4K TVs too. The screen's scale is 2, so layouts have 960x540 device-independent pixels. Text should be larger than on a phone, as people sit further away.

`Device.deviceType` is `Tablet`, so the `.ns-tablet` CSS class is set.

### Remote

The arrow keys move the focus from view to view, and a `ScrollView` or `ListView` scrolls along. These views can have the focus: buttons, `TextField`s, switches, sliders, pickers, list rows, tabs, and every view with a `tap` listener.

- **OK** taps the focused view. In a `TextField`, it opens the TV's keyboard.
- **Back** closes a dialog or modal page, then goes back to the previous page. On the first page it closes the app.

The focused view gets a ring. Style it with `:focus` instead:

```css
.card:focus {
  background-color: #3a53ff;
  transform: scale(1.1);
}
```

To focus a view yourself, call its `focus()`.

`Application` has events for the keys themselves:

```ts
import { Application } from '@nativescript/core'

Application.on('remoteKey', (args) => {
  if (args.pressed && args.key === 'XF86AudioPlay') {
    togglePlayback()
  }
})

Application.on('backPressed', (args) => {
  args.cancel = true // handled here, don't go back
})
```

`remoteKey` is raised for every key, whatever has the focus. `key` is Tizen's name of the key, and `pressed` is `false` when it's released.

## Writing platform-specific code

Tizen follows the same conventions as the other platforms.

### Platform files

Files ending in `.tizen.ts` (also `.tizen.js`, `.tizen.css`, `.tizen.scss`, ...) are only included in Tizen builds:

```
my-component/
├── index.android.ts
├── index.ios.ts
└── index.tizen.ts
```

::: warning Note
Tizen builds only pick up `.tizen.*` files, they never fall back to `.ios.*` or `.android.*`. If a module has platform files, add a `.tizen.*` variant (or a shared file without a platform suffix).
:::

### Platform conditionals

The `__TIZEN__` global is replaced at build time, so the code for other platforms is removed from the bundle:

```ts
if (__TIZEN__) {
  // Samsung TVs only
}
```

At runtime you can also check `Device.os`, or import `isTizen`:

```ts
import { Device, isTizen } from '@nativescript/core'

console.log(Device.os) // 'Tizen'
console.log(isTizen) // true
```

### Platform specific markup and CSS

```xml
<StackLayout>
  <tizen>
    <Label text="Only shown on Samsung TVs" />
  </tizen>
  <Label tizen:text="Hello TV" ios:text="Hello iOS" android:text="Hello Android" />
</StackLayout>
```

```css
.ns-tizen .title {
  font-size: 32;
}
```

## Accessing native APIs

### .NET

The namespaces of Tizen and of .NET itself are available as the globals `Tizen` and `System`. There is nothing to import:

```ts
const info = Tizen.Applications.Application.Current.ApplicationInfo
console.log(info.ApplicationId)

const text = await System.IO.File.ReadAllTextAsync(path)
```

See the [API reference of Tizen](https://docs.tizen.org/application/dotnet/api/TizenFX/latest/) for everything there is. Some APIs need a [privilege](/project-structure/app-resources#privileges), and throw without it.

Read [Tizen Marshalling](/guide/tizen-marshalling) to learn how values are converted, and [Extending .NET classes](/guide/extending-classes-tizen) to subclass them.

Every `@nativescript/core` view exposes its NUI view through `nativeView`:

```ts
label.nativeView instanceof Tizen.NUI.BaseComponents.TextLabel // true
label.nativeView.LineSpacing = 8
```

Any NUI view can be used in a NativeScript layout. Return it from `createNativeView()`:

```ts
import { View } from '@nativescript/core'

export class Lottie extends View {
  createNativeView() {
    const view = new Tizen.NUI.BaseComponents.LottieAnimationView()
    view.URL = this.src
    view.Play()
    return view
  }
}
```

NativeScript sets the view's size and position, and disposes it with the page.

### C

The functions of the C library and of GLib are globals too:

```ts
console.log(getpid())
console.log(g_get_host_name())
```

You can also call the C functions of [your own libraries](/guide/native-code/tizen#using-c-libraries). Tizen's own C API isn't included, use its .NET API instead.

### Web APIs

The runtime also provides common web APIs as globals: `fetch`, `WebSocket`, `URL`, `TextEncoder`/`TextDecoder`, `AbortController`, `structuredClone`, `crypto.getRandomValues`, `crypto.randomUUID` and `crypto.subtle`, `performance`, `requestAnimationFrame` and `Worker`.

## App resources

Tizen specific resources (icon, version, privileges, native libraries) live in `App_Resources/Tizen`. See [App_Resources › Tizen](/project-structure/app-resources#tizen-specific-resources).

## Using plugins

Plugins written purely in JavaScript/TypeScript on top of `@nativescript/core` generally work on Samsung TVs. Plugins with native code need a Tizen implementation (`.tizen.ts` files and, optionally, native libraries in `platforms/tizen`). See [Adding Tizen native code](/guide/native-code/tizen#plugins).

## Publishing

See [Publishing to Samsung TVs](/guide/publishing/samsung-tv).

## Known limitations

The following are not implemented on Tizen yet:

- Section headers and search in `ListView`
- Images made from font icons (`font://` and `ImageSource.fromFontIconCodeSync()`), and `sys://` images
- Shared element transitions. The page changes without moving the element.
- Typings for the .NET APIs (`ns typings tizen`). Declare the namespaces you use with `declare const Tizen: any`
- .NET APIs in [workers](/guide/multithreading#tizen)
- `--debug-brk`
- Emulators. Samsung's emulator runs on x64, and the published runtime is for the 32-bit ARM processors of TVs.

Only views that can have the focus are reachable with the remote. There is no pointer unless a mouse is connected.
