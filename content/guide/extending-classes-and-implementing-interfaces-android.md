---
title: Android Subclassing and Implementing interfaces
description: NativeScript gives you full access to the native platform, you can subclass native classes in your JavaScript/TypeScript code, implement native interfaces and more.
contributors:
  - Ombuweb
  - rigor789
---

Since NativeScript 9.2, a class that extends a Java or Kotlin class is a real ES class. Import `NativeClass` from `ns:interop` and decorate the class with it. This page shows the Android specifics. For the parts both platforms share (the constructor contract, lazy registration, the options), see [Extending native classes](/guide/subclassing/).

## Extending Kotlin and Java classes

### Subclassing Kotlin and Java classes

The following examples demonstrate how to subclass Kotlin/Java classes in NativeScript:

::: code-group

```kotlin [Kotlin]
class MyButton(context: Context) : android.widget.Button(context) {
    override fun setEnabled(enabled: Boolean) {
        super.setEnabled(enabled)
    }
}

val btn = MyButton(context)
```

```java [Java]
public class MyButton extends android.widget.Button {
    public MyButton(Context context) {
        super(context);
    }

    @Override
    public void setEnabled(boolean enabled) {
        super.setEnabled(enabled);
    }
}

MyButton btn = new MyButton(context);
```

:::

Doing the same in NativeScript:

::: code-group

```ts [via TypeScript]
import { NativeClass } from 'ns:interop'

@NativeClass()
class MyButton extends android.widget.Button {
  setEnabled(enabled: boolean): void {
    super.setEnabled(enabled)
  }
}

const button = new MyButton(context)
```

```js [via JavaScript]
import { NativeClass } from 'ns:interop'

const MyButton = NativeClass()(
  class extends android.widget.Button {
    setEnabled(enabled) {
      super.setEnabled(enabled)
    }
  },
)

const button = new MyButton(context)
```

:::

Importing `NativeClass` from `ns:interop` is what makes the bundler leave the class as a real ES class. Every class that extends a Java type needs the decorator, at every level of a hierarchy. In plain JavaScript, call it as a function, as above.

A class without a constructor of its own is created the way its Java class is: `new MyButton(context)` runs the `Button(Context)` constructor. Methods call the base implementation with `super`, as in any ES class.

::: warning The global `@NativeClass` is deprecated
`@NativeClass` used without the import still works, but the bundler rewrites the class to ES5 and removes the decorator together with its options. `name`, `eager` and `android.interfaces` only apply to the `NativeClass` imported from `ns:interop`. See [Migrating from the legacy forms](/guide/subclassing/#migrating-from-the-legacy-forms).
:::

### Constructors

A constructor runs for every instance, including the ones Java creates: Android starting an activity, or a layout inflating a view. Because Java can create an instance with arguments you didn't choose, a class that declares a constructor takes a single options object:

- When your code creates the instance, the options hold your own keys. Pass the Java constructor's arguments to `super(...)` positionally, as in `super(context)`, or as an array in `[initializer.args]`.
- When Java creates the instance, `[initializer.native]` is set to a frozen `{ signature, args }`: the JNI signature of the Java constructor that ran, such as `(Landroid/content/Context;)V`, and its arguments. Your own keys aren't there. Java has already run its constructor, so `super(options)` attaches to that instance.

A class that both your code and Java may create handles both cases:

::: code-group

```ts [via TypeScript]
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass()
class Badge extends android.widget.TextView {
  label = ''

  constructor(
    options: Args<{ context: android.content.Context; label: string }>,
  ) {
    if (options[initializer.native]) {
      super(options)
    } else {
      super(options.context)
      this.label = options.label
    }
  }
}

const badge = new Badge({ context, label: 'new' })
```

```js [via JavaScript]
import { NativeClass, initializer } from 'ns:interop'

const Badge = NativeClass()(
  class extends android.widget.TextView {
    label = ''

    constructor(options) {
      if (options[initializer.native]) {
        super(options)
      } else {
        super(options.context)
        this.label = options.label
      }
    }
  },
)

const badge = new Badge({ context, label: 'new' })
```

:::

A class whose Java base has a constructor without parameters can always pass the options on with `super(options)`. See [The constructor always runs](/guide/subclassing/#the-constructor-always-runs) for the full contract and the `Args` type.

::: warning Note
A class may not define an `init` method. That is the constructor hook of `.extend()` classes; in an ES class, use the constructor.
:::

### Creating an anonymous Java class which extends from the base Java `java.lang.Object` class

::: code-group

```ts [via TypeScript]
import { NativeClass } from 'ns:interop'

@NativeClass()
class MyClass extends java.lang.Object {
  toString(): string {
    // override Object's toString
  }
}

const myClassInstance = new MyClass()
```

```js [via JavaScript]
import { NativeClass } from 'ns:interop'

const MyClass = NativeClass()(
  class extends java.lang.Object {
    toString() {
      // override Object's toString
    }
  },
)

const myClassInstance = new MyClass()
```

:::

Without a `name`, the runtime names the Java class after where the JS class is defined.

### Creating named Java classes

To create a named Java class which extends from the `java.lang.Object` class, pass its fully qualified name as `name`:

::: code-group

```ts [via TypeScript]
import { NativeClass } from 'ns:interop'

@NativeClass({ name: 'org.nativescript.example.MyClass' })
class MyClass extends java.lang.Object {
  toString(): string {
    // override Object's toString
  }
}

const myClassInstance = new MyClass()

// note: this may result in a TypeScript error because the namespace is not typed
// this can be safely ignored with // @ts-ignore
// or by type-casting to `any` for example.
const myClassInstance2 = new org.nativescript.example.MyClass()
const myClassInstance3 = new (org as any).nativescript.example.MyClass()
```

<!-- // or you can generate types to use with 'ns typings android' -->

```js [via JavaScript]
import { NativeClass } from 'ns:interop'

const MyClass = NativeClass({ name: 'org.nativescript.example.MyClass' })(
  class extends java.lang.Object {
    toString() {
      // override Object's toString
    }
  },
)

const myClassInstance = new MyClass()
const myClassInstance2 = new org.nativescript.example.MyClass()
```

:::

Once the class has registered, its Java name refers to the class itself: `org.nativescript.example.MyClass === MyClass`.

The class registers the first time JS uses it. If Android or other native code looks the class up by its name before that, for example an activity listed in `AndroidManifest.xml` or a view inflated from an XML layout, also set `eager: true`. See [Extending Android Activity](#extending-android-activity).

:::tip
Unlike in Java, where you can extend an abstract class inline with `new java.arbitrary.abstract.Class() { }`, in NativeScript you declare a class that extends it, as in the previous examples.
:::

## Custom Android Application and Activity

NativeScript provides a way to create custom `android.app.Application` and [android.app.Activity](#extending-android-activity) implementations.

### Extending Android Application

Create a new TypeScript file in the root of your project folder - name it `application.android.ts` or `application.android.js` if you are using plain JS.

::: info Note
Note the `*.android` suffix - we want this file packaged for Android only.
:::

A minimal example of the custom Application class:

::: code-group

```ts [TypeScript]
import { NativeClass } from 'ns:interop'

@NativeClass({ name: 'org.nativescript.example.Application' })
class Application extends android.app.Application {
  public onCreate(): void {
    super.onCreate()

    // At this point modules have already been initialized
    // Enter custom initialization code here
  }

  public attachBaseContext(baseContext: android.content.Context) {
    super.attachBaseContext(baseContext)

    // This code enables MultiDex support for the application (if needed)
    // androidx.multidex.MultiDex.install(this);
  }
}
```

```js [JavaScript]
import { NativeClass } from 'ns:interop'

NativeClass({ name: 'org.nativescript.example.Application' })(
  class extends android.app.Application {
    onCreate() {
      super.onCreate()

      // At this point modules have already been initialized
      // Enter custom initialization code here
    }

    attachBaseContext(base) {
      super.attachBaseContext(base)
      // This code enables MultiDex support for the application (if needed compile androidx.multidex:multidex)
      // androidx.multidex.MultiDex.install(this);
    }
  },
)
```

:::

To use the custom Application class, modify the application entry in the `AndroidManifest.xml` in `App_Resources/Android/`:

```xml
<application
  android:name="org.nativescript.example.Application"
  android:allowBackup="true"
  android:icon="@mipmap/ic_launcher"
  android:label="@string/app_name"
  android:theme="@style/AppTheme">
```

Lastly, in order to correctly include the custom Application class, the extended Android application should be added to the webpack.config.js file.

```js
const webpack = require('@nativescript/webpack')

module.exports = (env) => {
  webpack.init(env)

  webpack.chainWebpack((config) => {
    if (webpack.Utils.platform.getPlatformName() === 'android') {
      // make sure the path to the application.android.(js|ts)
      // is relative to the webpack.config.js
      config.entry('application').add('./application.android')
    }
  })

  return webpack.resolveConfig()
}
```

The source code of `application.android.ts` is bundled separately as `application.js` file which is loaded from the native Application.java class on launch.

The `bundle.js` and `vendor.js` files are not loaded early enough in the application launch. That's why the logic in `application.android.ts` is needed to be bundled separately in order to be loaded as early as needed in the application lifecycle.

With `@nativescript/vite`, list the file in the [`NS_APP_COMPONENTS`](/configuration/vite) environment variable instead. Under HMR, Vite still builds a listed `Application` into the APK, so the class is prebuilt. It recognizes the file by a class that extends `android.app.Application` or `androidx.multidex.MultiDexApplication` directly.

::: warning Note
This approach will not work if `application.android.ts` requires external modules, such as npm packages or other files of your app. Built-in `ns:` modules such as `ns:interop` are provided by the runtime, so you can import them.
:::

<!-- TODO: add Preview -->

### Extending Android Activity

@nativescript/core ships with a default `androidx.appcompat.app.AppCompatActivity` implementation, that bootstraps the NativeScript application, without forcing users to declare their custom Activity in every project. In some cases you may need to implement a custom Android Activity.

Create a new `./src/activity.android.ts` or `./src/activity.android.js` when using plain JS.

::: info Note
Note the `.android` suffix - we only want this file on Android.
:::

Android creates an activity by the name in `AndroidManifest.xml`, before your JavaScript uses the class. So the class needs both a `name` and `eager: true`:

- `name` is the Java class name the manifest refers to.
- `eager: true` registers the class as soon as the decorator runs, instead of the first time JS uses it. Under HMR, the app's code isn't in the APK when the Android build runs, so no Java class is prebuilt for it, and the runtime has to generate it before Android looks it up.

The same applies to anything else Android or native code creates from the class name: services, broadcast receivers and content providers listed in the manifest, and views inflated from XML layouts.

A basic Activity can be implemented as follows:

::: code-group

```ts [TypeScript]
import { NativeClass } from 'ns:interop'
import {
  Frame,
  Application,
  setActivityCallbacks,
  AndroidActivityCallbacks,
} from '@nativescript/core'

@NativeClass({ name: 'org.nativescript.example.CustomActivity', eager: true })
class CustomActivity extends androidx.appcompat.app.AppCompatActivity {
  public isNativeScriptActivity

  private _callbacks: AndroidActivityCallbacks

  public onCreate(savedInstanceState: android.os.Bundle): void {
    Application.android.init(this.getApplication())
    this.isNativeScriptActivity = true
    if (!this._callbacks) {
      setActivityCallbacks(this)
    }

    this._callbacks.onCreate(
      this,
      savedInstanceState,
      this.getIntent(),
      super.onCreate,
    )
  }

  public onNewIntent(intent: android.content.Intent): void {
    this._callbacks.onNewIntent(
      this,
      intent,
      super.setIntent,
      super.onNewIntent,
    )
  }

  public onSaveInstanceState(outState: android.os.Bundle): void {
    this._callbacks.onSaveInstanceState(
      this,
      outState,
      super.onSaveInstanceState,
    )
  }

  public onStart(): void {
    this._callbacks.onStart(this, super.onStart)
  }

  public onStop(): void {
    this._callbacks.onStop(this, super.onStop)
  }

  public onDestroy(): void {
    this._callbacks.onDestroy(this, super.onDestroy)
  }

  public onPostResume(): void {
    this._callbacks.onPostResume(this, super.onPostResume)
  }

  public onBackPressed(): void {
    this._callbacks.onBackPressed(this, super.onBackPressed)
  }

  public onRequestPermissionsResult(
    requestCode: number,
    permissions: Array<string>,
    grantResults: Array<number>,
  ): void {
    this._callbacks.onRequestPermissionsResult(
      this,
      requestCode,
      permissions,
      grantResults,
      undefined /*TODO: Enable if needed*/,
    )
  }

  public onActivityResult(
    requestCode: number,
    resultCode: number,
    data: android.content.Intent,
  ): void {
    this._callbacks.onActivityResult(
      this,
      requestCode,
      resultCode,
      data,
      super.onActivityResult,
    )
  }
}
```

```js [JavaScript]
import { NativeClass } from 'ns:interop'
import { Frame, Application, setActivityCallbacks } from '@nativescript/core'

NativeClass({ name: 'org.nativescript.example.CustomActivity', eager: true })(
  class extends androidx.appcompat.app.AppCompatActivity {
    onCreate(savedInstanceState) {
      // Used to make sure the App is inited in case onCreate is called before the rest of the framework
      Application.android.init(this.getApplication())

      this.isNativeScriptActivity = true
      if (!this._callbacks) {
        setActivityCallbacks(this)
      }
      // Modules will take care of calling super.onCreate, do not call it here
      this._callbacks.onCreate(
        this,
        savedInstanceState,
        this.getIntent(),
        super.onCreate,
      )

      // Add custom initialization logic here
    }

    onNewIntent(intent) {
      this._callbacks.onNewIntent(
        this,
        intent,
        super.setIntent,
        super.onNewIntent,
      )
    }

    onSaveInstanceState(outState) {
      this._callbacks.onSaveInstanceState(
        this,
        outState,
        super.onSaveInstanceState,
      )
    }

    onStart() {
      this._callbacks.onStart(this, super.onStart)
    }

    onStop() {
      this._callbacks.onStop(this, super.onStop)
    }

    onDestroy() {
      this._callbacks.onDestroy(this, super.onDestroy)
    }

    onPostResume() {
      this._callbacks.onPostResume(this, super.onPostResume)
    }

    onBackPressed() {
      this._callbacks.onBackPressed(this, super.onBackPressed)
    }

    onRequestPermissionsResult(requestCode, permissions, grantResults) {
      this._callbacks.onRequestPermissionsResult(
        this,
        requestCode,
        permissions,
        grantResults,
        undefined,
      )
    }

    onActivityResult(requestCode, resultCode, data) {
      this._callbacks.onActivityResult(
        this,
        requestCode,
        resultCode,
        data,
        super.onActivityResult,
      )
    }

    /* Add any other events you need to capture */
  },
)
```

:::

:::warning Note
The `this._callbacks` property is automatically assigned to your extended class by the `frame.setActivityCallbacks` method. It implements the [AndroidActivityCallbacks interface](/api/interface/AndroidActivityCallbacks) and allows core to get notified for important Activity events. It is **important** to use these callbacks, as many parts of NativeScript rely on them!
:::

Next, modify the activity in `App_Resources/Android/src/main/AndroidManifest.xml`

```xml
<activity
  android:name="org.nativescript.example.CustomActivity"
  android:label="@string/title_activity_kimera"
  android:configChanges="keyboardHidden|orientation|screenSize">
```

An eager class only exists once the module that declares it has run, so that module has to run at startup: import it from your app's entry, or list it as an app component. A module that loads later is too late. With `@nativescript/webpack`, add it to `appComponents` in `webpack.config.js`, or pass [`--env.appComponents`](/configuration/webpack#env-appcomponents):

```js
const webpack = require('@nativescript/webpack')

module.exports = (env) => {
  webpack.init(env)
  env.appComponents = (env.appComponents || []).concat([
    './src/activity.android',
  ])

  return webpack.resolveConfig()
}
```

With `@nativescript/vite`, list it in the [`NS_APP_COMPONENTS`](/configuration/vite) environment variable.

A named class that your JavaScript uses before Android looks it up doesn't need `eager`. Reading `.class` registers the class, so an activity you start yourself exists by the time Android creates it:

```ts
import { NativeClass } from 'ns:interop'
import { Utils } from '@nativescript/core'

@NativeClass({ name: 'org.example.SettingsActivity' })
class SettingsActivity extends androidx.appcompat.app.AppCompatActivity {}

export function openSettings() {
  const context = Utils.android.getApplicationContext()
  const intent = new android.content.Intent(context, SettingsActivity.class)
  intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
  context.startActivity(intent)
}
```

## Implementing Kotlin and Java interfaces

The next example shows how to implement an interface in Kotlin/Java with NativeScript. For a one-off implementation, pass the implementation object to the interface constructor function. The syntax is close to [Java Anonymous Classes](https://docs.oracle.com/javase/tutorial/java/javaOO/anonymousclasses.html).

::: code-group

```kotlin [Kotlin]
button.setOnClickListener {
    // Perform action on click
}
```

```java [Java]
button.setOnClickListener(new View.OnClickListener() {
    public void onClick(View v) {
        // Perform action on click
    }
});
```

:::

The same can be implemented in NativeScript:

```ts
button.setOnClickListener(
  new android.view.View.OnClickListener({
    onClick() {
      // Perform action on click
    },
  }),
)
```

For a named implementation, or one with its own state, declare a class that extends `java.lang.Object` and list the interfaces in `android.interfaces`:

::: code-group

```ts [TypeScript]
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass({ android: { interfaces: [android.view.View.OnClickListener] } })
class ClickListener
  extends java.lang.Object
  implements android.view.View.OnClickListener
{
  owner?: Owner

  constructor(options: Args<{ owner: Owner }>) {
    super(options)
    if (!options[initializer.native]) {
      this.owner = options.owner
    }
  }

  onClick(view: android.view.View): void {
    // Perform action on click
  }
}

nativeView.setOnClickListener(new ClickListener({ owner }))
```

```js [JavaScript]
import { NativeClass, initializer } from 'ns:interop'

const ClickListener = NativeClass({
  android: { interfaces: [android.view.View.OnClickListener] },
})(
  class extends java.lang.Object {
    constructor(options) {
      super(options)
      if (!options[initializer.native]) {
        this.owner = options.owner
      }
    }

    onClick(view) {
      // Perform action on click
    }
  },
)

nativeView.setOnClickListener(new ClickListener({ owner }))
```

:::

`java.lang.Object` has a constructor without parameters, so the class passes its options on with `super(options)`.

## Prebuilt and runtime-generated classes

Android needs a Java class for every JS class that extends a Java type. The static binding generator builds them into the APK at build time when it can read the class from the bundle: the base is a Java type it can name, and the options are literals. When it finds a class it can't prebuild, the build warns and gives the reason, in `runSbg: Warning: ...` lines.

A class that isn't prebuilt still works: the runtime generates its Java class the first time the class is used, or when the decorator runs if the class is `eager`. A class that extends another ES class is always generated at runtime; extending an ES class is supported on a best-effort basis only, and that support may be dropped in a future version.

To see which classes the runtime had to generate, set `warnRuntimeGeneratedClasses` in `nativescript.config.ts`. A debug build then logs each one, once, with its call site:

```ts
// nativescript.config.ts
import { defineConfig } from 'nativescript'

export default defineConfig({
  // ...
  runtimeOptions: { warnRuntimeGeneratedClasses: true },
})
```

Under Vite HMR, only a custom `Application` is prebuilt, so expect a warning for every other class there.

::: tip
Java types are also available as modules (experimental): `import { Button } from 'ns:native/android/android.widget'` gives the same class as `android.widget.Button`, and the static binding generator prebuilds a subclass of either. See [`ns:native`](/guide/native-modules#ns-native).
:::

::: info Note
In [canary mode](/guide/object-lifetime#canary-mode), don't use `#private` fields in native subclasses. Use ordinary properties, or a `WeakMap` keyed by the instance.
:::

## Legacy forms

Before NativeScript 9.2, native subclasses were written with `.extend()`, or as TypeScript classes with the global `@NativeClass` and the `@JavaProxy` and `@Interfaces` decorators. These forms still work. The global `@NativeClass`, `@JavaProxy`, `@Interfaces` and `static interfaces` are deprecated. Classes created with `.extend()` are unchanged:

```js
const MyButton = android.widget.Button.extend(
  'org.nativescript.example.MyButton',
  {
    // constructor
    init() {},

    setEnabled(enabled) {
      this.super.setEnabled(enabled)
    },
  },
)
```

The first argument, the Java class name, is optional. An `interfaces` array in the implementation object lists the interfaces the class implements.

To move a class to the ES form, see [Migrating from the legacy forms](/guide/subclassing/#migrating-from-the-legacy-forms).
