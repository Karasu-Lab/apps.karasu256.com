import { SignOut } from '@/components/sign-out';
import { parseEnv } from '@/config/env';

export default function SignOutPage() {
  return <SignOut apiUrl={parseEnv().API_URL} />;
}
