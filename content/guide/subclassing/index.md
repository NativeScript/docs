---
title: Extending native classes
description: Since NativeScript 9.2, a class that extends a native class is a real ES class. Import NativeClass from ns:interop, write a constructor, and the runtime registers the class the first time it is used.
contributors:
  - edusperoni
---

In NativeScript you can extend native classes, implement Java interfaces and conform to Objective-C protocols from JavaScript or TypeScript. A table view cell, a custom `UIView`, an Android `Activity` or a click listener is a class you write in your app.

Since NativeScript 9.2, such a class is a real ES class:

```ts
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass()
class Cell extends UITableViewCell {
  owner?: Owner

  constructor(options: Args<{ owner: Owner }>) {
    super(options)
    if (!options[initializer.native]) {
      this.owner = options.owner
    }
  }
}
```

This page covers the parts both platforms share. For platform-specific examples, see:

- [Android: extending classes and implementing interfaces](/guide/extending-classes-and-implementing-interfaces-android)
- [iOS: extending classes and conforming to protocols](/guide/extending-classes-and-conforming-to-protocols-ios)

On HarmonyOS, a class extends an ArkTS class without `NativeClass`, see [Extending ArkTS classes](/guide/extending-classes-harmonyos).

::: info Requirements
Native ES classes need NativeScript 9.2: the 9.2 runtimes (`@nativescript/ios`, `@nativescript/android`) and the `@nativescript/webpack` or `@nativescript/vite` releases that ship with it. Their typings are in `@nativescript/types` 9.2.1.
:::

## Import `NativeClass` from `ns:interop`

`NativeClass` lives in the [`ns:interop`](/guide/native-modules#ns-interop) module. Importing it is what opts a file in: both `@nativescript/webpack` and `@nativescript/vite` leave the native classes in a module that imports `NativeClass` from `ns:interop` as they are, and the runtime registers them as ES classes.

Every native subclass needs the decorator, at every level of a hierarchy. Tooling, such as Android's static binding generator, finds native subclasses by it. If you forget it, the runtime still registers the class and warns once, naming it, but on Android the build can't prebuild it.

`NativeClass` works as a standard decorator, as a legacy `experimentalDecorators` decorator, and as a plain call:

```ts
import { NativeClass } from 'ns:interop'

@NativeClass()
class MyView extends UIView {}

const Task = NativeClass()(
  class extends java.lang.Runnable {
    run() {}
  },
)
```

::: warning The global `@NativeClass` is deprecated
Before 9.2, `@NativeClass` was a global marker for the bundler, which rewrote each marked class to ES5. A file that uses the global decorator (without importing it from `ns:interop`) still gets that rewrite, so existing code keeps working, but the rewrite removes the decorator together with its options: `name`, `eager` and the platform options below only apply to the `NativeClass` imported from `ns:interop`. Write new code with the import and move existing files over one at a time. See [Migrating](#migrating-from-the-legacy-forms).
:::

## The constructor always runs

A native subclass's constructor runs for every instance, including the ones native code creates: a storyboard loading a view controller, a table view reusing a cell, Android starting an activity or inflating a view. The order is the one you'd expect from any ES class: the native initializer, then class fields, then the rest of your constructor.

Because native code can create an instance with arguments you didn't choose, the constructor takes a single options object instead of positional arguments. Your own options are plain keys. The runtime uses two symbol keys from `initializer`:

- **`[initializer.args]` picks the native initializer.** On iOS it holds the initializer's tokens, so `{ frame }` selects `initWithFrame:`. On Android it's the Java constructor's arguments, as an array. Without it, the plain initializer runs: `init` on iOS, the Java constructor without parameters on Android.
- **`[initializer.native]` is set when native code started the construction.** On iOS it's a frozen `{ selector, args }`, on Android a frozen `{ signature, args }`. When it's set, your own options aren't there, because native code didn't pass any.

```ts
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass()
class Avatar extends UIView {
  constructor(options: Args<{}, UIView.Initializers>) {
    super(options)
  }
}

const avatar = new Avatar({
  [initializer.args]: { frame: CGRectMake(0, 0, 48, 48) },
})
```

`Args<T, I>` types the parameter: `T` is your class's own options and `I` the initializer tokens your callers may pass. `initializer`'s members are unique symbols, so `if (!options[initializer.native])` narrows the type under `strictNullChecks`. Without `strictNullChecks`, check for one of your own keys instead (`'owner' in options`).

A class doesn't need a constructor. If it declares one, the decorator's typings reject it unless it takes nothing or a single options object.

## Registration is lazy

A class touches nothing native until it's first used: constructed, allocated, called statically, or handed to native code. Classes you never use are never registered, so they cost nothing at startup.

Some classes have to exist before JavaScript touches them, because native code looks them up by name. Give those a `name` and `eager: true`, which registers the class as soon as the decorator runs:

::: code-group

```ts [iOS]
import { NativeClass } from 'ns:interop'

// A storyboard creates this view controller by name.
@NativeClass({ name: 'ProfileViewController', eager: true })
class ProfileViewController extends UIViewController {
  viewDidLoad() {
    super.viewDidLoad()
  }
}
```

```ts [Android]
import { NativeClass } from 'ns:interop'

// AndroidManifest.xml names this activity.
@NativeClass({ name: 'org.example.MainActivity', eager: true })
class MainActivity extends androidx.appcompat.app.AppCompatActivity {
  onCreate(savedInstanceState: android.os.Bundle) {
    super.onCreate(savedInstanceState)
  }
}
```

:::

The module that declares an eager class has to run at startup, so import it from your app's entry. A module that loads later is too late. On Android, see [Extending Android Activity](/guide/extending-classes-and-implementing-interfaces-android#extending-android-activity) for the details.

## Options

`NativeClass` takes all the options that used to be spread across statics and other decorators:

| option                               | what it does                                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                               | The native class name: the Objective-C class name on iOS, the fully qualified Java name on Android. Set it when native code looks the class up by name. |
| `eager`                              | Registers the class when it's defined instead of on first use.                                                                                          |
| `ios: { protocols, exposedMethods }` | The Objective-C protocols the class adopts, and methods to expose to Objective-C with explicit types. iOS only.                                         |
| `android: { interfaces }`            | The Java interfaces the class implements besides what it extends. Android only.                                                                         |
| `id`                                 | Reserved for tooling. Don't set it by hand.                                                                                                             |

Platform options sit under their platform's key, so one decorator call can serve both platforms, and each runtime ignores the other's key. On iOS the typings also check `exposedMethods`: a class that misses a declared method, or implements it with the wrong types, doesn't compile.

Without a `name`, the iOS runtime derives the class name from the JS class name, and the Android runtime names the class after where it's defined.

## Calling the base class

Methods call their base implementation with `super`, as in any ES class:

```ts
import { NativeClass } from 'ns:interop'

@NativeClass()
class MyButton extends android.widget.Button {
  setEnabled(enabled: boolean): void {
    super.setEnabled(enabled)
  }
}
```

## Class hierarchies

Extend native classes directly. Extending a class that already extends a native class (`B extends A extends UIView`, where `A` is your own class) is supported on a best-effort basis only, on both platforms, and that support may be dropped in a future version.

Where it works:

- On iOS, the Objective-C hierarchy mirrors the JS one: `B` is a subclass of `A` natively too, and `[b isKindOfClass:A]` is true. An ES class can also extend a legacy `.extend()` class.
- On Android, the Java class of `B` extends the Java class of `A`. The static binding generator doesn't prebuild such classes, so they are always generated at runtime.

## Things to know

- **No initializer overrides.** Use the constructor. An ES class that defines `init` (on iOS, a method that overrides one of the base class's initializers, such as `initWithFrame`) is rejected.
- **No `#private` fields in canary mode.** In [canary mode](/guide/object-lifetime#canary-mode), an instance's wrapper can be replaced while native code keeps the object, and private names can't be carried over to the new wrapper. Use ordinary properties, or a `WeakMap` keyed by the instance.
- **Class clusters behave like Objective-C.** An ES subclass of a class cluster is a real subclass, so `class S extends NSMutableArray {}` followed by `S.arrayWithArray(...)` raises "method only defined for abstract class", exactly as it would in Objective-C.
- **Creating an instance of the same class in its constructor.** While native code constructs an instance, the first construction of that class to reach `super()` takes native code's instance. A constructor that creates another instance of its own class does so after `super()`.

## Migrating from the legacy forms

The migration is opt-in, per file. Import `NativeClass` from `ns:interop` in a file, and the bundler leaves that file's native classes alone. Files that keep the global `@NativeClass` keep the ES5 rewrite.

What changes when you move a class:

| before                                              | now                                                               |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| global `@NativeClass`                               | `import { NativeClass } from 'ns:interop'`                        |
| static `initWithOwner` factories                    | the constructor                                                   |
| an `init()` override                                | the constructor                                                   |
| `@JavaProxy('org.example.MainActivity')`            | `@NativeClass({ name: 'org.example.MainActivity', eager: true })` |
| `@Interfaces([...])` or `static interfaces`         | `@NativeClass({ android: { interfaces: [...] } })`                |
| `static ObjCProtocols`, `static ObjCExposedMethods` | `@NativeClass({ ios: { protocols, exposedMethods } })`            |
| `this.super.method()`                               | `super.method()`                                                  |
| `return global.__native(this)` in a constructor     | nothing                                                           |

For example, a delegate that used a static factory:

::: code-group

```ts [Before]
@NativeClass()
class TapHandlerImpl extends NSObject {
  static ObjCExposedMethods = {
    tap: { returns: interop.types.void, params: [UITapGestureRecognizer] },
  }

  private owner: WeakRef<MyView>

  static initWithOwner(owner: WeakRef<MyView>): TapHandlerImpl {
    const handler = <TapHandlerImpl>TapHandlerImpl.new()
    handler.owner = owner
    return handler
  }

  tap(recognizer: UITapGestureRecognizer) {
    this.owner.deref()?.onTap()
  }
}

const handler = TapHandlerImpl.initWithOwner(new WeakRef(this))
```

```ts [After]
import { NativeClass, initializer, types, type Args } from 'ns:interop'

@NativeClass({
  ios: {
    exposedMethods: {
      tap: { returns: types.void, params: [UITapGestureRecognizer] },
    },
  },
})
class TapHandlerImpl extends NSObject {
  owner?: WeakRef<MyView>

  constructor(options: Args<{ owner: WeakRef<MyView> }>) {
    super(options)
    if (!options[initializer.native]) {
      this.owner = options.owner
    }
  }

  tap(recognizer: UITapGestureRecognizer) {
    this.owner?.deref()?.onTap()
  }
}

const handler = new TapHandlerImpl({ owner: new WeakRef(this) })
```

:::

The old statics and `@Interfaces` still work on ES classes, with a deprecation warning. If you set both a static and the matching option, the option wins. Classes created with `.extend()` are unchanged.

`@JavaProxy` generated its class as soon as the module ran, so it always behaved like `eager: true`. Keep `eager: true` when you move such a class, unless your JavaScript uses the class before native code looks it up by name (see [Registration is lazy](#registration-is-lazy)).

### Building for older runtimes

Code written against `ns:interop` and `ns:native` needs the 9.2 runtimes. To build it for a runtime that doesn't have these modules, pass `--env.legacyInterop` to the build. Both bundlers then compile each `ns:interop` `NativeClass` back to the global form, `name` and `android.interfaces` to `@JavaProxy` and `@Interfaces`, `ios.protocols` and `ios.exposedMethods` to the matching statics, and `ns:native` imports to the native globals. Older runtimes don't run a native class's constructor for instances native code creates, so don't rely on it there.
