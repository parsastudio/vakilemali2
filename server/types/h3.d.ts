import type { IsrPageDescriptor } from '#server/utils/isrKeys';

declare module 'h3' {
  interface H3EventContext {
    isrTarget?: IsrPageDescriptor;
  }
}

export {};
