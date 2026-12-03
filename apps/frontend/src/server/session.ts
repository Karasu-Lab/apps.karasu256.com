import { AppError, InternalError, type Profile, profileSchema } from 'contract';
import { cache } from 'react';
import { readReply } from '@/lib/reply';
import { loadProfile } from './actions';

export const loadSession = cache(async (): Promise<{ profile?: Profile; failure?: AppError }> => {
  const reply = await loadProfile();
  try {
    return { profile: readReply(reply, profileSchema) };
  } catch (error) {
    const failure = error instanceof AppError ? error : new InternalError({ cause: error });
    if (reply.status < 300 && failure.loggable) console.error(failure);
    return { failure };
  }
});
