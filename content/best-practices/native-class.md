---
title: Best Practices with NativeClass
contributors:
  - NathanWalker
  - rigor789
  - edusperoni
---

`NativeClass` decorates every class that extends a native class. Since NativeScript 9.2, it comes from the `ns:interop` module, and a decorated class is a real ES class. See [Extending native classes](/guide/subclassing/) for how these classes work.

## Import `NativeClass` from `ns:interop`

```ts
import { NativeClass } from 'ns:interop'

@NativeClass()
class CustomClass extends NSObject {}

const customClassInstance = new CustomClass()
```

Importing `NativeClass` is what tells the bundler to leave the file's native classes alone. A file that uses the global `@NativeClass` without the import gets the legacy ES5 rewrite, which also drops the decorator's options, so `name`, `eager`, `ios` and `android` are ignored there. The global form is deprecated.

## Decorate every native subclass

Put the decorator on every class that extends a native class. Tooling finds native subclasses by it: on Android, the static binding generator can't prebuild an undecorated class, so the runtime has to generate it on the device.

## Extend native classes directly

Extending a class that already extends a native class works on a best-effort basis only, and that support may be dropped in a future version. Extend the native class directly, and share code between your classes some other way, such as helper functions. If you do extend one of your own native subclasses, decorate each level. See [Class hierarchies](/guide/subclassing/#class-hierarchies).

## Use the constructor, not factories

The constructor runs for every instance, including the ones native code creates, so you don't need static `initWithOwner` factories or `init` overrides anymore. Take a single options object, and check `initializer.native` to tell the two cases apart:

```ts
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass({ ios: { protocols: [UITableViewDelegate] } })
class TableDelegate extends NSObject {
  owner?: WeakRef<MyTable>

  constructor(options: Args<{ owner: WeakRef<MyTable> }>) {
    super(options)
    if (!options[initializer.native]) {
      this.owner = options.owner
    }
  }
}

const delegate = new TableDelegate({ owner: new WeakRef(this) })
```

## Keep owners in a `WeakRef`

A delegate, data source or listener that keeps its owner strongly, while the owner keeps the delegate, is a cycle across the JS and native heaps. In [canary mode](/guide/object-lifetime#canary-mode) such a cycle leaks. Keep the back reference in a `WeakRef`, as above, and see [Finding leaks](/guide/object-lifetime#finding-leaks).

## Only use `eager` when native code looks the class up by name

Classes register on first use, so the ones you never use cost nothing at startup. Set `eager: true`, together with a `name`, only for classes native code finds by name before your JavaScript touches them: a view controller in a storyboard, an activity in `AndroidManifest.xml`, a view in an Android XML layout.

## iOS and Android classes in one file

A class that extends `android.view.View` can't be defined on iOS, where `android` doesn't exist, and the other way around. To define both in one file, guard each with the platform flags. The bundler removes the branch for the other platform:

```ts
import { NativeClass } from 'ns:interop'

function createCustomClass() {
  if (__ANDROID__) {
    @NativeClass()
    class CustomClass extends android.view.View {}
    return CustomClass
  } else {
    @NativeClass()
    class CustomClass extends NSObject {}
    return CustomClass
  }
}

const CustomClass = createCustomClass()
```

Platform-specific files (`custom-class.android.ts` and `custom-class.ios.ts`) are often cleaner. See [Platform file split or not?](/best-practices/platform-file-split-or-not).

## Exporting a class

Since the bundler doesn't rewrite these classes, you can export them like any other class:

```ts
// custom-class.ts
import { NativeClass } from 'ns:interop'

@NativeClass()
export class CustomClass extends NSObject {}

// usage.ts
import { CustomClass } from './custom-class'
```

::: tip Legacy global decorator
With the global `@NativeClass`, declare the class first and export it in a separate statement (`export { CustomClass }`), as the ES5 rewrite expects.
:::
