# NativeScript AI Agent Context

This document provides comprehensive context for AI coding assistants to help build high-quality NativeScript applications. NativeScript is a framework for building truly native apps for iOS, Android, tvOS, visionOS, etc. using JavaScript, TypeScript, or any framework that transpiles to JavaScript.

## Project Overview

NativeScript provides:
- **Direct native API access** - No wrappers, no plugins needed for most platform APIs
- **Cross-platform development** - Single codebase for multiple platforms
- **Framework flexibility** - Works with Angular, Vue, Solid, Svelte, React, or plain TypeScript
- **Native performance** - pure native UI rendering

## Project Structure

A typical NativeScript project structure:

```
my-app/
├── App_Resources/           # Platform-specific resources (icons, configs, native code)
│   ├── Android/            # Android specific resources
│   │   └── src/main/res/   # Android resources (drawables, values, etc.)
│   └── iOS/                # iOS specific resources
│       └── src/            # Swift/ObjC native code
├── src/                    # Application source code
│   ├── app.ts              # Application entry point
│   ├── app.css             # Global styles
│   └── ...                 # Components, pages, etc.
├── nativescript.config.ts  # NativeScript configuration
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript configuration
└── webpack.config.js       # Build configuration (optional with Vite)
```

## Core Imports

Always import from `@nativescript/core`:

```typescript
import {
  Application,
  Observable,
  Frame,
  Page,
  Color,
  Utils,
  Device,
  Screen,
  isAndroid,
  isIOS,
  File,
  Folder,
  knownFolders,
  Http,
  ImageSource,
  ObservableArray,
} from '@nativescript/core'
```

## UI Components

### Layout Containers
- `GridLayout` - Table-like layout with rows and columns
- `StackLayout` - Stacks children vertically or horizontally
- `FlexboxLayout` - CSS Flexbox-like layout
- `AbsoluteLayout` - Position children with absolute coordinates
- `DockLayout` - Dock children to edges
- `WrapLayout` - Wraps children to next row/column

### Navigation Components
- `Frame` - Navigation container
- `Page` - Screen content container
- `ActionBar` - Top navigation bar

### Common Components
- `Label` - Text display
- `Button` - Tappable button
- `TextField` - Single-line text input
- `TextView` - Multi-line text input
- `Image` - Image display
- `ListView` - Scrollable list with view recycling
- `ScrollView` - Scrollable container
- `WebView` - Embedded web browser
- `Switch`, `Slider`, `Progress`, `ActivityIndicator`
- `DatePicker`, `TimePicker`, `ListPicker`
- `SearchBar`, `SegmentedBar`, `TabView`

## Best Practices

### 1. View Bindings - Use Direct Property Binding

**Bad:**
```xml
<Label text="{{ getMyText() }}" />
```

**Good:**
```xml
<Label text="{{ myText }}" />
```

Direct property binding provides 1-1 data projection for optimal view rendering performance.

### 2. ListView - Use Template Selectors for Conditional Layouts

**Bad:** Using `v-if`/`ngIf` inside ListView items causes view creation/destruction during scroll.

**Good:** Use `itemTemplateSelector` for different row layouts:

```xml
<ListView items="{{ items }}" itemTemplateSelector="{{ selectTemplate }}">
  <ListView.itemTemplates>
    <template key="header">
      <Label text="{{ title }}" class="header" />
    </template>
    <template key="item">
      <Label text="{{ name }}" />
    </template>
  </ListView.itemTemplates>
</ListView>
```

```typescript
selectItemTemplate(item, index, items) {
  return item.isHeader ? 'header' : 'item';
}
```

### 3. Visibility vs v-if/ngIf

- `v-if`/`ngIf` - Completely destroys/recreates views (expensive during scroll)
- `visibility: 'collapse'` or `hidden: true` - Hides view without destroying it
- `visibility: 'hidden'` - Hides but maintains layout space

Use `hidden` or `visibility` for performance-critical scenarios like scrolling.

### 4. iOS Delegates - Always Retain References

**Bad:**
```typescript
controller.delegate = new MyDelegateImpl({ owner: new WeakRef(this) })
```

**Good:**
```typescript
this.delegateRef = new MyDelegateImpl({ owner: new WeakRef(this) })
controller.delegate = this.delegateRef
```

Delegate properties are usually weak on iOS, so a delegate nothing else retains is released. Keep the owner in the delegate as a `WeakRef`: a strong back reference is a JS ↔ native cycle, which leaks in canary mode.

### 5. Timers and Intervals - Always Clean Up

```typescript
// Store reference
this.intervalId = setInterval(() => { /* ... */ }, 1000)

// Clean up in appropriate lifecycle
clearInterval(this.intervalId)
```

Rogue timers cause memory leaks and unexpected behavior.

## Extending Native Classes

Since NativeScript 9.2, a class that extends a native class is a real ES class. Import `NativeClass` from `ns:interop` (not the global `@NativeClass`, which is deprecated: the bundler rewrites it to ES5 and drops its options). Docs: https://docs.nativescript.org/guide/subclassing/

### Rules

- Import `NativeClass` from `'ns:interop'` in every file that declares a native subclass, and decorate every native subclass.
- Extend native classes directly. Extending a class that already extends a native class is best-effort only and may be dropped.
- The constructor runs for every instance, including ones native code creates. It takes a single options object: `constructor(options: Args<{ owner: Owner }>)`, then `super(options)`. `options[initializer.native]` is set when native code created the instance (your own options are absent then).
- Don't write static `initWithOwner` factories, `init` or other initializer overrides, or `return global.__native(this)`. Use the constructor.
- Call base methods with `super.method()`.
- Options replace the old statics and decorators: `name` (was `@JavaProxy` on Android), `android: { interfaces }` (was `@Interfaces` / `static interfaces`), `ios: { protocols, exposedMethods }` (was `static ObjCProtocols` / `static ObjCExposedMethods`).
- Classes register lazily on first use. Set `name` and `eager: true` for classes native code looks up by name (storyboards, `NSClassFromString`, Android manifest activities/services, views inflated from XML), and import their module from the app entry so it runs at startup.
- No `#private` fields in native subclasses when canary mode is on.

### Android

```typescript
import { NativeClass, initializer, type Args } from 'ns:interop'

@NativeClass()
class MyButton extends android.widget.Button {
  setEnabled(enabled: boolean): void {
    super.setEnabled(enabled)
  }
}

const button = new MyButton(context)

@NativeClass({ android: { interfaces: [android.view.View.OnClickListener] } })
class ClickHandler extends java.lang.Object {
  owner?: WeakRef<MyView>

  constructor(options: Args<{ owner: WeakRef<MyView> }>) {
    super(options)
    if (!options[initializer.native]) this.owner = options.owner
  }

  onClick(view: android.view.View) {
    this.owner?.deref()?.onTap()
  }
}

@NativeClass({ name: 'org.example.MainActivity', eager: true })
class MainActivity extends androidx.appcompat.app.AppCompatActivity {
  onCreate(savedInstanceState: android.os.Bundle) {
    super.onCreate(savedInstanceState)
  }
}
```

### iOS

```typescript
import { NativeClass, initializer, types, type Args } from 'ns:interop'

@NativeClass({
  ios: {
    protocols: [UITableViewDelegate],
    exposedMethods: {
      dismissKeyboard: { returns: types.void, params: [UITapGestureRecognizer] },
    },
  },
})
export class MyDelegateImpl extends NSObject implements UITableViewDelegate {
  owner?: WeakRef<MyView>

  constructor(options: Args<{ owner: WeakRef<MyView> }>) {
    super(options)
    if (!options[initializer.native]) this.owner = options.owner
  }

  dismissKeyboard(recognizer: UITapGestureRecognizer) {
    recognizer.view?.endEditing(true)
  }
}

@NativeClass({ name: 'ProfileViewController', eager: true })
class ProfileViewController extends UIViewController {
  viewDidLoad(): void {
    super.viewDidLoad()
  }
}
```

Pick the initializer with `[initializer.args]`: `new MyView({ [initializer.args]: { frame } })` runs `initWithFrame:`.

### Cross-Platform Native Classes in Single File

```typescript
import { NativeClass } from 'ns:interop'

function createCustomClass() {
  if (__ANDROID__) {
    @NativeClass()
    class CustomClass extends android.view.View {
      // Android implementation
    }
    return CustomClass
  } else {
    @NativeClass()
    class CustomClass extends NSObject {
      // iOS implementation
    }
    return CustomClass
  }
}
const CustomClass = createCustomClass()
```

## Native APIs as Modules

Native globals (`UIView`, `android.widget.Button`, `interop`) still work, but new code should import from the `ns:` modules. They return the same objects as the globals. Docs: https://docs.nativescript.org/guide/native-modules

```typescript
import { UIButton, UIButtonType } from 'ns:native/ios/UIKit'
import { Button } from 'ns:native/android/android.widget'
import { tryResolve } from 'ns:native'
import { Reference, alloc, sizeof, types } from 'ns:interop' // memory helpers are iOS-only
import { adopt, bufferFromData } from 'ns:interop/ios'
import { long, newJavaArray } from 'ns:interop/android' // replace the long() and Array.create globals
import { getConfig, setConfig } from 'ns:runtime'

const GlassEffect = tryResolve('ns:native/ios/UIKit/UIGlassEffect') // undefined when the OS lacks it
```

A namespace of another platform is empty, so `ns:native/ios/UIKit` reads `undefined` on Android. Named imports are lowered by the bundler; don't use `export * from 'ns:native/...'`.

## Object Lifetime (Canary Mode)

By default (`resurrecting`), the runtime resurrects JS wrappers and breaks JS ↔ native cycles from the native side, which avoids leaks but can release objects you still use. Canary mode (experimental, recommended in development) never releases what JS can reach, but real cycles leak. Docs: https://docs.nativescript.org/guide/object-lifetime

```typescript
// nativescript.config.ts
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.nativescript.myapp',
  runtimeOptions: {
    wrapperLifetime: { mode: 'canary' },
  },
})
```

- Break back references (closures over `this`, bound methods) with `WeakRef`.
- Keep data for plain native objects in a `WeakMap` keyed by the object, not as properties on the wrapper (or use `scope: 'all'`).
- Find leaks with `getWrapperClassCounts()` (compare before/after repeating a journey) and `findLeakCycles()` from `ns:runtime`, or the Native Leaks panel in `npx @nativescript/devtools`.

## Data Binding with Observable

```typescript
import { Observable, EventData } from '@nativescript/core'

export class ViewModel extends Observable {
  private _counter: number = 0

  get counter(): number {
    return this._counter
  }

  set counter(value: number) {
    if (this._counter !== value) {
      this._counter = value
      this.notifyPropertyChange('counter', value)
    }
  }

  onTap(args: EventData) {
    this.counter++
  }
}
```

## Platform Conditionals

Various conditional helpers are provided by @nativescript/core in addition to global macros provided by all NativeScript bundlers (webpack, vite, etc.):

```typescript
import { isAndroid, isIOS, isTvOS, isVisionOS } from '@nativescript/core'

if (isAndroid) {
  // Android-specific code
}

if (isIOS) {
  // iOS-specific code (also true on tvOS and visionOS)
}

if (isTvOS) {
  // tvOS-specific code (Apple TV)
}

if (isVisionOS) {
  // visionOS-specific code
}

// Build-time macros (removed during compilation for other platform)
if (__ANDROID__) {
  // Only compiled for Android
}

if (__IOS__) {
  // Only compiled for iOS
}

if (__VISIONOS__) {
  // Only compiled for visionOS
}

if (__TVOS__) {
  // Only compiled for tvOS
}

if (__APPLE__) {
  // Compiled for iOS, tvOS and visionOS
}

if (__DEV__) {
  // Development-only code
}
```

## Platform-Specific Files

Use platform suffixes for completely different implementations:
- `my-component.android.ts` - Android only
- `my-component.ios.ts` - iOS, plus tvOS and visionOS when they have no file of their own
- `my-component.tvos.ts` - tvOS only

Or use conditionals within same file for shared logic with platform differences.

## Multithreading with Workers

```typescript
// main-thread.ts
const worker = new Worker(new URL('./my-script.worker', import.meta.url))

worker.postMessage({ data: 'process this' })

worker.onmessage = (e) => {
  console.log('Result:', e.data)
}

worker.onerror = (e) => {
  console.error('Worker error:', e.message)
}

// Always terminate when done
worker.terminate()
```

```typescript
// my-script.worker.ts
self.onmessage = (e) => {
  const result = processData(e.data)
  self.postMessage(result)
}
```

## Gestures

```typescript
import { GestureTypes, GestureEventData } from '@nativescript/core'

// In code
view.on(GestureTypes.tap, (args: GestureEventData) => {
  console.log('Tapped!')
})

// Available gestures:
// tap, doubleTap, longPress, swipe, pan, pinch, rotation, touch
```

## CSS Animations

```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-in {
  animation-name: fadeIn;
  animation-duration: 0.3s;
  animation-fill-mode: forwards;
}
```

## Animatable CSS Properties
- `opacity`
- `background-color`
- `transform: translate(x, y)`
- `transform: scale(x, y)`
- `transform: rotate(deg)`

## Adding Native Code

Use the CLI to add native code files:

```bash
# Swift
ns native add swift AwesomeClass

# Objective-C
ns native add objective-c OtherClass

# Kotlin
ns native add kotlin com.company.AwesomeClass

# Java
ns native add java com.company.OtherClass
```

Files are placed in `App_Resources/{platform}/src/`.

## Framework-Specific Patterns

### Plain TypeScript
```typescript
import { Application } from '@nativescript/core'
Application.run({ moduleName: 'app-root' })
```

### Angular
```typescript
import { Component, NO_ERRORS_SCHEMA } from '@angular/core'
import { NativeScriptCommonModule } from '@nativescript/angular'

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  imports: [NativeScriptCommonModule],
  schemas: [NO_ERRORS_SCHEMA], // Required for NativeScript elements
})
export class App {}
```

### Vue
```typescript
import { createApp } from 'nativescript-vue'
import Home from './Home.vue'

createApp(Home).start()
```

### Solid
```tsx
const App = () => {
  return (
    <stackLayout>
      <label text="Hello Solid!" />
    </stackLayout>
  )
}
```

### Svelte
```svelte
<script lang="ts">
  let message = 'Hello Svelte!'
</script>

<stackLayout>
  <label text={message} />
</stackLayout>
```

### React
```tsx
const App = () => {
  return (
    <stackLayout>
      <label text="Hello React!" />
    </stackLayout>
  )
}
```

## Configuration (nativescript.config.ts)

```typescript
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.nativescript.myapp',
  appPath: 'src',
  appResourcesPath: 'App_Resources',
  runtimeOptions: {
    // Options the runtimes read, such as wrapperLifetime, v8Flags or codeCache
  },
  ios: {
    // iOS-specific config
  },
})
```

`defineConfig` needs the 9.2 CLI. Pass it a function to vary the config: `defineConfig(({ platform, release, test, env }) => ({ ... }))`. Runtime options used to live under `android` (`v8Flags`, `codeCache`, …); they belong under `runtimeOptions` now. `android.markingMode` and `discardUncaughtJsExceptions` are deprecated.

## Security Configuration

NativeScript includes security options to control sensitive runtime behaviors, particularly around remote ES module imports.

### Remote Module Security

NativeScript supports dynamic `import()` from remote URLs. This is useful during development but carries security implications in production since NativeScript code has **direct access to native platform APIs** (file system, keychain, network, camera, etc.).

| Mode | Remote Modules |
|------|----------------|
| **Debug** | ✅ Always allowed |
| **Production** | ❌ Blocked by default |

### Enabling Remote Modules in Production

If you need remote ES modules in production, explicitly opt-in:

```typescript
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.nativescript.myapp',
  appPath: 'src',
  runtimeOptions: {
    security: {
      allowRemoteModules: true,
    },
  },
})
```

### Using an Allowlist (Recommended)

Restrict to specific trusted origins:

```typescript
export default defineConfig({
  // ...
  runtimeOptions: {
    security: {
      allowRemoteModules: true,
      remoteModuleAllowlist: [
        'https://cdn.yourcompany.com/modules/',
        'https://esm.sh/@yourorg/',
      ],
    },
  },
})
```

The allowlist uses **prefix matching** — a URL is allowed if it starts with any entry.

### Security Best Practices

- **Keep production secure by default** - Don't enable unless necessary
- **Use narrow allowlists** - Specific paths, not broad domains
- **Pin versions in URLs** - Use immutable, versioned URLs
- **Never use user-controlled URLs** - Injection vulnerability risk

For comprehensive security guidance, see the [Security Guide](/guide/security).

## Common CLI Commands

```bash
# Create new project
ns create myApp --template @nativescript/template-blank

# Run on device/emulator
ns run android
ns run ios
ns run tvos

# Debug on device/emulator
ns debug android
ns debug ios

# Disable HMR for standard live reload
ns debug android --no-hmr
ns debug ios --no-hmr

# Build release
ns build android --release
ns build ios --release
ns build tvos --release

# Clean project (run after App_Resources changes)
ns clean

# Add native code
ns native add swift MyClass
ns native add objective-c OtherAwesomeClass
ns native add kotlin com.example.MyClass
ns native add java com.company.OtherAwesomeClass
```

## Property System for Custom Views

```typescript
import { Property, View } from '@nativescript/core'

class MyView extends View {
  // Define property with automatic native sync
}

export const myProperty = new Property<MyView, string>({
  name: 'myProperty',
  defaultValue: '',
  affectsLayout: true,
})

myProperty.register(MyView)
```

## Tracing and Error Handling

The `Trace` module provides powerful debugging and error handling capabilities that go beyond `console.log`:

- Control which categories of messages are logged
- Disable all tracing with a single call for production
- Create custom trace writers for specialized output
- Implement custom error handlers for crash reporting

### Basic Tracing Setup

```typescript
import { Trace } from '@nativescript/core'

// 1. Set categories to trace (in app.ts)
Trace.setCategories(Trace.categories.concat('MyApp', 'MyApp.Network'))

// 2. Enable tracing
Trace.enable()

// 3. Write trace messages throughout your app
Trace.write('User logged in', 'MyApp', Trace.messageType.info)
Trace.write('API call failed', 'MyApp.Network', Trace.messageType.error)

// 4. Disable in production
if (!__DEV__) {
  Trace.disable()
}
```

### Built-in Trace Categories

```typescript
Trace.categories.VisualTreeEvents  // View lifecycle events
Trace.categories.Layout            // Layout calculations
Trace.categories.Style             // CSS/styling
Trace.categories.ViewHierarchy     // View tree changes
Trace.categories.NativeLifecycle   // Native platform lifecycle
Trace.categories.Navigation        // Frame navigation
Trace.categories.Binding           // Data binding
Trace.categories.BindingError      // Data binding errors
Trace.categories.Error             // General errors
Trace.categories.Animation         // Animation events
Trace.categories.Transition        // Page transitions
Trace.categories.All               // All categories

// Combine built-in with custom categories
Trace.setCategories(Trace.categories.concat('MyCategory1', 'MyCategory2'))
```

### Message Types

```typescript
Trace.messageType.log   // 0 - General log
Trace.messageType.info  // 1 - Informational
Trace.messageType.warn  // 2 - Warning
Trace.messageType.error // 3 - Error
```

### Custom Trace Writer

Create custom writers to format output or send logs to external services:

```typescript
import { Trace, TraceWriter } from '@nativescript/core'

const TimestampTraceWriter: TraceWriter = {
  write(message, category, type) {
    const timestamp = new Date().toISOString()
    const typeLabel = ['LOG', 'INFO', 'WARN', 'ERROR'][type] || 'LOG'
    
    console.log(`[${timestamp}] [${typeLabel}] [${category}] ${message}`)
    
    // Optional: Send to external logging service
    if (type === Trace.messageType.error) {
      sendToLogService({ timestamp, category, message, type })
    }
  }
}

// Replace default writers with custom writer
Trace.clearWriters()
Trace.addWriter(TimestampTraceWriter)
```

### Custom Error Handler

Register a custom error handler for centralized error management:

```typescript
import { Trace, TraceErrorHandler } from '@nativescript/core'

const errorHandler: TraceErrorHandler = {
  handlerError(err: Error) {
    if (__DEV__) {
      // Development: Log detailed error
      Trace.write(
        `${err.message}\n${err.stack}`,
        'unhandled-error',
        Trace.messageType.error
      )
      // Optionally re-throw to see in debugger
      throw err
    } else {
      // Production: Report to analytics/crash reporting
      reportToCrashlytics(err)
    }
  }
}

// Register the error handler (in app.ts)
Trace.setErrorHandler(errorHandler)

// Pass errors to the handler
try {
  riskyOperation()
} catch (err) {
  Trace.error(err)
}
```

### Global Error Events

Since runtime 9.1, uncaught errors and unhandled promise rejections fire cancelable WHATWG events on `globalThis`, and the app keeps running by default (older runtimes have no such events: use `Application.uncaughtErrorEvent` there). Use these, not `Application.uncaughtErrorEvent` / `Application.discardedErrorEvent` (core's wrappers around the deprecated `__onUncaughtError` / `__onDiscardedError` hooks, which run only when no listener called `preventDefault()`):

```typescript
// Uncaught JavaScript errors (e is an ErrorEvent)
globalThis.addEventListener('error', (e) => {
  const error = e.error // the thrown value; not always an Error
  console.error('Uncaught error:', error?.message, error?.stack)
  // error.nativeException: original NSException (iOS) / java.lang.Throwable (Android)
  // error.stackTrace: combined JS + native stack string
  reportToCrashService(error)
  // e.preventDefault() marks it handled: no Application.uncaughtErrorEvent,
  // no log, no rethrow under uncaughtErrorPolicy: 'throw'. Use with care.
})

// Unhandled promise rejections (e is a PromiseRejectionEvent)
globalThis.addEventListener('unhandledrejection', (e) => {
  reportToCrashService(e.reason)
})

// A handler was attached later to an already reported rejection (not cancelable)
globalThis.addEventListener('rejectionhandled', (e) => {})

// Android only: a Java thread crashed; the app is about to exit
if (__ANDROID__) {
  globalThis.addEventListener('nativeuncaughterror', (e) => {
    reportToCrashService((e as ErrorEvent).error)
  })
}

// Send a caught error through the same pipeline
reportError(new Error('something unrecoverable'))
```

- `runtimeOptions.uncaughtErrorPolicy`: `'report'` (default) logs and keeps running; `'throw'` rethrows unhandled errors natively after reporting.
- `throw escapeException(err)` (`import { escapeException } from 'ns:runtime'`) inside a native callback skips the events and hands the native caller the original native exception.
- The events also fire on worker globals.

### Complete Error Handling Setup

```typescript
// app.ts - Recommended error handling setup
import { Application, Trace, TraceErrorHandler } from '@nativescript/core'

// 1. Setup trace categories
Trace.setCategories(Trace.categories.concat('App', 'App.Error'))

// 2. Enable tracing in development
if (__DEV__) {
  Trace.enable()
}

// 3. Custom error handler
const errorHandler: TraceErrorHandler = {
  handlerError(err: Error) {
    Trace.write(err.message, 'App.Error', Trace.messageType.error)
    
    if (!__DEV__) {
      // Send to Sentry, Crashlytics, etc.
      reportToCrashService({
        message: err.message,
        stack: err.stack,
        timestamp: Date.now()
      })
    }
  }
}
Trace.setErrorHandler(errorHandler)

// 4. Global error handlers (runtime 9.1+)
globalThis.addEventListener('error', (e) => {
  Trace.error(e.error)
})

globalThis.addEventListener('unhandledrejection', (e) => {
  Trace.error(e.reason)
})

// 5. Start the app
Application.run({ moduleName: 'app-root' })
```

### Trace API Quick Reference

```typescript
// Categories
Trace.setCategories(categories: string)      // Set allowed categories
Trace.addCategories(categories: string)      // Add to existing categories
Trace.isCategorySet(category: string)        // Check if category is set

// Writing
Trace.write(message, category, type?)        // Write a trace message
Trace.error(error: Error | string)           // Pass error to handler

// Writers
Trace.addWriter(writer: TraceWriter)         // Add custom writer
Trace.removeWriter(writer: TraceWriter)      // Remove a writer
Trace.clearWriters()                         // Remove all writers

// Error handling
Trace.setErrorHandler(handler)               // Set custom error handler
Trace.getErrorHandler()                      // Get current error handler

// Enable/Disable
Trace.enable()                               // Enable tracing
Trace.disable()                              // Disable tracing
Trace.isEnabled()                            // Check if enabled
```

## Performance Tips

1. **Minimize layout nesting** - Deep hierarchies hurt performance
2. **Use GridLayout** - Most flexible and performant for complex layouts
3. **Avoid method bindings** - Use property bindings instead
4. **Use template selectors** - For conditional ListView rows
5. **Prefer `hidden`/`visibility`** - Over `v-if`/`ngIf` during scroll
6. **Clean up resources** - Timers, listeners, observers
7. **Use Workers** - For heavy computation off main thread
8. **Optimize images** - Provide properly sized images for each density

## Android Drawable Densities

Place images in appropriate folders:
- `App_Resources/Android/src/main/res/drawable-mdpi/` - 1x
- `App_Resources/Android/src/main/res/drawable-hdpi/` - 1.5x
- `App_Resources/Android/src/main/res/drawable-xhdpi/` - 2x
- `App_Resources/Android/src/main/res/drawable-xxhdpi/` - 3x
- `App_Resources/Android/src/main/res/drawable-xxxhdpi/` - 4x

## iOS Asset Catalog

Place images in `App_Resources/iOS/Assets.xcassets/` with proper `@2x` and `@3x` suffixes.

## Creating Custom View Elements

When built-in elements don't meet your needs, create custom native elements.

### Anatomy of a Custom View

Every custom NativeScript view must have:
- (**required**) A class extending any NativeScript View
- (**required**) `createNativeView`: Construct and return a platform-native view
- (_optional_) `initNativeView`: Perform initialization after creation
- (_optional_) `disposeNativeView`: Cleanup resources when removed

### Project Structure for Custom Views

```
./my-custom-view/
  ├── common.ts          # Shared logic
  ├── index.android.ts   # Android implementation
  ├── index.ios.ts       # iOS implementation
  └── index.d.ts         # Type definitions
```

### Basic Custom View Example

```typescript
import { View } from '@nativescript/core'

export class CustomView extends View {
  createNativeView() {
    // iOS: return UIView instance
    // Android: return android.view.View instance
  }

  initNativeView() {
    // initialization code
  }

  disposeNativeView() {
    // cleanup code
  }
}
```

### Extending Existing Views

You can extend any existing NativeScript view:

```typescript
import { GridLayout, Label, Color, Property, booleanConverter, CoreTypes } from '@nativescript/core'

export class Checkbox extends GridLayout {
  checked = false
  defaultColor = new Color('#dddddd')
  selectionColor = new Color('#4CAF50')
  private _iconLabel: Label

  constructor() {
    super()
    this.horizontalAlignment = 'center'
    this.verticalAlignment = 'middle'

    this._iconLabel = new Label()
    this._iconLabel.text = String.fromCharCode(0xf764) // circle icon
    this._iconLabel.className = 'mat' // Material Design Icons font
    this._iconLabel.color = this.defaultColor
    this.addChild(this._iconLabel)
  }

  toggle() {
    this.checked = !this.checked
    this._iconLabel.text = this.checked 
      ? String.fromCharCode(0xf5e0)  // checkmark
      : String.fromCharCode(0xf764)  // circle
    this._iconLabel.color = this.checked ? this.selectionColor : this.defaultColor
  }
}
```

### Defining Customizable Properties

```typescript
import { Property, booleanConverter, Color } from '@nativescript/core'

const checkedProperty = new Property<Checkbox, boolean>({
  name: 'checked',
  defaultValue: false,
  valueConverter: booleanConverter,
})

const sizeProperty = new Property<Checkbox, number>({
  name: 'size',
  defaultValue: 24,
  affectsLayout: true,
})

const selectionColorProperty = new Property<Checkbox, Color>({
  name: 'selectionColor',
  equalityComparer: Color.equals,
  valueConverter: (v) => new Color(v),
})

// Implement setNative handlers
export class Checkbox extends GridLayout {
  [checkedProperty.setNative](value: boolean) {
    this.checked = value
    this._updateVisual()
  }

  [sizeProperty.setNative](value: number) {
    this._iconLabel.fontSize = value
  }

  [selectionColorProperty.setNative](value: Color) {
    this.selectionColor = value
  }
}

// Register properties
checkedProperty.register(Checkbox)
sizeProperty.register(Checkbox)
selectionColorProperty.register(Checkbox)
```

### Registering Custom Elements by Framework

**TypeScript (XML)**
```xml
<Page xmlns:custom="./checkbox">
  <StackLayout>
    <custom:Checkbox checked="true" size="32" />
  </StackLayout>
</Page>
```

**Angular**
```typescript
import { registerElement } from '@nativescript/angular'
import { Checkbox } from './checkbox'
registerElement('Checkbox', () => Checkbox)
```

**Vue**
```typescript
import { registerElement } from 'nativescript-vue'
import { Checkbox } from './checkbox'
registerElement('Checkbox', () => Checkbox)
```

**Svelte**
```typescript
import { registerNativeViewElement } from '@nativescript-community/svelte-native/dom'
import { Checkbox } from './checkbox'
registerNativeViewElement('checkbox', () => Checkbox)
```

**React**
```typescript
import { registerElement } from 'react-nativescript'
import { Checkbox } from './checkbox'
registerElement('checkbox', () => Checkbox)
```

**Solid**
```typescript
import { registerElement } from 'dominative'
import { Checkbox } from './checkbox'
registerElement('checkbox', Checkbox)
```

### Customizing Existing View Elements

Extend existing elements to customize behavior:

```typescript
// index.ios.ts - Custom ListPicker with larger font
import { ListPicker } from '@nativescript/core'
import { NativeClass, initializer, type Args } from 'ns:interop'

export class CustomListPicker extends ListPicker {
  private _delegate: ListPickerDelegateImpl

  initNativeView() {
    this._delegate = new ListPickerDelegateImpl({ owner: new WeakRef(this) })
    this.nativeViewProtected.delegate = this._delegate
  }
}

@NativeClass({ ios: { protocols: [UIPickerViewDelegate] } })
class ListPickerDelegateImpl extends NSObject implements UIPickerViewDelegate {
  private _owner?: WeakRef<ListPicker>

  constructor(options: Args<{ owner: WeakRef<ListPicker> }>) {
    super(options)
    if (!options[initializer.native]) this._owner = options.owner
  }

  pickerViewViewForRowForComponentReusingView(pickerView: UIPickerView, row: number): UIView {
    const owner = this._owner?.deref()
    const label = UILabel.new()
    label.font = UIFont.systemFontOfSize(26) // Custom font size
    label.text = owner?.items[row]
    label.textAlignment = NSTextAlignment.Center
    return label
  }
}
```

### createNativeView Platform Examples

```typescript
// iOS
createNativeView() {
  const config = WKWebViewConfiguration.new()
  return new WKWebView({ frame: CGRectZero, configuration: config })
}

// Android  
createNativeView() {
  return new android.webkit.WebView(this._context)
}
```

## Resources

- Documentation: https://docs.nativescript.org
- API Reference: https://docs.nativescript.org/api/
- Plugins: https://docs.nativescript.org/plugins/
- GitHub: https://github.com/NativeScript/NativeScript
- NativeScript Preview with Stackblitz: https://preview.nativescript.org/
- JavaScript starter: https://nativescript.new/javascript
- TypeScript starter: https://nativescript.new/typescript
- Angular starter: https://nativescript.new/angular
- React starter: https://nativescript.new/react
- Solid starter: https://nativescript.new/solid
- Svelte starter: https://nativescript.new/svelte
- Vue starter: https://nativescript.new/vue
- Vue 3 starter: https://nativescript.new/vue3
