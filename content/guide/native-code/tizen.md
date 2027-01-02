---
title: Adding Tizen native code to an application
description: Use your own .NET assemblies, C libraries and Node-API addons in NativeScript apps for Samsung TVs.
contributors:
  - triniwiz
---

::: warning Experimental
The Tizen platform is experimental. See [Developing for Samsung TVs](/guide/tizen/).
:::

Besides the APIs of the TV, an app can use its own .NET assemblies and C libraries. The CLI doesn't compile them, it takes the built files from `App_Resources/Tizen`:

```bash
App_Resources/
└─ Tizen/
   ├─ bin/       # .NET assemblies (.dll)
   ├─ lib/       # native libraries (.so) and Node-API addons (.node)
   ├─ include/   # headers of the C libraries
   └─ ...
```

::: warning Note
An `App_Resources/Tizen/src` folder or a `CMakeLists.txt` stops the build with an error, as sources aren't compiled.
:::

## Using .NET libraries

Put the assembly in `bin`. Its public classes are then available under their namespace:

```cs
// Greeter.cs
namespace MyCompany.Native
{
    public static class Greeter
    {
        public static string Greet(string name) => $"Hello, {name}!";
    }
}
```

```ts
console.log(MyCompany.Native.Greeter.Greet('TV')) // 'Hello, TV!'
```

Build it with the .NET SDK, for `net6.0`, which is what TVs with Tizen 8.0 and 9.0 have. The `Tizen.NET` package has the TV's APIs. Use version 11 for TVs with Tizen 8.0 and newer, or 12 for Tizen 9.0 and newer:

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net6.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Tizen.NET" Version="11.0.0.18033" ExcludeAssets="runtime" />
  </ItemGroup>
</Project>
```

NuGet packages work the same way: put their assemblies and those they depend on in `bin`, except for what the TV already has (`System.*`, `Tizen.*`).

See [Tizen Marshalling](/guide/tizen-marshalling) and [Extending .NET classes](/guide/extending-classes-tizen) for how to use them from JavaScript.

## Using C libraries

Put the library in `lib` and its headers in `include`:

```bash
App_Resources/
└─ Tizen/
   ├─ include/
   │  └─ greeter.h
   └─ lib/
      └─ libgreeter.so
```

The CLI reads the headers when it builds the app, and every function declared in them is then a JavaScript global:

```c
// greeter.h
#pragma once

const char *greeter_message(const char *name);
```

```ts
console.log(greeter_message('TV'))
```

- The CLI reads the headers without the TV's own, so they can only include the ones for C's types (`stdint.h`, `stdbool.h`, `stddef.h`, …).
- For C++, declare the functions as `extern "C"`.

### Building for a TV

TVs have 32-bit ARM processors, and pass floating point numbers in integer registers. Build the library for:

- the target `armv7-linux-gnueabi` with `-march=armv7-a -mfloat-abi=softfp -mfpu=neon`
- glibc 2.30 or older, which is what Tizen 9.0 has

::: tip Rust
Rust computes floating point numbers in software for `armv7-unknown-linux-gnueabi`, which is slow. Set `RUSTFLAGS="-C target-feature=-soft-float,+neon"`.
:::

## Using Node-API addons

Addons that use [Node-API](https://nodejs.org/api/n-api.html) can be loaded with `require()`. Build them as above, and put them in `lib` as `<name>.node`:

```ts
const addon = require('system_lib://my_addon.node')
```

## Plugins

Plugins have the same folders in `platforms/tizen`:

```bash
my-plugin/
├─ index.tizen.ts
├─ index.ios.ts
├─ index.android.ts
└─ platforms/
   └─ tizen/
      ├─ bin/, lib/, include/
```

A plugin can't add privileges. Tell your users which ones to add to [`tizen-manifest.xml`](/project-structure/app-resources#privileges).
