import pluto from './baseline/pluto.json' with { type: 'json' };
import ceres from './baseline/ceres.json' with { type: 'json' };
import eris from './baseline/eris.json' with { type: 'json' };

export const planetaryBaselines = [pluto, ceres, eris];
export const planetaryTitles = planetaryBaselines.map((baseline) => baseline.title);
