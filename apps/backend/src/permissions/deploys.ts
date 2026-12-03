import type { deployRequestSchema } from 'contract';
import type { z } from 'zod';
import { CompleteDeployAction, CreateDeployAction } from './actions/deploys';
import { TokenPermission } from './types';

export class CreateDeployPermission extends TokenPermission<z.output<typeof deployRequestSchema>, unknown> {
  readonly id = 'deploy.create';
  readonly action = new CreateDeployAction();
}

export class CompleteDeployPermission extends TokenPermission<unknown, unknown> {
  readonly id = 'deploy.complete';
  readonly action = new CompleteDeployAction();
}
