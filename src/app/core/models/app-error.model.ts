export type AppErrorKind = 'http' | 'runtime' | 'unknown';

export interface AppError {
  kind: AppErrorKind;
  statusCode: number | null;
  code: string;
  message: string;
  userMessage: string;
  details: string[] | null;
  path: string | null;
  timestamp: string;
  original?: unknown;
}
