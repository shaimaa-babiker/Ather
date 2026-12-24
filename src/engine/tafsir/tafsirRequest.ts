import { TAFSIR_REQUEST_TIMEOUT_MS } from './tafsirConstants';

/** Why a tafsir payload cannot be shown: bad reference, bad response, or no network. */
export type TafsirRequestErrorReason = 'ref' | 'network' | 'status' | 'shape';

/** Thrown when the request, status, or payload cannot be shown to the reader. */
export class TafsirRequestError extends Error {
  constructor(readonly reason: TafsirRequestErrorReason) {
    super(reason);
    this.name = 'TafsirRequestError';
  }
}

export interface TimedSignal {
  signal: AbortSignal;
  cancel: () => void;
}

/**
 * Abort a request when the caller aborts or the network budget runs out.
 * `callerSignal` lets a screen change supersede the request; the timer keeps the
 * UI from hanging forever.
 */
export function linkTimeout(
  callerSignal: AbortSignal,
  timeoutMs: number = TAFSIR_REQUEST_TIMEOUT_MS,
): TimedSignal {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onCallerAbort = () => controller.abort();
  if (callerSignal.aborted) controller.abort();
  else callerSignal.addEventListener('abort', onCallerAbort);
  return {
    signal: controller.signal,
    cancel: () => {
      clearTimeout(timer);
      callerSignal.removeEventListener('abort', onCallerAbort);
    },
  };
}
