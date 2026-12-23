---
title: Native APIs as Modules
description: Import native APIs from ns:native, interop helpers from ns:interop and runtime controls from ns:runtime, instead of reading them from globals.
contributors:
  - edusperoni
---

The NativeScript runtimes install every native type they have metadata for as a global: `UIButton`, `NSString`, `android.widget.Button`. Since NativeScript 9.2, the same APIs are also available as modules:

```ts
import { UIButton, UIButtonType } from 'ns:native/ios/UIKit'
import { Button } from 'ns:native/android/android.widget'
import { Reference, alloc, sizeof, types } from 'ns:interop'
```

The modules hand back the very same objects as the globals, so you can mix both and migrate one file at a time. The globals keep working, but they are compatibility aliases now. Write new code against the modules: a reader, a linter and the bundler can all see where a native API comes from.

| module                                      | what it holds                                                                                         |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [`ns:native`](#ns-native)                   | Native classes, protocols, functions, structs and enums, one module per iOS framework or Java package |
| [`ns:interop`](#ns-interop)                 | `NativeClass`, `initializer`, and on iOS native memory and C values                                   |
| [`ns:interop/ios`](#ns-interop-ios)         | Objective-C helpers and types                                                                         |
| [`ns:interop/android`](#ns-interop-android) | Java primitive casts and Java arrays                                                                  |
| [`ns:runtime`](#ns-runtime)                 | Runtime configuration, exception forwarding and memory diagnostics                                    |

::: info Requirements
`ns:native` needs the NativeScript 9.2 runtimes and the `@nativescript/webpack` or `@nativescript/vite` releases that ship with them. Late 9.1 runtimes shipped an earlier `ns:interop` without `NativeClass`, `initializer` or `newJavaArray`, so use the 9.2 runtimes for everything on this page. The typings are in `@nativescript/types` 9.2.1.
:::

## `ns:native`

`ns:native` is **experimental** in 9.2.

A specifier names a platform and a namespace:

| specifier                                 | means                                                               |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `ns:native/<platform>/<namespace>`        | A namespace                                                         |
| `ns:native/<platform>/<namespace>/<Name>` | A single symbol, for `resolve()` and `tryResolve()` only            |
| `ns:native/shared/<library>`              | A cross-platform C library, against the current platform's metadata |

**On iOS** a namespace is a clang module: `Foundation`, `UIKit`, or one of your app's own modules. A namespace exports what its module declares, plus what the modules it re-exports declare, as clang and Swift see it. So `ns:native/ios/UIKit` exports `NSString`, because UIKit re-exports Foundation, but `ns:native/ios/Foundation` doesn't export `UIView`. Objective-C and Swift declarations land in the same module. `visionos`, `tvos` and `macos` are aliases of `ios`: `ns:native/visionos/UIKit` is the same object as `ns:native/ios/UIKit`.

**On Android** a namespace is a JVM package, Java and Kotlin alike. It exports the classes and interfaces that package declares directly, never a subpackage. Reach a nested type with `resolve()` as `Outer.Inner`, and a Kotlin companion as `Outer.Companion`, as in Kotlin source.

```ts
import { UIView } from 'ns:native/ios/UIKit'
import { TextView } from 'ns:native/android/android.widget'
```

### Shared code

Another platform's namespace is valid but empty. An Android build that reads `ns:native/ios/UIKit` gets `undefined` for every name, so code shared between platforms doesn't need a separate build path for each one.

A name the namespace doesn't export, one missing from the app's metadata, and one the device doesn't have (a class from a newer iOS version or API level) also read as `undefined`. That makes availability checks cheap:

```ts
import { tryResolve } from 'ns:native'

// undefined on iOS versions that don't have it
const GlassEffect = tryResolve('ns:native/ios/UIKit/UIGlassEffect')
```

### Lookups at runtime

The base module, `ns:native`, has three functions for lookups you make while the app runs:

| export                  | returns                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `namespace(specifier)`  | The namespace object for `ns:native/<platform>/<namespace>`                                                          |
| `resolve(specifier)`    | The value of `ns:native/<platform>/<namespace>/<Name>`. Throws an `Error` explaining why when the symbol isn't there |
| `tryResolve(specifier)` | The same value, or `undefined` when it isn't there                                                                   |

```ts
import { namespace, resolve } from 'ns:native'

if (__APPLE__) {
  const UIKit = namespace('ns:native/ios/UIKit')
  const view = UIKit.UIView.new()
} else {
  const OnClickListener = resolve(
    'ns:native/android/android.view/View.OnClickListener',
  )
}
```

### Namespace objects

A namespace object is a lazy, read-only view over the runtime's bindings:

- **It holds the same objects as the globals.** `namespace('ns:native/ios/UIKit').UIView === UIView`. The namespaces and the globals share one cache, so nothing is created twice.
- **Members bind on first read.** Nothing is enumerated up front, and `Object.keys()` on a namespace is empty.
- **It's read-only.** Assigning, defining or deleting a member fails.

### Named imports are lowered by the bundler

At runtime, a namespace module has a single export, `default`, the namespace object. A module with named exports would have to enumerate a whole framework up front, which defeats the lazy binding.

So `@nativescript/webpack` and `@nativescript/vite` rewrite named imports into a default import and a member read where you use it. This is on by default:

```ts
import { UIView } from 'ns:native/ios/UIKit'
const view = UIView.new()

// is compiled to
import __ns_UIKit from 'ns:native/ios/UIKit'
const view = __ns_UIKit.UIView.new()
```

A use that never runs never resolves anything. Re-exports (`export { UIView } from 'ns:native/ios/UIKit'`) become `export const` declarations, and `export * from` a namespace fails the build.

### Types

`@nativescript/types` 9.2.1 declares the platform SDKs as `ns:native` modules, and keeps the global names working on top of them. For the native libraries your app adds, `ns typings ios` and `ns typings android` build the project and write typings for each one. See [Generating TypeScript types](/guide/native-code/generate-typings).

## `ns:interop`

`ns:interop` holds the parts of interop that aren't tied to one platform's object model. Each platform exports the members it supports.

| export                                 | platforms    | description                                                                                                           |
| -------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `NativeClass`                          | iOS, Android | Marks a class that extends a native class, and passes it options. See [Extending native classes](/guide/subclassing/) |
| `initializer`                          | iOS, Android | `{ args, native }`, the symbols keying the runtime's entries in a native class's constructor options                  |
| `Pointer`                              | iOS          | The `void*` wrapper                                                                                                   |
| `Reference`                            | iOS          | A typed slot in native memory                                                                                         |
| `FunctionReference`                    | iOS          | Wraps a JS function so it can be passed as a C function pointer                                                       |
| `sizeof(type)`                         | iOS          | Size in bytes of a type, or of the native value behind an instance                                                    |
| `alloc(size)`                          | iOS          | Zeroed memory, as a pointer that frees it when collected                                                              |
| `free(pointer)`                        | iOS          | Frees memory a pointer doesn't own                                                                                    |
| `handleof(instance)`                   | iOS          | A `Pointer` to the native counterpart of a wrapper, struct, reference, block or function                              |
| `stringFromCString(pointer[, length])` | iOS          | Decodes UTF-8 from a C string                                                                                         |
| `types`                                | iOS          | The C primitive types: `void`, `bool`, `int8` … `uint64`, `float`, `double` and more                                  |

```ts
import { Reference, alloc, sizeof, types } from 'ns:interop'

const slot = new Reference(types.int32, alloc(sizeof(types.int32)))
slot.value = 42
```

Portable code can check for a member before it uses it (`'Pointer' in interop`, where `interop` is `import * as interop from 'ns:interop'`). A member a platform lacks is absent, never present and throwing.

See [iOS Runtime Types](/guide/ios-runtime-types) for more on pointers, references and C types.

## `ns:interop/ios`

The Objective-C helpers and types. This module exists only on the Apple runtimes. `ns:interop/visionos`, `ns:interop/tvos` and `ns:interop/macos` are aliases of the same module.

| export                 | description                                                                     |
| ---------------------- | ------------------------------------------------------------------------------- |
| `adopt(pointer)`       | Makes `pointer` own its memory, freeing it when collected                       |
| `bufferFromData(data)` | An `ArrayBuffer` over an `NSData`'s bytes, without copying                      |
| `types`                | The Objective-C types: `id`, `class`, `selector`, `protocol`, `unichar`, `noop` |

## `ns:interop/android`

The Java helpers. This module exists only on Android.

| export                                                               | description                                                                                                     |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `long(x)`, `byte(x)`, `short(x)`, `char(x)`, `float(x)`, `double(x)` | Mark a JS value as a Java primitive, for overload resolution and argument conversion                            |
| `newJavaArray(type, length)`                                         | Creates a Java array. `type` is a primitive name (`'int'`), a class name (`'java.lang.String'`) or a Java class |

```ts
import { long, newJavaArray } from 'ns:interop/android'

const bytes = newJavaArray('byte', 1024)
someJavaObject.setTimestamp(long(Date.now()))
```

See [Android Marshalling](/guide/android-marshalling) for when you need the casts.

## `ns:runtime`

Runtime configuration and plumbing.

| export                                    | description                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `getConfig(key)`, `setConfig(key, value)` | Read and set runtime config keys, such as `debug`. Some keys, such as `wrapperLifetimeMode`, are read-only               |
| `escapeException(error)`                  | Marks an error so that, thrown back across a native callback, the native caller receives the native exception it carries |
| `setExternalSize(target, bytes)`          | iOS: tells the garbage collector how much native memory a native object holds                                            |
| `getExternalSize(target)`                 | iOS: the size set with `setExternalSize`                                                                                 |
| `getWrapperLifetimeStats()`               | Wrapper lifetime counters                                                                                                |
| `getWrapperClassCounts()`                 | Live wrappers per native class                                                                                           |
| `findLeakCycles()`                        | JS ↔ native reference cycles keeping native objects alive                                                               |
| `prepareHeapSnapshot()`                   | Makes the next heap snapshot include the native side                                                                     |

The last four are covered in [Object Lifetime and Finding Leaks](/guide/object-lifetime).

```ts
import { getConfig, setConfig } from 'ns:runtime'

getConfig('wrapperLifetimeMode') // 'resurrecting', 'canary' or, on iOS, 'rooted'

// Log module resolution and fetches while you debug a loading problem.
setConfig('debug', 'esm,fetch')
```

`setConfig` throws a `TypeError` for an unknown key, an invalid value, or a read-only key. `wrapperLifetimeMode` and `wrapperLifetimeScope` are read-only: set them under `runtimeOptions.wrapperLifetime` in [`nativescript.config.ts`](/configuration/nativescript) instead.

## The global `interop`

The global `interop` and the Android casts (`long`, `byte`, …, `Array.create`) are a compatibility layer built from these modules. Their members are the modules' own objects: on iOS, `interop.Pointer === require('ns:interop').Pointer` (`interop.types` merges both modules' `types`), and on Android the `long` global is `ns:interop/android`'s `long`. The difference is that the globals are ordinary writable objects, while the modules are frozen.

## Rules for `ns:` modules

The runtimes provide their built-in modules under the `ns:` scheme, the way Node.js uses `node:`. Every `ns:` module follows the same rules:

- **`ns:` and `node:` specifiers resolve first**, before the file system and npm. A package or a file can't shadow them.
- **There is no bare fallback.** `require('util')` is not `ns:util`.
- **Exports are frozen.** To change behavior, wrap the module instead of mutating it. `ns:native` namespaces are read-only rather than frozen, so their members can bind on first read.
- **Each module is a singleton per realm.** The main thread and each worker get their own instance.
- **An unknown built-in is an error**: `No such built-in module: <specifier>`.

Both runtimes document every `ns:` module, including `ns:util`, `ns:module`, `ns:url`, `ns:worker_threads` and `ns:inspector`, in their built-in modules contract: [iOS](https://github.com/NativeScript/ios/blob/main/docs/ns-builtin-modules.md), [Android](https://github.com/NativeScript/android/blob/main/docs/ns-builtin-modules.md).

## Building for older runtimes

To build code written against `ns:native` and `ns:interop` for runtimes that don't have these modules, pass `--env.legacyInterop` to the build. Both bundlers then compile the imports back to the globals. A use with no global equivalent fails the build, for example a dynamic `import('ns:native/...')` or a `resolve()` call with a specifier that isn't a string literal.
