import { useEffect } from 'react';
import { Stage } from '../components/Stage';
import PageLink from '../components/PageLink';
import { text } from '../world/forms';

const FORM = text('404', { width: 80, height: 36 });

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page not found';
  }, []);
  return (
    <Stage first form={FORM} view={{ el: 48, az: -14, w: 0.7, h: 0.62, y: 0.16, swell: 0.7 }} className="flex flex-col items-start justify-end gap-8 pb-14">
      <h1 data-rise className="text-2xl font-semibold tracking-tight sm:text-3xl">
        There’s no page at this address.
      </h1>
      <div data-rise>
        <PageLink to="/" className="btn">
          Go home
        </PageLink>
      </div>
    </Stage>
  );
}
