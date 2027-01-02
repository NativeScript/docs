---
title: Extending .NET classes
description: Subclass .NET classes and implement interfaces from JavaScript on Samsung TVs.
contributors:
  - triniwiz
---

::: warning Experimental
The Tizen platform is experimental. See [Developing for Samsung TVs](/guide/tizen/).
:::

On Samsung TVs, a JavaScript class can extend a .NET class: one of Tizen's, of .NET, or of [your own libraries](/guide/native-code/tizen#using-net-libraries). When .NET calls a member you override, your JavaScript runs.

## Extending classes

Extend a class with the `class` syntax. There is no decorator to add:

```ts
class Names extends System.Collections.ObjectModel.Collection.of(
  System.String,
) {
  InsertItem(index, item) {
    super.InsertItem(index, item.toUpperCase())
  }
}

const names = new Names()
names.Add('tv')
names.Contains('TV') // true
```

Or call `extend` on the class:

```ts
const Point = System.Object.extend({
  ToString() {
    return 'a point'
  },
})

System.String.Format('{0}', new Point()) // 'a point'
```

- Override methods and properties with their .NET names. Override properties with `get`/`set` accessors.
- The arguments of `super(...)` select the constructor of the base class.
- `super.Member(...)` calls the base implementation.
- Protected members can be overridden, and the abstract members of abstract classes implemented.
- When .NET hands an instance back to JavaScript, you get the same JavaScript object, with its fields.
- Sealed classes can't be extended.

## Implementing interfaces

Pass the members of an interface to its constructor:

```ts
const descending = new System.Collections.IComparer({
  Compare(a, b) {
    return b - a
  },
})

const list = new System.Collections.ArrayList()
;[3, 1, 2].forEach((n) => list.Add(n))
list.Sort(descending)
console.log([...list]) // [3, 2, 1]
```

To implement interfaces on a class, list them in `interfaces`:

```ts
const Version = System.Object.extend({
  interfaces: [System.IComparable],
  CompareTo(other) {
    return 0
  },
})

new Version() instanceof System.IComparable // true
```

## Lifetime

An instance of a JavaScript subclass is a JavaScript object together with the .NET object it belongs to. It is freed when neither your JavaScript nor .NET uses it.

Keep a reference to an instance that only .NET uses if its fields matter. When .NET calls an instance whose JavaScript object was garbage collected, a new JavaScript object of the same class is created for it, without the fields that its constructor set.
