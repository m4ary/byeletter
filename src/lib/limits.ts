/** Bounds on what one mail server or user can make the server do or store. */
export const MAX_MAILBOXES = 20;
export const MAX_FOLDERS = 200;
export const MAX_MESSAGES_PER_SCAN = 50_000;
export const MAX_NEWSLETTERS = 5_000;
export const VERIFY_DEADLINE_MS = 60_000;
export const SCAN_DEADLINE_MS = 20 * 60_000;
export const SEND_DEADLINE_MS = 60_000;
export const MAX_HEADER_BYTES = 256 * 1024;

/**
 * Settles with `work`, or fails after `ms`. Mail servers can stall in ways their libraries never
 * time out on, so `abort` must cut the connection; `work` itself may never settle.
 */
export async function withDeadline<T>(work: Promise<T>, ms: number, abort?: () => void): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("The server took too long."));
      abort?.();
    }, ms);
  });
  work.catch(() => {}); // it may fail later, when nobody is waiting any more
  try {
    return await Promise.race([work, expired]);
  } finally {
    clearTimeout(timer);
  }
}

/** At most `max` at once and `maxWaiting` in line; null means the line is full. */
export class Gate {
  private running = 0;
  private waiting: (() => void)[] = [];

  constructor(
    private max: number,
    private maxWaiting: number,
  ) {}

  async run<T>(fn: () => Promise<T>): Promise<T | null> {
    if (this.running >= this.max) {
      if (this.waiting.length >= this.maxWaiting) return null;
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else {
      this.running++;
    }
    try {
      return await fn();
    } finally {
      // Hand the slot straight to the next in line, if any.
      const next = this.waiting.shift();
      if (next) next();
      else this.running--;
    }
  }
}
