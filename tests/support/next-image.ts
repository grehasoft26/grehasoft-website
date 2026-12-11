import { createRequire } from 'node:module';
import React from 'react';

const require = createRequire(import.meta.url);

/**
 * Lets tests server-render components that use next/image.
 *
 * In a Next build the bundler unwraps next/image's CommonJS default export. Under plain Node (the tsx test runner)
 * `import Image from 'next/image'` instead yields the module's exports object ({ default: Image, getImageProps }),
 * which React rejects as an element type. This gives that same exports object a forwardRef identity that renders the
 * real Image component, so components keep their normal import. Test-only; idempotent.
 */
export function makeNextImageRenderable(): void {
  const exportsObject = require('next/image') as Record<string, unknown> & { default: React.ElementType };
  if (typeof exportsObject === 'function' || '$$typeof' in exportsObject) return;
  const RealImage = exportsObject.default;
  const wrapper = React.forwardRef<HTMLImageElement, Record<string, unknown>>((props, ref) =>
    React.createElement(RealImage, { ...props, ref }),
  ) as unknown as { $$typeof: symbol; render: unknown };
  Object.defineProperty(exportsObject, '$$typeof', { value: wrapper.$$typeof });
  Object.defineProperty(exportsObject, 'render', { value: wrapper.render });
}
