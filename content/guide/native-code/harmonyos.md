---
title: Adding HarmonyOS native code to an application
description: Use your own ArkTS, C and C++ code, and ohpm packages, in NativeScript HarmonyOS apps.
contributors:
  - triniwiz
---

::: warning Experimental
The HarmonyOS platform is experimental. See [Developing for HarmonyOS](/guide/harmonyos/).
:::

Besides the APIs of the HarmonyOS SDK, an app can use its own ArkTS code, packages from [ohpm](https://ohpm.openharmony.cn/), and its own C or C++ code. Native code for the app goes in `App_Resources/HarmonyOS`:

```bash
App_Resources/
└─ HarmonyOS/
   ├─ entry/
   │  ├─ oh-package.json5   # ohpm packages (optional)
   │  └─ src/main/ets/      # ArkTS files
   ├─ src/                  # C/C++ sources and headers, compiled into a shared library
   ├─ include/              # public headers (optional)
   ├─ lib/
   │  ├─ arm64/             # prebuilt .so files (bundled) and .a files (linked)
   │  └─ x64/
   ├─ native.json           # compiler and linker flags (optional)
   ├─ CMakeLists.txt        # builds the native code with CMake instead (optional)
   └─ ...
```

Everything is built with the tools of DevEco Studio, there is nothing else to install.

## Adding ArkTS code

Put ArkTS files in `App_Resources/HarmonyOS/entry/src/main/ets`:

```ts
// App_Resources/HarmonyOS/entry/src/main/ets/Battery.ets
import { batteryInfo } from '@kit.BasicServicesKit'

export function level(): number {
  return batteryInfo.batterySOC
}
```

Load them from JavaScript by their path, starting with `ets/` and without the extension:

```ts
import { load } from 'ns:arkts'

const { level } = load('ets/Battery')
console.log(level()) // 100
```

Use this for what only ArkTS can do, for example to wrap a declarative `@Component` in a `BuilderNode`. The exports can be functions, objects and classes, which JavaScript can also [extend](/guide/extending-classes-harmonyos).

The app's own ArkTS code (the `EntryAbility` and the page NativeScript draws in) can be replaced the same way, with a file at the same path as in `platforms/harmonyos`.

## Adding ohpm packages

List the packages in `App_Resources/HarmonyOS/entry/oh-package.json5`:

```json
{
  "name": "entry",
  "version": "1.0.0",
  "dependencies": {
    "@ohos/lottie": "^2.0.0"
  }
}
```

The CLI installs them when it builds the app, and JavaScript loads them by name:

```ts
import { load } from 'ns:arkts'

const { default: lottie } = load('@ohos/lottie')
```

## Adding C or C++ code

Put your sources (`.c`, `.cc`, `.cpp`, `.cxx`) and headers in `App_Resources/HarmonyOS/src`:

```c
// App_Resources/HarmonyOS/src/greeter.h
#pragma once

typedef struct {
  int width;
  int height;
} GreeterSize;

const char *greeter_message(const char *name);
GreeterSize greeter_size(void);
```

```c
// App_Resources/HarmonyOS/src/greeter.c
#include <stdio.h>
#include "greeter.h"

const char *greeter_message(const char *name) {
  static char buffer[128];
  snprintf(buffer, sizeof buffer, "Hello, %s!", name);
  return buffer;
}

GreeterSize greeter_size(void) {
  return (GreeterSize){ 640, 480 };
}
```

On every build, the CLI compiles the sources into `libapp.so` and generates metadata from the headers. Every function declared in them is then a JavaScript global, see [HarmonyOS Marshalling](/guide/harmonyos-marshalling#c-functions-enums-and-constants):

```ts
console.log(greeter_message('NativeScript')) // 'Hello, NativeScript!'

const { width, height } = greeter_size()
```

When the code has an `include/` folder, only the headers in `include/` are exposed to JavaScript. Otherwise every header in `src/` is. For C++, declare the functions as `extern "C"`.

### Compiler flags and libraries

To link libraries of the SDK, or to pass other flags, add a `native.json`:

```json
{
  "cflags": ["-DGREETER_LOG=1"],
  "libs": ["-lhilog_ndk.z"]
}
```

## Using prebuilt libraries

Put prebuilt libraries in `lib/<arch>`, where `<arch>` is `arm64` or `x64`, and their headers in `include/`:

```bash
App_Resources/
└─ HarmonyOS/
   ├─ include/
   │  └─ mylib.h
   └─ lib/
      ├─ arm64/
      │  └─ libmylib.so
      └─ x64/
         └─ libmylib.so
```

- Shared libraries (`.so`) are packaged with the app. HarmonyOS only loads libraries that are named `lib<name>.so`, others are left out with a warning.
- Static libraries (`.a`) are linked into the compiled library.

Devices need `arm64`. `x64` is only for DevEco Studio's emulator on Intel and AMD computers.

::: warning Note
The libraries have to be built for HarmonyOS (`aarch64-linux-ohos` or `x86_64-linux-ohos`). Those built for Android or for Linux distributions don't work.
:::

## Using module maps

By default, all headers become one module named after the app (`app`) or plugin, linked to the compiled or prebuilt libraries. For more control, add a [Clang module map](https://clang.llvm.org/docs/Modules.html#module-map-language) (`module.modulemap`) to `src/` or `include/`, as on iOS. When there is one, the CLI uses it as it is:

- The `header` entries are the headers that are exposed to JavaScript.
- The `link` entries are the libraries the runtime loads.
- Sources in `src/` are compiled into the library named by the first `link` (`link "greeter"` builds `libgreeter.so`).

```
module greeter [system] {
  header "greeter.h"
  link "greeter"
}
```

## Using CMake

For larger projects, add a `CMakeLists.txt`. It takes over the build of the native code, and `src/` is left to CMake:

```cmake
cmake_minimum_required(VERSION 3.16)
project(greeter C)

add_library(greeter SHARED src/greeter.c)
target_link_libraries(greeter PRIVATE hilog_ndk.z)
```

The CLI configures and builds the project with the SDK's CMake and toolchain file, and:

- sets `CMAKE_BUILD_TYPE` to `Release` for `--release` builds and to `Debug` otherwise, and `NS_ARCH` to `arm64` or `x64`
- packages every shared library the project builds with the app
- generates the metadata with the include paths and defines of the project

## Using Node-API addons

Addons that use [Node-API](https://nodejs.org/api/n-api.html) can be loaded with `require()`. HarmonyOS only runs code from the app's library folder, so build the addon for HarmonyOS, link it with `-lace_napi.z`, and put it in `lib/<arch>` as `<name>.node` or `lib<name>.so`:

```ts
const addon = require('system_lib://my_addon.node') // loads libmy_addon.so
```

## TypeScript typings

Run `ns typings harmonyos` to generate typings for your C code and the SDK into `typings/harmonyos`. See [Generating TypeScript types](/guide/native-code/generate-typings#generate-types-for-harmonyos).

## Plugins

Plugins add HarmonyOS native code in their `platforms/harmonyos` folder. The C/C++ parts have the same layout as in `App_Resources/HarmonyOS`:

```bash
my-plugin/
├─ index.harmonyos.ts
├─ index.ios.ts
├─ index.android.ts
└─ platforms/
   └─ harmonyos/
      ├─ src/, include/, lib/<arch>/, native.json, CMakeLists.txt
      ├─ my-plugin.har      # ArkTS code
      └─ oh-package.json5   # "dependencies" from ohpm
```

- ArkTS code goes in a [HAR](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/har-package) package, which you build with DevEco Studio. JavaScript loads it by the name in the package's own `oh-package.json5`: `load('@my-scope/my-plugin')`.
- Without a module map, the C module and library are named after the npm package, with characters that aren't valid in C replaced by `_` (`@scope/my-plugin` becomes `scope_my_plugin` and `libscope_my_plugin.so`).
- A plugin can't add permissions. Tell your users which ones to add to [`module.json5`](/project-structure/app-resources#permissions).
