import { HttpMethod } from 'access';
import type { Handle } from '../routes/types';

export function decorate(wrap: (handle: Handle) => Handle) {
  return (target: object, _key?: string, descriptor?: TypedPropertyDescriptor<Handle>) => {
    if (descriptor) {
      descriptor.value = wrap(descriptor.value!);
      return;
    }
    const { prototype } = target as { prototype: object };
    for (const method of Object.values(HttpMethod)) {
      const handle: Handle | undefined = Reflect.get(prototype, method);
      if (handle) Reflect.set(prototype, method, wrap(handle));
    }
  };
}
