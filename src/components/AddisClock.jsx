import { useEffect, useState } from 'react';
import { addisTime } from '../world/forms';

const ADDIS_OFFSET = 180; // minutes ahead of UTC, all year round

const gap = () => {
  const diff = (ADDIS_OFFSET + new Date().getTimezoneOffset()) / 60;
  if (!diff) return 'the same time as where you are';
  const n = Math.abs(diff);
  return `${n} ${n === 1 ? 'hour' : 'hours'} ${diff > 0 ? 'ahead of' : 'behind'} you`;
};

// In Ethiopia the day's hours are counted from sunrise, six hours after midnight.
const ethiopian = ([h, m]) => `${((Number(h) + 6) % 12) || 12}:${m}`;

export default function AddisClock() {
  const [time, setTime] = useState(addisTime);
  useEffect(() => {
    const id = setInterval(() => setTime(addisTime()), 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end md:gap-16">
      <h2 data-rise className="max-w-[20em] text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
        It’s {time.join(':')} for me in Addis{'\u00a0'}Ababa, {gap()}.
      </h2>
      <p data-rise className="quiet max-w-[22em] text-lg leading-snug">
        Here people would say {ethiopian(time)}. The Ethiopian clock starts counting at sunrise.
      </p>
    </div>
  );
}
