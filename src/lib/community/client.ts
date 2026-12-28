import type { Answer, Ask, FromWorker, Question, ToWorker } from './messages';
import { providers, subscribe } from './providers';

type Pending = { done: (answer: Answer) => void; question?: (question: Question, reply: (value: string) => void) => void };
const pending = new Map<number, Pending>();
let worker: Worker | undefined;
let idle: number | undefined;
let last = 0;

function stop(problem: Answer) {
  worker?.terminate();
  worker = undefined;
  for (const { done } of pending.values()) done(problem);
  pending.clear();
}

function start() {
  window.clearTimeout(idle);
  if (worker) return worker;
  worker = new Worker(new URL('./group.worker.ts', import.meta.url), { type: 'module' });
  worker.onerror = worker.onmessageerror = () => stop({ problem: 'offline' });
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    const entry = pending.get(data.id);
    if (!entry) return;
    if ('question' in data) entry.question?.(data.question, (reply) => post({ id: data.id, reply }));
    else {
      pending.delete(data.id);
      entry.done(data.answer);
      // The network client is large. Free it once the reader has moved on.
      if (!pending.size) idle = window.setTimeout(() => stop({ problem: 'offline' }), 120_000);
    }
  };
  return worker;
}
const post = (message: ToWorker) => worker?.postMessage(message);
// Any question carries the new choice, and the worker then drops the connections it no longer allows.
subscribe(() => {
  if (worker) void askGroup({ type: 'network' });
});

export function askGroup(ask: Ask, options: { signal?: AbortSignal; onQuestion?: Pending['question'] } = {}): Promise<Answer> {
  return new Promise((resolve) => {
    const id = ++last;
    try {
      start();
    } catch {
      return resolve({ problem: 'offline' });
    }
    pending.set(id, { done: resolve, question: options.onQuestion });
    options.signal?.addEventListener('abort', () => post({ id, cancel: true }), { once: true });
    post({ id, ask, providers: providers() });
  });
}
