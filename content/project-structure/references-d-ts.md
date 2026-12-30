---
title: references.d.ts
contributors:
  - NathanWalker
---

The `references.d.ts` file contains the TypeScript declarations for the platform APIs accessed by the NativeScript app.

```ts
/// <reference path="../node_modules/@nativescript/types/index.d.ts" />

/// <reference path="./roomdb.d.ts" />
```

`@nativescript/types` loads both the iOS and Android typings. To load one platform, reference its package by name rather than a file inside it:

```ts
/// <reference types="@nativescript/types-android" />
/// <reference types="@nativescript/types-ios" />
```

Starting with `@nativescript/types` **9.2.1**, the platform typings also declare the SDKs as [`ns:native` modules](/guide/native-modules#ns-native), such as `ns:native/ios/UIKit` and `ns:native/android/android.widget`, and keep the global names working on top of them. The same references give you both.

## Android API levels

Starting with `@nativescript/types-android` **9.1.0**, the package ships one merged set of platform typings covering API levels 21 to 37. Every member added after API 21 carries a `@since` tag (for example `/** @since 31 */`), and deprecated members say in which level, so your editor shows what each API needs. The merged set does not stop you from calling a newer API, so guard those calls at runtime with `android.os.Build.VERSION.SDK_INT`.

::: warning Upgrading from 9.0.x or earlier
`@nativescript/types-android` 9.0.x and earlier shipped one entry file per API level (`lib/android-17.d.ts` through `lib/android-35.d.ts`). 9.1.0 removed them. If your `references.d.ts` points at one, for example `lib/android-33.d.ts`, replace it with `/// <reference types="@nativescript/types-android" />` when you upgrade to 9.1.0 or later.
:::

To type-check against exactly one API level instead:

- **The newest level:** reference `@nativescript/types-android/lib/android-37.d.ts`, which holds only that platform.
- **Any other level:** generate typings from that level's `android.jar` with the CLI (see [Generating TypeScript types](/guide/native-code/generate-typings)):

  ```bash
  ns typings android --jar "$ANDROID_HOME/platforms/android-34/android.jar" --format global
  ```

  `--format global` asks the 9.2 and later runtimes for the global form, which earlier runtimes always write. This writes `typings/android/android.d.ts` and `typings/android/android-declarations.d.ts`. Reference them in place of `@nativescript/types-android`, together with the package's AndroidX typings:

  ```ts
  /// <reference path="./typings/android/android-declarations.d.ts" />
  /// <reference path="./typings/android/android.d.ts" />
  /// <reference path="./node_modules/@nativescript/types-android/lib/android/androidx-32.d.ts" />
  /// <reference path="./node_modules/@nativescript/types-android/lib/android/common.d.ts" />
  ```

  Using an API from a newer level is then a type error.

::: tip Missing references fail silently
`references.d.ts` is itself a declaration file, so with `skipLibCheck: true` (the default in the templates) TypeScript does not report a `/// <reference path>` that points at a file that no longer exists. The typings are skipped instead, and the first sign is a wave of `Cannot find name 'android'` (or `'NSObject'`) errors. When those appear after upgrading a typings package, check that every path in `references.d.ts` still exists.
:::
