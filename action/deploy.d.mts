export function deploy(options: {
  apiUrl: string;
  token: string;
  apk: string;
  icon?: string;
  run?: (name: string, args: string[]) => string;
  request?: (url: string, init?: any) => Promise<Response>;
}): Promise<{ appId: string; statuses: string[] }>;
