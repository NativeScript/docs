---
title: iOS Subclassing and conforming to protocols
description: Extend Objective-C classes and conform to Objective-C and Swift protocols from TypeScript or JavaScript.
---

<!-- TODO: add Preview -->

On iOS you can extend Objective-C classes and conform to Objective-C and Swift protocols from your app's code. Since NativeScript 9.2, such a class is a real ES class: import `NativeClass` from `ns:interop`, write a constructor if you need one, and call the base class with `super`.

This page shows the iOS specifics. [Extending native classes](/guide/subclassing/) covers what both platforms share: [the constructor](/guide/subclassing/#the-constructor-always-runs), [lazy registration](/guide/subclassing/#registration-is-lazy) and [the decorator's options](/guide/subclassing/#options).

## Extending iOS classes

The following example extends `UIViewController`:

::: code-group

```ts [TypeScript]
import { NativeClass } from 'ns:interop'

@NativeClass()
class MyViewController extends UIViewController {
  // Overrides a method of the base class.
  viewDidLoad() {
    super.viewDidLoad()
    // Add UI to the view here...
  }

  viewWillAppear(animated: boolean) {
    super.viewWillAppear(animated)
  }

  // A JavaScript-only method, not visible to Objective-C.
  myMethod() {}
}

const controller = new MyViewController()
```

```js [JavaScript]
import { NativeClass } from 'ns:interop'

const MyViewController = NativeClass()(
  class MyViewController extends UIViewController {
    // Overrides a method of the base class.
    viewDidLoad() {
      super.viewDidLoad()
      // Add UI to the view here...
    }

    viewWillAppear(animated) {
      super.viewWillAppear(animated)
    }

    // A JavaScript-only method, not visible to Objective-C.
    myMethod() {}
  },
)

const controller = new MyViewController()
```

:::

Methods that override a method of the base class, or implement a method of a protocol the class adopts, are visible to Objective-C with the signature they override. Any other method is JavaScript-only unless you [expose it](#exposed-method-example).

Without a `name` option, the Objective-C class name is derived from the JS class name. If that name is already taken, the runtime registers the class with a numeric suffix (`MyViewController1`). When native code looks the class up by name, give it a unique `name`, and `eager: true` if native code needs it before JavaScript first uses it. See [Registration is lazy](/guide/subclassing/#registration-is-lazy).

::: info Note
Import `NativeClass` from `ns:interop` in every file that defines a native class. A file that uses the global `@NativeClass` without the import is still rewritten to ES5 by the bundler, and the rewrite drops the decorator's options. See [Import `NativeClass` from `ns:interop`](/guide/subclassing/#import-nativeclass-from-ns-interop).
:::

### Exposed Method Example

A method that neither overrides a base class method nor implements a protocol method has no signature the runtime can infer. To make it callable from Objective-C, for example as a target-action selector, declare its signature in `ios.exposedMethods`:

```ts
import { NativeClass, types } from 'ns:interop'

@NativeClass({
  ios: {
    exposedMethods: {
      // A signature the runtime can't infer: aboutTap isn't inherited from the base class or a protocol.
      aboutTap: { returns: types.void, params: [UIControl] },
    },
  },
})
class MyViewController extends UIViewController {
  viewDidLoad() {
    super.viewDidLoad()
    const aboutButton = UIButton.buttonWithType(UIButtonType.System)
    aboutButton.addTargetActionForControlEvents(
      this,
      'aboutTap',
      UIControlEvents.TouchUpInside,
    )
    this.view.addSubview(aboutButton)
  }

  aboutTap(sender: UIControl) {
    const alert =
      UIAlertController.alertControllerWithTitleMessagePreferredStyle(
        'About',
        null,
        UIAlertControllerStyle.Alert,
      )
    alert.addAction(
      UIAlertAction.actionWithTitleStyleHandler(
        'OK',
        UIAlertActionStyle.Default,
        null,
      ),
    )
    this.presentViewControllerAnimatedCompletion(alert, true, null)
  }
}
```

The method's name is its selector. A selector with several parts is a quoted method name:

```ts
import { NativeClass, types } from 'ns:interop'
import { types as objcTypes } from 'ns:interop/ios'

@NativeClass({
  ios: {
    exposedMethods: {
      'selectorWithX:andY:': {
        returns: types.void,
        params: [objcTypes.id, objcTypes.id],
      },
    },
  },
})
class JSObject extends NSObject {
  'selectorWithX:andY:'(x: any, y: any) {
    /* ... */
  }
}
```

Each entry of `exposedMethods` is a method signature with two properties:

- `returns` - required, a type
- `params` - an array of types, at least one per colon in the selector. A target-action method like `aboutTap` can take the sender even though its selector has no colon.

A type is one of the runtime types:

- A class, such as `UIControl`, for an instance of that class
- A C primitive type from the `types` export of [`ns:interop`](/guide/native-modules#ns-interop), such as `types.void` or `types.int32`
- An Objective-C type from the `types` export of [`ns:interop/ios`](/guide/native-modules#ns-interop-ios), such as `id` or `selector`
- In rare cases, a reference type, struct type and so on, described with the [interop API](/guide/ios-runtime-types)

In TypeScript the decorator checks the class against `exposedMethods`: a class that misses a declared method, or implements it with other types, doesn't compile.

### Overriding properties

Override a native property with a getter and setter, and reach the base implementation through `super`:

```js
import { NativeClass } from 'ns:interop'

const MyView = NativeClass()(
  class MyView extends UIView {
    get backgroundColor() {
      return super.backgroundColor
    }

    set backgroundColor(value) {
      super.backgroundColor = value
    }
  },
)
```

### Overriding Initializers

An ES class can't override `init` or another of its base class's initializers, such as `initWithFrame`: the runtime rejects a class that defines one. Use the constructor instead. It runs for every instance, including the ones native code creates, such as a view controller loaded from a storyboard or a cell a table view reuses. See [The constructor always runs](/guide/subclassing/#the-constructor-always-runs).

The constructor takes a single options object. To pick the native initializer, pass its tokens under `[initializer.args]`: `{ frame }` selects `initWithFrame:`, `{ coder }` selects `initWithCoder:`. Without it, `init` runs.

```ts
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass()
class BadgeView extends UIView {
  label?: string

  constructor(options: Args<{ label: string }, UIView.Initializers>) {
    super(options)
    if (!options[initializer.native]) {
      this.label = options.label
    } else {
      // Created by native code, e.g. a storyboard, which passes none of your options.
      this.label = 'Badge'
    }
  }
}

const badge = new BadgeView({
  label: 'New',
  [initializer.args]: { frame: CGRectMake(0, 0, 48, 24) },
})
```

When native code started the construction, `options[initializer.native]` is a frozen `{ selector, args }` holding the initializer's selector (for example `'initWithCoder:'`) and its arguments. `super(options)` then runs that initializer with those arguments. When the object reached JavaScript already initialized, `selector` is `null` and no initializer runs. `MyClass.alloc().initWithFrame(frame)` from JavaScript takes the same path, so prefer `new`, which can pass your own options.

Don't name your own options after the tokens of one of the base class's initializers. Without `[initializer.args]`, `super(options)` throws when the keys of `options` are exactly such a set of tokens, for example `{ frame }` on a `UIView` subclass. If your class needs an option with that name, pass `super` an object without it.

## Conforming to Objective-C/Swift protocols

List the protocols a class adopts in `ios.protocols`. The following example conforms to the `UIApplicationDelegate` protocol:

::: code-group

```ts [TypeScript]
import { NativeClass } from 'ns:interop'

@NativeClass({
  name: 'MyAppDelegate',
  ios: { protocols: [UIApplicationDelegate] },
})
class MyAppDelegate extends UIResponder implements UIApplicationDelegate {
  private _window?: UIWindow

  // A method from UIApplicationDelegate: its signature comes from the protocol.
  applicationDidFinishLaunchingWithOptions(
    application: UIApplication,
    launchOptions: NSDictionary<string, any>,
  ): boolean {
    this._window = UIWindow.alloc().initWithFrame(UIScreen.mainScreen.bounds)
    this._window.rootViewController = new MyViewController()
    this._window.makeKeyAndVisible()
    return true
  }
}
```

```js [JavaScript]
import { NativeClass } from 'ns:interop'

const MyAppDelegate = NativeClass({
  name: 'MyAppDelegate',
  ios: { protocols: [UIApplicationDelegate] },
})(
  class MyAppDelegate extends UIResponder {
    // A method from UIApplicationDelegate: its signature comes from the protocol.
    applicationDidFinishLaunchingWithOptions(application, launchOptions) {
      this._window = UIWindow.alloc().initWithFrame(UIScreen.mainScreen.bounds)
      this._window.rootViewController = new MyViewController()
      this._window.makeKeyAndVisible()
      return true
    }
  },
)
```

:::

::: warning Application.ios.delegate
When you assign a delegate class to `Application.ios.delegate`, `@nativescript/core` 9.2 looks for `UIApplicationDelegate` only in a static `ObjCProtocols`, and warns when it isn't there, even if `ios.protocols` lists it. For that class, keep `static ObjCProtocols = [UIApplicationDelegate]` for now, as shown in [Application](/core/application).
:::

Let's look how to declare a delegate in TypeScript by setting one for the [Tesseract-OCR-iOS](https://github.com/gali8/Tesseract-OCR-iOS/wiki/Using-Tesseract-OCR-iOS/6510b29bbf18655f29a26f484b00a24cc66ed88b) API:

```ts
interface G8TesseractDelegate extends NSObjectProtocol {
  preprocessedImageForTesseractSourceImage?(
    tesseract: G8Tesseract,
    sourceImage: UIImage,
  ): UIImage
  progressImageRecognitionForTesseract?(tesseract: G8Tesseract): void
  shouldCancelImageRecognitionForTesseract?(tesseract: G8Tesseract): boolean
}
```

Implementing the delegate:

```ts
import { NativeClass } from 'ns:interop'

// Native delegates usually extend NSObject. When in doubt, extend NSObject.
@NativeClass({ ios: { protocols: [G8TesseractDelegate] } })
class G8TesseractDelegateImpl extends NSObject implements G8TesseractDelegate {
  preprocessedImageForTesseractSourceImage(
    tesseract: G8Tesseract,
    sourceImage: UIImage,
  ): UIImage {
    console.info('preprocessedImageForTesseractSourceImage')
    return sourceImage
  }

  progressImageRecognitionForTesseract(tesseract: G8Tesseract) {
    console.info('progressImageRecognitionForTesseract')
  }

  shouldCancelImageRecognitionForTesseract(tesseract: G8Tesseract): boolean {
    console.info('shouldCancelImageRecognitionForTesseract')
    return false
  }
}
```

Using the class conforming to the `G8TesseractDelegate`:

```ts
let delegate: G8TesseractDelegateImpl

function image2text(image: UIImage): string {
  const tess = new G8Tesseract()

  // tess.delegate is weak: Objective-C doesn't retain the delegate, so keep a
  // reference to it for as long as the Tesseract instance is alive.
  delegate = new G8TesseractDelegateImpl()
  tess.delegate = delegate

  tess.image = image
  const results: boolean = tess.recognize()
  if (results == true) {
    return tess.recognizedText
  } else {
    return 'ERROR'
  }
}
```

A delegate that needs to reach back to the object that created it takes it as a constructor option. Keep it as a `WeakRef`, so the delegate doesn't keep its owner alive:

```ts
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass({ ios: { protocols: [UITextFieldDelegate] } })
class TextFieldDelegateImpl extends NSObject implements UITextFieldDelegate {
  owner?: WeakRef<MyTextField>

  constructor(options: Args<{ owner: WeakRef<MyTextField> }>) {
    super(options)
    if (!options[initializer.native]) {
      this.owner = options.owner
    }
  }

  textFieldShouldReturn(textField: UITextField): boolean {
    this.owner?.deref()?.onReturn()
    return true
  }
}

const delegate = new TextFieldDelegateImpl({ owner: new WeakRef(this) })
```

## Things to know

- **Avoid extending your own native subclasses.** If `B extends A extends UIView`, `B` is a subclass of `A` natively too, but this is supported on a best-effort basis only. See [Class hierarchies](/guide/subclassing/#class-hierarchies).
- **Class clusters behave like Objective-C.** A subclass of `NSArray`, `NSString` or another class cluster is a real subclass, with the restrictions Objective-C puts on one.
- **No `#private` fields in [canary mode](/guide/object-lifetime#canary-mode).** Use ordinary properties, or a `WeakMap` keyed by the instance.
- **Classes defined in a worker get a suffixed name** (`MyView_2`), and `eager` is ignored there. Native code can't look them up by their unsuffixed name.
- Native frameworks are also available as modules, for example `import { UIView } from 'ns:native/ios/UIKit'`. See [`ns:native`](/guide/native-modules#ns-native).

## Limitations

- You should not extend an already extended class. It works on a best-effort basis only, and that support may be dropped in a future version. See [Class hierarchies](/guide/subclassing/#class-hierarchies).
- You can't override static methods or properties
- You can't expose static methods or properties

## Legacy forms

Before NativeScript 9.2, native subclasses were written with the `.extend()` API, or with the global `@NativeClass` decorator and statics. Both still work. New code should use the ES class form above. To move existing classes over, see [Migrating from the legacy forms](/guide/subclassing/#migrating-from-the-legacy-forms).

`.extend()` is available on every native class. It takes an object with the class's members and an optional second object with the native signature: `name`, `protocols` and `exposedMethods`, with the same meaning as the `NativeClass` options. Base class implementations are reached through `this.super`:

```js
const MyViewController = UIViewController.extend(
  {
    viewDidLoad: function () {
      this.super.viewDidLoad()
    },
    aboutTap: function (sender) {},
  },
  {
    name: 'MyViewController',
    protocols: [UITextFieldDelegate],
    exposedMethods: {
      aboutTap: { returns: interop.types.void, params: [UIControl] },
    },
  },
)
```

A class written with the global `@NativeClass` (without importing it from `ns:interop`) declared protocols and exposed methods with the statics `ObjCProtocols` and `ObjCExposedMethods`, and set up instances in an `init` override or a static factory, because its constructor didn't run for instances native code created. These forms are deprecated: on a class that imports `NativeClass` from `ns:interop`, the statics still work but log a deprecation warning, and methods that override an initializer are rejected.
