// The farm lanes (Will, Dec 17: "one consistent path", "that path needs to go all the way"): one
// kind of track only, packed red gravel of one width with clean edges, laid out like a real farm's.
// They run along the squares of the field grid (farmland.js GRID), one square wide, so the paddocks
// sit square between them. Every lane joins real places: the Galah Roadhouse's front step, the
// homestead's front gate, the dam, and a farm gate wherever a lane meets the edge of the green.
// Pure data, no 3D: ground.js, the fields tool and the tests read it in Node too.
//
// Grid squares: x = 10.4 + 1.25 c, z = -2.6 + 1.25 r (+x east, +z south, towards the cameras).

// Half a lane's width in metres: a 1 m track down the middle of a 1.25 m square.
export const LANE_W = 0.5;

const X = (c) => +(10.4 + 1.25 * c).toFixed(2);
const Z = (r) => +(-2.6 + 1.25 * r).toFixed(2);

// Where the lanes run. ends: what stands at each end ('gate' is a farm gate in the boundary).
export const LANES = [
  // The top lane, west to east across the farm just in front of the Galah, past the road's end,
  // from a gate in the boundary to a gate on the far side.
  { name: 'top', pts: [[-27.6, Z(-14)], [31.6, Z(-14)]], ends: ['gate', 'gate'] },
  // The main lane, north to south: from the top lane down the west side of the yard and the beds,
  // across the cross lane, to the front gate.
  { name: 'main', pts: [[X(-12), Z(-14)], [X(-12), 18.44]], ends: [null, 'gate'] },
  // The cross lane, west to east in front of the homestead, gate to gate.
  { name: 'cross', pts: [[-26.47, Z(6)], [30.47, Z(6)]], ends: ['gate', 'gate'] },
  // The west lane, top lane to cross lane, between the long paddock and the sundown paddock.
  { name: 'west', pts: [[X(-22), Z(-14)], [X(-22), Z(6)]], ends: [null, null] },
  // The east lane, top lane to cross lane, between the homestead and the sunrise paddock.
  { name: 'east', pts: [[X(8), Z(-14)], [X(8), Z(6)]], ends: [null, null] },
  // From the main lane along the front of the garden beds to the homestead's front gate.
  { name: 'house', pts: [[X(-12), -2.75], [8.95, -2.75]], ends: [null, 'house'] },
  // The Galah's front step out to the top lane.
  { name: 'galah', pts: [[-1.2, -22.7], [-1.2, Z(-14)]], ends: ['galah', null] },
];

// How far a point is from the nearest lane's edge (negative on the lane).
export function laneGap(x, z) {
  let best = Infinity;
  for (const { pts } of LANES) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const bx = pts[i + 1][0] - ax;
      const bz = pts[i + 1][1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      best = Math.min(best, Math.hypot(x - ax - bx * t, z - az - bz * t) - LANE_W);
    }
  }
  return best;
}
