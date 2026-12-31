---
title: HarmonyOS Marshalling
description: How JavaScript values are converted to and from ArkTS and C on HarmonyOS.
contributors:
  - triniwiz
---

::: warning Experimental
The HarmonyOS platform is experimental. See [Developing for HarmonyOS](/guide/harmonyos/).
:::

On HarmonyOS, NativeScript gives JavaScript access to two kinds of native APIs:

- **ArkTS** APIs: the system's kits and your own ArkTS code. ArkTS runs in its own engine on the same thread, and the runtime connects the two.
- **C** APIs: the runtime calls the libraries of the HarmonyOS SDK directly, with signatures it reads from the [metadata](/guide/metadata#harmonyos-metadata).

## ArkTS

### Modules

`@ohos.*`, `@kit.*`, `@hms.*`, `@system.*` and `@arkts.*` modules are imported like any other module:

```ts
import { window } from '@kit.ArkUI'
import hilog from '@ohos.hilog'
```

Use `load()` for modules whose name is only known at runtime, for [your own ArkTS files](/guide/native-code/harmonyos#adding-arkts-code), and for packages from ohpm. It returns the module's exports, or throws when there is no such module:

```ts
import { load } from 'ns:arkts'

const { level } = load('ets/Battery')
```

A device may not have every API of the SDK. An export of a kit that isn't available reads as `undefined`.

### Values

| Value                                                        | JavaScript to ArkTS                         | ArkTS to JavaScript                      |
| ------------------------------------------------------------ | ------------------------------------------- | ---------------------------------------- |
| `number`, `string`, `boolean`, `bigint`, `null`, `undefined` | the same value                              | the same value                           |
| arrays and plain objects                                     | copied, including nested ones               | copied, including nested ones            |
| `ArrayBuffer`, typed arrays                                  | copied                                      | copied                                   |
| `Date`                                                       | copied                                      | copied                                   |
| `Error`                                                      | copied, with its `message` and `code`       | copied, with its `message` and `code`    |
| `Promise`                                                    | a promise that settles with the original    | a promise that settles with the original |
| functions                                                    | a function that calls the original          | a function that calls the original       |
| instances of ArkTS classes, and the classes                  | the original object                         | a live object, see below                 |
| instances of JavaScript classes                              | copied, with methods that call the original | &mdash;                                  |
| `symbol`                                                     | not supported, throws                       | not supported                            |

### Objects

Objects of ArkTS classes are _live_: reading a property or calling a method in JavaScript does the same on the ArkTS object. An object is the same JavaScript object every time it's returned, so `===` and `instanceof` work:

```ts
const main = await window.getLastWindow(host.context)
main.getWindowProperties().windowRect.width
```

Arrays and plain objects are copies. Changing one doesn't change the original:

```ts
const rect = main.getWindowProperties().windowRect
rect.width = 100 // only changes the copy
```

Each access crosses between two engines, so keep values you need often in a variable.

To subclass an ArkTS class, see [Extending ArkTS classes](/guide/extending-classes-harmonyos).

### Callbacks and events

Pass a JavaScript function wherever ArkTS expects one. To remove a listener, pass the same function again:

```ts
import { display } from '@kit.ArkUI'

const changed = (id: number) => console.log('display changed', id)
display.on('change', changed)
// ...
display.off('change', changed)
```

### Errors

An ArkTS error is thrown as a JavaScript `Error`. System errors have the error's number in `code`:

```ts
try {
  connection.getDefaultNetSync()
} catch (error) {
  console.log(error.code, error.message) // 201 'Permission denied'
}
```

### ArkTS objects in C

Some C functions take an ArkTS value as a `napi_env` and a `napi_value`. `withHandle()` calls a function with both, which are valid until it returns:

```ts
import { withHandle } from 'ns:arkts'

const handle = new interop.Reference(interop.types.pointer, null)
withHandle(frameNode, (env, value) =>
  OH_ArkUI_GetNodeHandleFromNapiValue(env, value, handle),
)
handle.value // the ArkUI_NodeHandle of an ArkTS FrameNode
```

## C functions, enums and constants

C functions, enums, constants and global variables are JavaScript globals with the same name as in C. They are resolved from the metadata the first time they are used:

```ts
const pid = getpid()
OH_LOG_Print(LogType.LOG_APP, LogLevel.INFO, 0, 'MyApp', '%{public}s', 'Hello')
```

Enum members can be used without the prefix they share (`LogLevel.INFO`), or as a global with their full C name (`LOG_INFO`).

Function-like C macros (for example `OH_LOG_INFO()`) aren't available. Use the function they call.

Calls are checked against the C signature: passing the wrong number of arguments, or a value that can't be converted, throws an error.

## Primitive types

| C type                                              | JavaScript to C                                                                      | C to JavaScript                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `char`, `short`, `int` (signed and unsigned), enums | `number` (truncated to the C type's size)                                            | `number`                                                        |
| `long`, `long long`, `int64_t`, `size_t`, ...       | `number` or `bigint`                                                                 | `number`, or `bigint` for values outside &plusmn;2<sup>53</sup> |
| `float`, `double`, `long double`                    | `number`                                                                             | `number`                                                        |
| `bool`                                              | any value, converted to `true` or `false`                                            | `boolean`                                                       |
| `const char *`                                      | `string`, `interop.Pointer` or `null`                                                | `string`, or `null` for `NULL`                                  |
| `char *`                                            | `string`, `interop.Pointer` or `null`                                                | `interop.Pointer`, see [Strings](#strings)                      |
| pointers (`void *`, `ArkUI_NodeHandle`, ...)        | `interop.Pointer`, `interop.Reference`, struct, `ArrayBuffer`, typed array or `null` | `interop.Pointer`, or `null` for `NULL`                         |
| function pointers                                   | a JavaScript function, see [C callbacks](#c-callbacks)                               | a callable JavaScript function                                  |
| structs and unions (by value)                       | a struct instance or a plain object                                                  | a struct instance, see [Structs](#structs)                      |

64-bit integers are returned as a `number` when the value fits, and as a `bigint` otherwise, so code that reads them should handle both:

```ts
atoll('42') // 42
atoll('9007199254740993') // 9007199254740993n
```

## Pointers

Pointers are `interop.Pointer` objects. They are new objects on every call, so compare them with `equals()`, not `===`:

```ts
const text = strdup('hello')
text.equals(text.add(0)) // true
text === text.add(0) // false

text.toHexString() // '0x5581f3a0c2d0'
text.add(8) // a pointer 8 bytes further
new interop.Pointer(0x1000) // a pointer from an address
```

To allocate memory, use `interop.alloc`. The memory is freed when the returned pointer is garbage collected:

```ts
const buffer = interop.alloc(64)
```

`interop.sizeof()` returns the size of a type or struct in bytes, and `interop.handleof()` returns the address of a reference, struct, typed array or `ArrayBuffer`.

### Memory owned by C

Memory returned by C functions isn't managed by JavaScript. Free it the same way you would in C, or use `interop.adopt` to free it automatically when the pointer is garbage collected:

```ts
const text = strdup('hello')
// ...
free(text)

// freed once `owned` is garbage collected
const owned = interop.adopt(malloc(64), free)
```

## Strings

JavaScript strings passed to `char *` and `const char *` parameters are converted to a temporary UTF-8 copy, which is only valid during the call. To pass a string that the C code keeps, create it with `interop.cstring()`, which returns a pointer to a copy that lives as long as the pointer:

```ts
const name = interop.cstring('my-app')
```

`const char *` results are returned as JavaScript strings. `char *` results are returned as pointers, because the caller usually owns (and has to free) the memory. Use `interop.stringFromCString()` to read them:

```ts
const copy = strdup('hello')
console.log(interop.stringFromCString(copy)) // 'hello'
free(copy)
```

## Typed arrays and buffers

An `ArrayBuffer`, typed array or `DataView` can be passed to any pointer parameter. The C function receives the address of its data, without a copy:

```ts
const int = (p) => new interop.Reference(interop.types.int32, p).value

const nums = new Int32Array([3, 1, 2])
qsort(nums, nums.length, 4, (a, b) => int(a) - int(b))
console.log(nums) // [1, 2, 3]
```

To read or write C memory from JavaScript without a copy, create an `ArrayBuffer` over it with `interop.bufferFromData()`. The optional third argument is a native function that frees the memory when the buffer is garbage collected:

```ts
const mem = malloc(8)
const bytes = new Uint8Array(interop.bufferFromData(mem, 8, free))
memset(mem, 7, 8)
console.log(bytes[0]) // 7
```

## References and out parameters

`interop.Reference` holds a C value in memory, and is passed as a pointer to it. Use it for out parameters:

```ts
const src = interop.cstring('42rest')
const end = new interop.Reference(interop.types.pointer, null)

strtol(src, end, 10) // 42
interop.stringFromCString(end.value) // 'rest'
```

`new interop.Reference(type, value)` allocates memory for one value of `type`. When `value` is a pointer, the reference reads and writes the memory at that pointer instead, which is how you read a value a pointer points to.

The available types are `interop.types.bool`, `int8`, `uint8`, `int16`, `uint16`, `int32`, `uint32`, `int64`, `uint64`, `long`, `ulong`, `float`, `double`, `longdouble`, `UTF8CString` (`char *`), `pointer` (`void *`) and `void`. Struct constructors can be used as types too.

## Structs

C structs and unions are globals with the same name as in C:

```ts
const size = new ArkUI_IntSize({ width: 10, height: 20 })
size.width = 30

const time = new tm() // zero filled
gmtime_r(new interop.Reference(interop.types.long, 0), time)
console.log(time.tm_year) // 70
```

Struct fields read and write the struct's memory directly. Nested structs are views into the same memory:

```ts
const timer = new itimerval()
timer.it_value.tv_sec = 5
timer.it_interval = { tv_sec: 2, tv_usec: 0 }
```

- Structs returned by value are copied into memory owned by JavaScript.
- A struct instance passed to a pointer parameter is passed by reference, so the C function writes into it.
- A plain object can be passed instead of a struct instance. Missing fields are zero.
- Fields are not own properties, so `Object.keys()` and spreading return nothing. Use `toJSON()` (or `JSON.stringify()`) to get a plain object.
- To view a struct that a pointer points to, use `new interop.Reference(StructType, pointer).value`.

## C callbacks

A JavaScript function can be passed to any function pointer parameter, as in the `qsort` example above. The runtime generates a C function with the parameter's signature that calls it.

When a parameter has no signature, such as a `void *` that takes a function, create the C function with an explicit one using `interop.callback()`:

```ts
const compare = interop.callback((a, b) => int(a) - int(b), {
  returns: interop.types.int32,
  args: [interop.types.pointer, interop.types.pointer],
})
```

Keep the following in mind:

- The C function generated for a JavaScript function stays valid until you call `interop.release(fn)`, so it is safe to use for callbacks that are called later. Release callbacks you no longer need.
- A string returned from a callback is only valid until the callback returns. Return `interop.cstring()` (and keep a reference to it) instead.
- An exception thrown in a callback doesn't reach the C caller. It is reported as an uncaught error, and the C caller receives `0` (or `NULL`).

## Variadic functions

The C types of the variadic arguments of functions such as `snprintf` are chosen from the JavaScript values:

| JavaScript value                  | C type                                                  |
| --------------------------------- | ------------------------------------------------------- |
| integer `number`, `boolean`       | `int` (`unsigned int` or `long long` if it doesn't fit) |
| non-integer `number`              | `double`                                                |
| `bigint`                          | `long long`                                             |
| `string`                          | `char *`                                                |
| `interop.Pointer`, struct, `null` | pointer                                                 |

```ts
const buffer = interop.alloc(64)
snprintf(buffer, 64, '%s|%d|%.2f|%lld', 'x', -7, 0.5, 1234567890123n)
interop.stringFromCString(buffer) // 'x|-7|0.50|1234567890123'
```

A whole number is always passed as an integer, so `%f` doesn't work for `2`. Format whole numbers with `%d`, and pass a `bigint` to `%lld` and `%ld`.

## Threading

JavaScript, ArkTS and ArkUI share the app's main thread and its event loop. A JavaScript callback always runs on the thread that created it.

[Workers](/guide/multithreading#harmonyos) have a thread of their own, with their own ArkTS environment. They can use C APIs and ArkTS APIs that don't touch the UI.
