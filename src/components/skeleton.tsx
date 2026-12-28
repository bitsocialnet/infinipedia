import type { ResponsiveBones } from 'boneyard-js';
import { configureBoneyard, Skeleton } from 'boneyard-js/react';
import bones from '../data/skeletons.json';

// The security policy allows no inline <style>, which boneyard's own animations need. The pulse is in reader.css.
configureBoneyard({ animate: 'solid', color: 'var(--rule)', boneClass: 'bone', select: 'viewport' });

type Name = keyof typeof bones;
const lines = (...widths: number[]) =>
  widths.map((width, index) => <div key={index} style={{ width: width + '%', height: '0.72em', marginBottom: '0.98em', borderRadius: 4 }} />);
const paragraph = (key: number, ...widths: number[]) => (
  <div className='passage-text' key={key} style={{ paddingBottom: '1.1rem' }}>
    {lines(...widths)}
  </div>
);
// What `corepack yarn skeletons` measures. It uses the article's own classes, so it follows the real layout, and no
// visitor downloads it.
function Drawing({ name }: { name: Name }) {
  const wide = matchMedia('(min-width: 821px)').matches;
  if (name === 'contents')
    return (
      <div style={{ display: 'flow-root' }}>
        <div style={{ width: '45%', height: '1rem', margin: '0.75rem 0 1.4rem', borderRadius: 4 }} />
        {wide && lines(62, 48, 80, 55, 70, 38, 66, 52)}
      </div>
    );
  if (name === 'article')
    return (
      <div className='reading' style={{ display: 'flow-root' }}>
        <div style={{ width: 'min(70%, 26rem)', height: '0.7rem', margin: '1.05rem 0 1.6rem', borderRadius: 4 }} />
        <div className='passages'>
          <div className='passage'>
            <aside className='infobox'>
              <div style={{ width: '40%', height: '1rem', margin: '0.2rem auto 0.9rem', borderRadius: 4 }} />
              <div style={{ height: '13rem', marginBottom: '1rem', borderRadius: 4 }} />
              {wide && lines(88, 74, 92, 68, 84, 78, 90, 60)}
            </aside>
            {paragraph(0, 98, 100, 96, 99, 100, 64)}
          </div>
          {paragraph(1, 99, 96, 100, 97, 42)}
          {paragraph(2, 97, 100, 98, 100, 95, 71)}
        </div>
      </div>
    );
  return (
    <div style={{ display: 'flow-root' }}>
      {[58, 44, 66, 50].map((width, index) => (
        <div key={index} style={{ paddingBlock: '1rem' }}>
          <div style={{ width: width + '%', height: '1.05rem', marginBottom: '0.8rem', borderRadius: 4 }} />
          <div style={{ width: '34%', height: '0.7rem', borderRadius: 4 }} />
        </div>
      ))}
    </div>
  );
}

export function Bones({ name }: { name: Name }) {
  return (
    <Skeleton loading name={name} initialBones={bones[name] as unknown as ResponsiveBones} fixture={import.meta.env.DEV && <Drawing name={name} />}>
      {null}
    </Skeleton>
  );
}

// Stands in for something that is still loading. A screen reader hears the label instead.
export function Loading({ name, label }: { name: Name; label: string }) {
  return (
    <>
      <p className='visually-hidden' role='status'>
        {label}
      </p>
      <Bones name={name} />
    </>
  );
}
