---
title: Generating TypeScript types
contributors:
  - Ombuweb
  - NathanWalker
  - rigor789
  - edusperoni
---

`ns typings` generates TypeScript typings for native APIs into `typings/<platform>` in your project.

Typings for the platform SDKs ship in [`@nativescript/types`](/project-structure/references-d-ts). Use `ns typings` for the native code your app adds: plugins, CocoaPods, Swift packages, Gradle dependencies and your own native source.

## Generate types for the project

```bash
ns typings ios
ns typings android
```

Without other arguments, the command builds the project, and the runtime writes typings for everything the app compiles against: the platform SDK and every native dependency. Android runtimes before 9.2 write only the platform's typings this way, in the global form.

## Generate types for Android libraries

On Android you can instead limit the typings to some libraries: a `.jar`, an `.aar`, or a Gradle dependency (`group:artifact`), whose files are picked from the Gradle cache.

```bash
ns typings android --jar <path to a jar>
# or
ns typings android --aar <path to an aar>
# or
ns typings android "com.google.android.gms:play-services-tasks"
```

`--jar` and `--aar` take every path that follows them, so put Gradle dependencies before them.

## Generate types for HarmonyOS

::: warning Experimental
The HarmonyOS platform is experimental. See [Developing for HarmonyOS](/guide/harmonyos/).
:::

```bash
ns typings harmonyos
```

This writes the typings of the HarmonyOS SDK's C APIs, of the `ns:arkts` module, and of the C/C++ [native code](/guide/native-code/harmonyos) in your app and its plugins to `typings/harmonyos/`. It doesn't build the app. Once the folder exists, later builds keep the typings of your native code up to date.

`index.d.ts` references all of them, except for the modules `libc`, `unicode`, `zlib`, `vulkan`, `EGL`, `GLES2`, `GLES3` and `SLES`. Reference the ones you need separately:

```ts
/// <reference path="./typings/harmonyos/index.d.ts" />
/// <reference path="./typings/harmonyos/sdk/c!libc.d.ts" />
```

The system's ArkTS modules (`@kit.*`) are declared without types, so what you import from them is `any`.

`--format` has no effect on HarmonyOS, the C APIs are always globals.

## Output format

With the NativeScript 9.2 runtimes, the typings declare [`ns:native` modules](/guide/native-modules#ns-native) by default, a file per library (on iOS, per module, in a folder per architecture). `ns!<library>.d.ts` declares the library's `ns:native` module, and `index.d.ts` references them all.

`--format` picks the form:

| format               | what it writes                                                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modules` (default)  | The `ns:native` modules only.                                                                                                                      |
| `global`             | The global declarations only, as earlier runtimes wrote them: `objc!<Module>.d.ts` on iOS, `android!<library>.d.ts` and `android.d.ts` on Android. |
| `moduleGlobalCompat` | The modules, plus global aliases over them, under the global form's file names.                                                                    |

If your code still reads these APIs as globals (`MyPodClass`, `com.example.Thing`), use `moduleGlobalCompat`. A project that references the global form's files then gets the modules too, and can move to imports one file at a time:

```bash
ns typings ios --format moduleGlobalCompat
```

The `NS_TYPESCRIPT_DECLARATIONS_FORMAT` environment variable sets the default format. Runtimes before 9.2 ignore `--format` and write the global form.

## Using the typings

1. Reference the generated types in [references.d.ts](/project-structure/references-d-ts): `index.d.ts`, or only the files of the libraries your project uses.
2. You can now code against the native APIs, _strongly typed_. For examples of how to work with native APIs in JavaScript and TypeScript, see [Native APIs as Modules](/guide/native-modules), [Extending native classes](/guide/subclassing/), [iOS Marshalling](/guide/ios-marshalling), [Android Marshalling](/guide/android-marshalling) and [HarmonyOS Marshalling](/guide/harmonyos-marshalling).

Pass `--copy-to <path>` to copy the generated typings somewhere else.

## Additional Resources

- [Android d.ts Generator](https://github.com/NativeScript/android-dts-generator), for advanced types generation for Android
