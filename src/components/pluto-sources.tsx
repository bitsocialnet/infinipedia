import { Link } from 'react-router-dom';

export function PlutoSources() {
  return (
    <aside className='source-note' aria-label='Sources for Pluto’s classification'>
      <h3>What counts as a planet?</h3>
      <dl>
        <dt>Under the IAU definition</dt>
        <dd>
          A planet must clear its orbital neighbourhood. Pluto shares its region with other Kuiper belt objects, so the IAU classifies it as a dwarf planet.{' '}
          <a href='https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx'>IAU resolutions, 2006</a>
        </dd>
        <dt>Under the proposed geophysical definition</dt>
        <dd>
          Runyon and colleagues count worlds like Pluto whose own gravity makes them round, regardless of their orbit.{' '}
          <a href='https://www.hou.usra.edu/meetings/lpsc2017/pdf/1448.pdf'>Runyon et al., 2017 (PDF)</a>
        </dd>
      </dl>
      <Link to='/wiki/Pluto/history?v=geoscience'>See the proposal to restore “dwarf planet”</Link>
    </aside>
  );
}
