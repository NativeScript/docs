---
title: iOS Runtime Types
---

NativeScript provides the [`ns:interop`](/guide/native-modules#ns-interop) module for working with native C types, pointers, pointer arithmetic and memory. The Objective-C helpers and types are in [`ns:interop/ios`](/guide/native-modules#ns-interop-ios).

```ts
import { Pointer, Reference, sizeof, types } from 'ns:interop'
import { adopt, bufferFromData, types as objcTypes } from 'ns:interop/ios'
```

The global `interop` holds the very same objects (`interop.Pointer` is `ns:interop`'s `Pointer`, and `interop.types` has the types of both modules), so existing code that uses it keeps working. See [The global `interop`](/guide/native-modules#the-global-interop).

<!-- TODO: Add examples -->

## Using interop

### Creating a pointer

The `Pointer` type allows you to represent a void\*.

#### Using the constructor

To create a new pointer to the given address, use the constructor:

```ts
import { Pointer } from 'ns:interop'

const pointer1 = new Pointer(34)
```

#### Creating a pointer by adding an offset from an existing pointer

```ts
const pointer2 = pointer1.add(4)
```

#### Creating a pointer by removing an offset to an existing pointer

```ts
const pointer3 = pointer1.subtract(3)
```

## interop API

The functions and classes below are exports of `ns:interop`, except `adopt` and `bufferFromData`, which are exports of `ns:interop/ios`.

### Pointer.toNumber()

```ts
pointerInstance.toNumber()
```

Converts the value of a `Pointer` instance to a number.

---

### adopt

```ts
import { adopt } from 'ns:interop/ios'

adopt(ptr: Pointer): AdoptedPointer
```

Makes the pointer own the memory it points to, so the memory is freed when the pointer is garbage collected. Returns the pointer itself.

---

### free

```ts
import { free } from 'ns:interop'

free(ptr: Pointer): void
```

Releases the memory of the specified unadopted pointer.

---

### sizeof

```ts
import { sizeof } from 'ns:interop'

sizeof(type: any): number
```

Returns the size of the provided type. The `type` can be: a class constructor (of Objective-C interface), an instance (wrapper of Objective-C interface), struct constructor, struct instance, reference, protocol, function (for c function), fundamental types

---

### alloc

```ts
import { alloc } from 'ns:interop'

alloc(size: number): AdoptedPointer
```

Allocates `size` bytes of zeroed memory. The returned pointer frees it when it is garbage collected.

---

### handleof

```ts
import { handleof } from 'ns:interop'

handleof(instance: any): Pointer
```

A JavaScript object can obtain a reference to the underlying native object. The instance can represent a class constructor (for an Objective-C interface), an instance (wrapper of an Objective-C interface), a struct instance, a reference, a protocol, a function (for C functions), or a block.

---

### stringFromCString

```ts
import { stringFromCString } from 'ns:interop'

stringFromCString(cString: Pointer | Reference<any>, lengthInBytes?: number): string
```

Decodes UTF-8 from a C string: `lengthInBytes` bytes, or up to the first NUL when omitted.

---

### bufferFromData

```ts
import { bufferFromData } from 'ns:interop/ios'

bufferFromData(data: NSData): ArrayBuffer
```

Wraps an NSData instance in an ArrayBuffer, without copying its bytes. The buffer keeps the data alive.

---

### new Reference(value)

Creates a new reference around a JavaScript `value`. The native representation of the type will be determined during the first time the Reference is used in an operation involving marshalling.

---

### new Reference(type: Type\<T\>, data: Pointer)

Creates a reference from the pointer with a given type.

---

### new Reference(type: Type\<T\>, value: any)

Creates a new reference around a `value` of a certain `type`.

---

### new FunctionReference(func: T)

Creates a function reference that can be marshalled as a native function pointer. The JavaScript reference must be allocated in memory as long as the native code needs the function.

### interop types

The C primitive types are the `types` export of `ns:interop`:

- "void": Type\<void\>
- bool: Type\<boolean\>
- int8: Type\<number\>
- uint8: Type\<number\>
- int16: Type\<number\>
- uint16: Type\<number\>
- int32: Type\<number\>
- uint32: Type\<number\>
- int64: Type\<number\>
- uint64: Type\<number\>
- ulong: Type\<number\> (C `unsigned long`)
- slong: Type\<number\> (C `long`)
- float: Type\<number\>
- double: Type\<number\>

The Objective-C types are the `types` export of `ns:interop/ios`:

- id: Type\<any\>
- protocol: Type\<any\>
- "class": Type\<any\>
- selector: Type\<string\>
- unichar: Type\<string\>
- noop: Type\<void\> (pointer-sized, with `void`'s encoding)

Both modules name the export `types`, so rename one when you import both:

```ts
import { types } from 'ns:interop'
import { types as objcTypes } from 'ns:interop/ios'
```

The global `interop.types` merges both sets.

---

### new StructType()

Create a new instance of the struct.

---

### new StructType (obj: T)

Create a new instance of the struct and initialize it from the fields of the provided object.

---

### equals

```ts
someStructTypeIntastance.equals(left: T, right: T): boolean

```

Checks two structs for equality.

---
