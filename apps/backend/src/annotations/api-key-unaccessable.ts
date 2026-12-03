import { UnauthorizedError } from 'contract';
import { decorate } from './decorate';

export function APIKeyUnaccessable() {
  return decorate(
    (handle) =>
      async function (this: unknown, request, actor, context) {
        if (actor.grant) throw new UnauthorizedError();
        return handle.call(this, request, actor, context);
      }
  );
}
