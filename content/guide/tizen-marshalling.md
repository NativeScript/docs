---
title: Tizen Marshalling
description: How JavaScript values are converted to and from .NET and C on Samsung TVs.
contributors:
  - triniwiz
---

::: warning Experimental
The Tizen platform is experimental. See [Developing for Samsung TVs](/guide/tizen/).
:::

On Samsung TVs, NativeScript gives JavaScript access to two kinds of native APIs:

- **.NET** APIs: Tizen's own (`Tizen.*`), those of .NET (`System.*`) and of the .NET libraries in your app.
- **C** APIs: the C library, GLib, and the C libraries in your app.

## .NET classes

The root namespaces are globals. Classes, methods, properties and events have the same names as in .NET:

```ts
const view = new Tizen.NUI.BaseComponents.View()
view.BackgroundColor = Tizen.NUI.Color.Red
view.Size = new Tizen.NUI.Size(200, 100)

const appId =
  Tizen.Applications.Application.Current.ApplicationInfo.ApplicationId
```

- The constructor or method that fits the arguments best is called, as in C#.
- An object is the same JavaScript object every time it's returned, so `===` works.
- `instanceof` works with classes and interfaces.
- `toString()` calls the object's `ToString()`.
- An object is released when JavaScript no longer uses it.

Each access crosses from JavaScript to .NET, so keep values you need often in a variable.

### Values

| .NET                                                            | JavaScript                                                      |
| --------------------------------------------------------------- | --------------------------------------------------------------- |
| `bool`                                                          | `boolean`                                                       |
| `byte`, `short`, `int`, `uint`, `float`, `double`, `decimal`, … | `number`                                                        |
| `long`, `ulong`                                                 | `number`, or `bigint` for values outside &plusmn;2<sup>53</sup> |
| enums                                                           | `number`                                                        |
| `string`, `char`, `Guid`                                        | `string`                                                        |
| `IntPtr`                                                        | `number`                                                        |
| `null`                                                          | `null`                                                          |
| `byte[]`                                                        | `Uint8Array`, a copy. An `ArrayBuffer` can be passed too        |
| other arrays                                                    | array, a copy                                                   |
| delegates                                                       | a JavaScript function                                           |
| `Task`                                                          | an object you can `await`                                       |
| structs, `DateTime`, `TimeSpan`                                 | an object with their members                                    |
| all other classes                                               | an object with their members                                    |

### Generic classes and methods

Pass the type arguments to `of()`:

```ts
const numbers = new (System.Collections.Generic.List.of(System.Int32))()
numbers.Add(3)

const [found, model] = Tizen.System.Information.TryGetValue.of(System.String)(
  'http://tizen.org/system/model_name',
)
```

### Out parameters

Leave `out` parameters out. The method then returns an array with its result, followed by their values:

```ts
const [ok, value] = System.Int32.TryParse('42')
// true, 42
```

### Collections

Lists and other collections can be read like arrays:

```ts
numbers.length
numbers[0]
numbers.map((n) => n * 2)
for (const n of numbers) console.log(n)
```

They also have their .NET members (`Count`, `Add()`, `Contains()`). Indexers are `get_Item()` and `set_Item()`:

```ts
const ages = new (System.Collections.Generic.Dictionary.of(
  System.String,
  System.Int32,
))()
ages.set_Item('Ada', 36)
ages.get_Item('Ada') // 36
```

### Functions and events

Pass a JavaScript function wherever .NET expects a delegate:

```ts
numbers.Sort((a, b) => a - b)
```

Add and remove event handlers with `add_` and `remove_`:

```ts
const timer = new Tizen.NUI.Timer(1000)
const onTick = (sender, args) => {
  console.log('tick')
  return true // keep the timer running
}

timer.add_Tick(onTick)
timer.Start()
// ...
timer.remove_Tick(onTick)
```

Assigning a function to an event (`timer.Tick = onTick`) replaces the one that was assigned before. Assign `null` to remove it.

### Tasks

Methods that return a `Task` can be awaited:

```ts
const text = await System.IO.File.ReadAllTextAsync(path)
```

### Errors

An exception is thrown as a JavaScript `Error`:

```ts
try {
  System.IO.File.ReadAllText('/missing')
} catch (error) {
  console.log(error.message) // "Could not find file '/missing'."
  console.log(error.dotnetType) // 'System.IO.FileNotFoundException'
  error.dotnetStack // the .NET stack trace
  error.nativeException // the exception itself
}
```

## C functions

C functions are globals with the same name as in C. Those of the C library and GLib are always there, and the ones of [your own libraries](/guide/native-code/tizen#using-c-libraries) are added when the app is built:

```ts
getpid()
hypot(3, 4) // 5
```

Calls are checked against the C signature: passing the wrong number of arguments, or a value that can't be converted, throws an error. Function-like C macros aren't available.

| C type                                              | JavaScript to C                                                       | C to JavaScript                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------- |
| `char`, `short`, `int` (signed and unsigned), enums | `number` (truncated to the C type's size)                             | `number`                                                        |
| `long long`, `int64_t`                              | `number` or `bigint`                                                  | `number`, or `bigint` for values outside &plusmn;2<sup>53</sup> |
| `float`, `double`                                   | `number`                                                              | `number`                                                        |
| `bool`                                              | any value, converted to `true` or `false`                             | `boolean`                                                       |
| `const char *`                                      | `string`, `interop.Pointer` or `null`                                 | `string`, or `null` for `NULL`                                  |
| pointers                                            | `interop.Pointer`, `interop.Reference`, struct, typed array or `null` | `interop.Pointer`, or `null` for `NULL`                         |
| function pointers                                   | a JavaScript function                                                 | a callable JavaScript function                                  |
| structs and unions                                  | a struct instance or a plain object                                   | a struct instance                                               |

### Memory

An `ArrayBuffer` or typed array can be passed to any pointer parameter. The C function receives the address of its data, without a copy:

```ts
const int = (p) => new interop.Reference(interop.types.int32, p).value

const nums = new Int32Array([3, 1, 2])
qsort(nums, nums.length, 4, (a, b) => int(a) - int(b))
console.log(nums) // [1, 2, 3]
```

`interop.Reference` holds a C value and is passed as a pointer to it, which is how you read out parameters:

```ts
const end = new interop.Reference(interop.types.pointer, null)
strtol('42rest', end, 10) // 42
```

`interop.alloc()` allocates memory that is freed when the returned pointer is garbage collected. Memory returned by C functions isn't managed by JavaScript, free it the same way you would in C.

::: tip
TVs have 32-bit processors: pointers, `long` and `size_t` have 4 bytes.
:::

### Pointers in .NET and C

.NET has pointers as numbers, C functions as `interop.Pointer`. Convert between them:

```ts
const { Marshal } = System.Runtime.InteropServices

const memory = Marshal.AllocHGlobal(4) // a number
const pointer = new interop.Pointer(memory)
Marshal.WriteInt32(pointer.toNumber(), 0, 7)
```

## Threading

JavaScript runs on the app's main thread, where NUI runs too. When .NET calls a JavaScript function from another thread, for example from a `System.Threading.Timer`, the function runs on the main thread, and the caller waits for it. Don't block the main thread while it waits for that caller.

[Workers](/guide/multithreading#tizen) have a thread of their own. They can use C functions, but not .NET.
