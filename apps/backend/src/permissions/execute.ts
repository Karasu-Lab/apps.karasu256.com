import type { Actor, AppContext } from '../routes/types';
import type { IPermission } from './types';

export async function execute<TInput, TResult>(
  permission: IPermission<TInput, TResult>,
  request: Request,
  actor: Actor,
  context: AppContext<TInput>
): Promise<TResult> {
  permission.verify(request, actor, context);
  return permission.action.execute(actor, context);
}
