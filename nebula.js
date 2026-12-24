/* NEBULA TUNING: the nebula behind the pages.
   One canvas for the whole page, drawn by the graphics card, without any library. Soft clouds, and thousands of dots that form a
   different figure for each part of the page (<section data-sky="galaxy">) and fly from one to the next while you scroll.
   Without WebGL 2 nothing happens and the page keeps its plain background. "calm" on <html> means: draw once, don't move. */
(() => {
const root = document.documentElement, still = () => root.classList.contains('calm');
const parts = [...document.querySelectorAll('[data-sky]')], alone = parts.some(p => p.dataset.sky === 'globe' && p.hasAttribute('data-sky-plain')); // plain: a globe without ways between the cities
/* Everything plays by itself, also when animations are off in Windows: many players switch those off for speed, not because motion bothers
   them. So every page has a button that stops it all, and the choice is remembered in this browser only. */
if (!still() && !root.classList.contains('lively')) { let m; try { m = localStorage.getItem('motion'); } catch { /* private window */ } root.classList.add(m === 'off' ? 'calm' : 'lively'); }
{
  let b = document.getElementById('motion'); const foot = document.querySelector('footer .wrap');
  if (!b && foot) { b = document.createElement('button'); b.type = 'button'; b.id = 'motion'; b.innerHTML = '<i aria-hidden="true"></i><span></span>'; foot.append(b); }
  const label = () => { b.lastElementChild.textContent = still() ? 'Play animations' : 'Pause animations'; };
  b?.addEventListener('click', () => {
    const on = still(); root.classList.toggle('calm', !on); root.classList.toggle('lively', on); label();
    try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch { /* private window */ }
  });
  if (b) label();
}
const cv = document.createElement('canvas'); cv.id = 'cosmos'; cv.setAttribute('aria-hidden', 'true');
const gl = parts.length && cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
if (!gl) return;

const phone = Math.min(screen.width, innerWidth) < 760, N = phone ? 9000 : 26000, GAS = phone ? 90 : 200, WIDE = 256, ROWS = Math.ceil(N / WIDE);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.15, TAU = Math.PI * 2;

/* ------------------------------------------------------------------ figures
   Each dot: [x, y, z, w, colour 0..1, size, light, extra]. The first dots of every figure are the gas: large and very faint. */
const CITIES = { Oregon: [45.8, -119.7], California: [37.4, -122], Mexico: [20.6, -100.4], Ohio: [40, -83], Virginia: [39, -77.5], Brazil: [-23.5, -46.6], London: [51.5, -.1], Paris: [48.9, 2.4],
  Frankfurt: [50.1, 8.7], Israel: [32.1, 34.8], Mumbai: [19.1, 72.9], Tokyo: [35.7, 139.7], Sydney: [-33.9, 151.2] };
// Coastlines by hand, roughly, as longitude and latitude.
const LAND = `-168,66 -162,70 -156,71 -141,70 -128,70 -115,68 -108,68 -95,69 -94,72 -85,70 -82,67 -87,64 -94,61 -94,58 -88,56 -82,55 -82,52 -79,51 -79,55 -77,57 -78,62 -73,62 -69,60 -65,59 -62,56 -56,52 -60,50 -66,50 -65,48 -61,46 -66,44 -70,43 -70,41.7 -74,40 -76,37 -76,35 -81,31 -80,27 -80.5,25.3 -82,27 -83,30 -89,30 -91,29 -97,28 -97,22 -94,18 -91,18.5 -90,21 -87,21 -88,16 -83,15 -83,10 -80,9 -77,8 -80,7.3 -85,10 -88,13 -94,16 -101,17 -105,20 -106,23 -109,26 -113,31 -114.7,31 -112,28 -110,24 -110,23 -112.5,26 -115,29 -117,32.5 -121,35 -124,40 -124,47 -123,49 -128,51 -131,55 -136,59 -145,60 -150,60 -153,58 -160,55 -164,54.5 -158,58 -162,59 -166,62 -161,64 -166,65
-73,78 -60,82 -32,83.5 -18,80 -20,74 -25,70 -38,66 -43,60 -50,62 -53,67 -55,71 -62,76
-62,66 -66,62 -73,64 -78,65 -73,68 -80,70 -89,72 -85,74 -76,73 -68,70
-117,70 -105,69 -102,72 -110,73 -118,72
-90,77 -76,78 -62,82 -75,83 -92,81
-125,72 -120,71.5 -117,74 -124,74
-59,48 -53,47 -53,49 -56,51.5
-85,22 -80,23 -74,20 -78,20
-74,18.3 -68.5,18.5 -70,19.8 -73,20
-77,8 -72,12 -62,10.5 -52,5 -50,0 -44,-2.5 -35,-6 -35,-9 -39,-14 -39,-18 -41,-22 -48,-26 -49,-29 -54,-34 -57,-35 -57,-38 -62,-39 -65,-42 -66,-46 -69,-51 -66,-55 -72,-53 -75,-48 -73,-42 -73,-37 -71,-30 -70,-19 -76,-14 -81,-6 -80,-2 -78,2 -77.5,6
-6,35.8 10,37 11,33.5 20,31 25,32 32,31 34,28 37,21 39,16 43,11.5 51,11.8 48,5 42,-1 39,-6 40.5,-14 35,-20 35,-24 32.5,-28 28,-33 20,-34.8 18,-32 14.5,-23 12,-17 13.5,-9 9,-1 9.5,4 4,6.3 -4,5.2 -8,4.5 -13,8.5 -17,14.5 -16,20 -13,27.5 -9.5,31
44,-17 49.5,-12.5 50,-16 47,-25 44,-24
-9,37 -9,43 -2,43.5 -1.5,46 -4.5,48.5 2,51 5,53.3 8.5,54 8,57 10.5,57.5 10.8,54.5 14,54 19,54.5 21,57 24,57 23.5,59 30,60 22.5,60 21.5,63 25,65 22,65.8 17,62 18.5,60 16,56.5 14,55.5 12.5,56 11,59 7,58 5,61 12,65.5 18,69.5 26,71 31,70 41,67 33,66.5 37,64 44,66 44,68 54,68.5 60,69 68,68.5 67,72 72,73 80,73.5 95,76 104,77.7 113,74 128,73 140,72.5 160,70 170,69.5 180,68.5 180,65 178,62.5 170,60 163,59.5 162,56 157,51 156,57 163,62 155,59.5 142,59 136,54.5 141,53 140,48 135,43.5 130.5,42.5 128,39.5 129.5,36 126.5,34.5 126.5,37.5 125,39.5 121.5,39 122,40.5 118,39 119,37.5 122.5,37 119.5,35 122,31 121.5,28 118,24.5 113,22 108,21.5 106,19 109,13 107,10.5 105,8.7 105,10.5 102.5,12 100.5,13.5 99.5,10 103.5,4 103.8,1.4 101,3 100,6.5 98.3,8.5 98.5,13 97.5,16.5 94.5,16 94,19 91.5,22.5 87,21.5 80.2,15.5 80,12 77.5,8 73,17 72.5,21 69,22 66.5,25 61,25.2 57,26.8 51,28 48,30 50,26.5 51.5,24.5 56.3,26 59.8,22.5 55,17.3 45,13 42.5,14.5 39,21 35,28 34.5,31 36,36 30.5,36.3 27,37.5 26.5,40 30,41.2 36,41.5 41.5,41.5 38,45 39,47 35,46 33.5,44.5 31,46.5 28.5,43.5 28,41.5 24,40.8 23.7,38 22,36.8 19.5,41 13.8,45.2 12.5,44 18.3,40 16,38 12.5,41.8 8.8,44.4 3,43 0,40 -2,36.8 -5.5,36.2
-5,50.2 1.3,51.3 0,53.5 -2,56 -3,58.5 -5.5,58 -5,55 -3,54 -5,52
-10,52 -6.3,52.3 -6,55 -8.5,55
-24,65.5 -22,64 -18,63.5 -14,65 -16,66.5 -22,66.4
131,31.5 132,34 135.5,33.6 140,35 142,39.5 141.3,41.3 140,40 137,37 133,35.5 130,33.5
140,42 145.5,43.3 142,45.4 141.3,43
142,46 143.5,49 143,54 142,52
120.2,23 121,22 122,25 121,25
120,14 124,13 122,18.5 120.5,18
122,7 126,6.3 126,9.5 123.5,8.6
109,1.5 111,-3 116,-4 119,1 117,7 113,3
95.3,5.5 98,4 104,-2 106,-5.8 102,-4 98.5,1.5
105.3,-6.8 108,-6.5 114.5,-7.8 114.3,-8.7 108,-7.8
119.5,-5.5 120.5,-3 123,-4 121.5,-1 125,1.5 120,1 119,-3
131,-1 135,-3.3 141,-2.6 147,-6 150.5,-10.5 144,-7.8 138,-8.3 137.8,-5 133,-4
114,-22 114,-26 115.5,-33 118,-35 124,-33.5 131,-31.5 135.5,-34.8 138,-33 140,-38 146,-39 150,-37.5 153.3,-30 153,-25 146,-19 145.3,-15 142.5,-11 140.8,-17.5 136,-15.5 137,-12.2 132,-11.5 129,-15 125,-14.5 122,-18
144.8,-41 148.3,-41 147.5,-43.5 146,-43.5
173,-35 178.3,-38 175.5,-41.5 174,-39
173,-41 174,-42 171,-45.5 167,-46.5 168,-44
80,9.5 81.8,7.5 80.5,6
52,71 57,71 68,76.5 60,76
12,79 18,77 26,80 16,80
-180,-90 180,-90 180,-78 160,-71 100,-66 50,-67 0,-70 -40,-78 -60,-74 -57,-64 -68,-68 -100,-73 -180,-78`;
const LAKE = '47,45 53,46.5 51,44 53.5,40 53.5,37 49.5,37.5 49,41';

const paper = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); draw(x); return x.getImageData(0, 0, w, h).data; };
const onBall = (lat, lon, r = 1) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return [r * Math.cos(a) * Math.sin(o), r * Math.sin(a), r * Math.cos(a) * Math.cos(o)]; };
const shuffled = list => { for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; } return list; };
/* Dots spread over a drawing: the brighter a pixel, the more likely it gets one. */
const drawn = (w, h, draw, hue, thick) => {
  const px = paper(w, h, draw), spots = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = px[(y * w + x) * 4 + 3] * px[(y * w + x) * 4]; if (v > 6000) spots.push([x, y, v / 65025]); }
  return i => {
    let s; do s = spots[Math.floor(rnd() * spots.length)]; while (rnd() > s[2]);
    const x = (s[0] + rnd() - w / 2) / h * 2, y = (h / 2 - s[1] - rnd()) / h * 2, dust = rnd() < .1;
    return i < GAS ? [x, y, 0, 0, hue(x, y), .34, .03, 0] : dust ? [x * 1.15 + bell() * .5, y * 1.15 + bell() * .5, bell() * .5, 0, hue(x, y), 1.4, .3, 0] : [x, y, (rnd() - .5) * thick, 0, hue(x, y), 1.1 + rnd() * 1.3, .45 + rnd() * .55, 0];
  };
};

const figures = {
  // r, angle, height above the disc, how strongly the arms hold it
  galaxy: () => i => {
    const u = rnd();
    if (i < GAS) { const r = Math.pow(rnd(), .8); return [r * .95 + .02, rnd() * TAU, bell() * .02, .9, r < .16 ? .3 : r < .4 ? .5 : r < .72 ? .74 : .95, r < .16 ? .24 : .3 + rnd() * .2, r < .16 ? .05 : .042, 0]; }
    if (u < .13) { const r = Math.abs(bell()) * .11 + .004; return [r, rnd() * TAU, bell() * .055, 0, rnd() * .36, .9 + rnd() * 1.2, .32 + rnd() * .5, 0]; }
    if (u < .9) {
      const r = .05 + Math.pow(rnd(), .78) * .98, k = r + bell() * .12;
      return [r, rnd() * TAU, bell() * .03 * (1.3 - r), .93, k < .2 ? rnd() * .3 : k < .42 ? .25 + rnd() * .35 : k < .7 ? .5 + rnd() * .32 : rnd() < .55 ? 1 : .72 + rnd() * .2, rnd() < .94 ? .8 + rnd() * 1.1 : 2.2 + rnd() * 1.8, .3 + rnd() * .7, 0];
    }
    return [.15 + rnd() * 1.6, rnd() * TAU, bell() * .32, 0, rnd() * .3, .7 + rnd() * .9, .16 + rnd() * .3, 0];
  },
  // The black hole: its shadow has the radius 1. w: 1 for the dots seen a second time, below it.
  hole: () => i => {
    const r = 1.32 + Math.pow(rnd(), 1.6) * 1.95, near = (r - 1.32) / 1.95;
    if (i < GAS) return [r, rnd() * TAU, 0, 0, .35 + near * .45, .34, .03, 0];
    if (rnd() < .06) return [2.4 + rnd() * 3.2, rnd() * TAU, bell() * .5, 0, .7 + rnd() * .3, 1 + rnd() * .8, .3, 0];
    return [r, rnd() * TAU, bell() * .03 * r, rnd() < .2 ? 1 : 0, Math.max(0, near * .95 + bell() * .06), .8 + rnd() * 1.2, (1.05 - near * .75) * (.4 + rnd() * .6), 0];
  },
  // A stream around a window: distance from its edge, position along it, depth, speed.
  frame: () => i => {
    const out = -Math.log(1 - rnd() * .985) * .062, a = rnd(), hue = .66 + .33 * Math.sin(a * TAU + 1);
    return i < GAS ? [rnd() * .05, i / GAS, 0, .004, hue, .24, .05, 0]
      : [out - .012, a, 0, .003 + rnd() * .009, Math.min(1, Math.max(0, hue + bell() * .07)), .8 + rnd() * 1.2, (.95 - Math.min(.8, out * 3.2)) * (.35 + rnd() * .65), 0];
  },
  count: () => {
    const text = (document.querySelector('[data-fact="all"]') || {}).textContent || '47';
    return drawn(560, 400, x => { x.fillStyle = '#fff'; x.font = '700 440px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(text, 280, 356, 540); }, x => Math.min(1, Math.max(.45, .72 + x * .22)), .2);
  },
  shield: () => drawn(420, 480, x => {
    const p = new Path2D('M210 22C262 62 326 80 392 82C398 250 350 388 210 458C70 388 22 250 28 82C94 80 158 62 210 22Z');
    x.strokeStyle = '#fff'; x.lineWidth = 13; x.stroke(p); x.fillStyle = 'rgba(105,105,105,.62)'; x.fill(p);
    x.lineWidth = 30; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('M134 238L190 296L292 178'));
  }, (x, y) => Math.min(1, Math.max(.5, .82 - y * .2)), .12),
  // Frame times: calm, with a few spikes.
  beat: () => drawn(480, 300, x => {
    x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); x.moveTo(6, 232);
    [[70, 226], [104, 234], [124, 70], [146, 230], [214, 226], [242, 235], [258, 146], [276, 231], [330, 227], [352, 234], [376, 26], [402, 232], [474, 227]].forEach(p => x.lineTo(...p)); x.stroke();
    x.lineTo(474, 292); x.lineTo(6, 292); x.closePath(); const g = x.createLinearGradient(0, 30, 0, 292); g.addColorStop(0, 'rgba(110,110,110,.6)'); g.addColorStop(1, 'rgba(60,60,60,.1)'); x.fillStyle = g; x.fill();
  }, (x, y) => Math.min(1, Math.max(.35, .82 - (y + 1) * .24)), .1),
  globe: () => {
    const W = 1024, H = 512, map = paper(W, H, x => {
      const shape = s => { x.beginPath(); s.trim().split(/\s+/).forEach((p, i) => { const [lo, la] = p.split(','); x[i ? 'lineTo' : 'moveTo']((+lo + 180) / 360 * W, (90 - la) / 180 * H); }); x.closePath(); x.fill(); };
      x.fillStyle = '#fff'; LAND.split('\n').forEach(shape); x.fillStyle = '#000'; shape(LAKE);
    });
    const land = [], many = Math.round(N * 2.05), towns = Object.values(CITIES);
    for (let i = 0; i < many; i++) { // evenly spread, like the seeds of a sunflower
      const y = 1 - (i + .5) / many * 2, a = i * 2.399963, r = Math.sqrt(1 - y * y), lon = Math.atan2(Math.sin(a), Math.cos(a)), px = Math.floor((lon / TAU + .5) * W), py = Math.floor(Math.acos(y) / Math.PI * H);
      if (map[(py * W + px) * 4] > 128) land.push([r * Math.sin(lon), y, r * Math.cos(lon)]);
    }
    shuffled(land);
    const ways = [['Ohio', 'London'], ['Virginia', 'Brazil'], ['Oregon', 'Tokyo'], ['Frankfurt', 'Mumbai'], ['Tokyo', 'Sydney'], ['Paris', 'Virginia'], ['Israel', 'Frankfurt'], ['California', 'Mexico'], ['Mumbai', 'Tokyo'], ['Brazil', 'Paris']]
      .map(([a, b]) => { const p = onBall(...CITIES[a]), q = onBall(...CITIES[b]); return [p, q, Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2])]; });
    let next = 0;
    return i => {
      const u = rnd();
      if (i < GAS) { const a = i / GAS * TAU; return [Math.cos(a) * .93, Math.sin(a) * .93, 0, 1, .8 + .2 * Math.sin(a), .42, .035, 0]; }
      if (u < .1 && !alone) { // the ways between the cities, a little above the ground
        const [p, q, w] = ways[Math.floor(rnd() * ways.length)], t = rnd(), s = Math.sin(w), f = Math.sin((1 - t) * w) / s, g = Math.sin(t * w) / s, up = 1 + Math.sin(t * Math.PI) * w * .13;
        return [(p[0] * f + q[0] * g) * up, (p[1] * f + q[1] * g) * up, (p[2] * f + q[2] * g) * up, 0, .42, 1.3, 1, Math.max(.001, t)];
      }
      if (u < .135) { const [la, lo] = towns[Math.floor(rnd() * towns.length)], d = Math.abs(bell()) * .9, a = rnd() * TAU; return [...onBall(la + d * Math.sin(a), lo + d * Math.cos(a), 1.006), 0, .06, 1.5 + rnd(), 1, 0]; }
      if (u < .24 || next >= land.length) { const a = rnd() * TAU, r = 1 + Math.pow(rnd(), 3) * .09; return [Math.cos(a) * r, Math.sin(a) * r, 0, 1, .8 + .2 * Math.sin(a + .6), .8 + rnd() * .7, .4 + rnd() * .35, 0]; }
      const p = land[next++]; return [...p, 0, Math.min(1, Math.max(.6, .8 + p[1] * .24 + bell() * .05)), 1.45, .6 + rnd() * .3, 0];
    };
  },
  // A planetary nebula: a ring with threads pointing outwards, and room for words in the middle.
  ring: () => {
    const threads = Array.from({ length: 74 }, () => [rnd() * TAU, .16 + rnd() * .5, .3 + rnd() * .7]);
    return i => {
      const a = rnd() * TAU, u = rnd(), r = 1 + bell() * .1;
      if (i < GAS) return [r, a, 0, 0, .62 + .38 * rnd(), .42, .05, .008];
      if (u < .5) return [r + .04 * Math.sin(a * 5), a, bell() * .1, 0, Math.min(1, Math.max(.3, .3 + (r - .78) * 1.5)), .8 + rnd() * 1.3, .3 + rnd() * .7, .02];
      if (u < .88) { const [t, len, li] = threads[Math.floor(rnd() * threads.length)], k = Math.pow(rnd(), 1.3); return [1.03 + k * len, t + bell() * .012 * (1 + k), bell() * .05, 0, .5 + .3 * k, .9 + rnd() * .9, li * (1 - k) * .95, .02]; }
      return [.1 + rnd() * 2.1, a, bell() * .3, 0, rnd() * .3, .8 + rnd(), .22, .008];
    };
  },
  // Stars all over the window; z is how near they are.
  calm: () => i => i < GAS ? [rnd(), rnd(), .1, 0, .7, .2, .006, 0] : [rnd(), rnd(), Math.pow(rnd(), 2), 0, rnd() < .7 ? rnd() * .25 : rnd(), .7 + rnd() * 1.2, rnd() < (phone ? .16 : .11) ? .16 + Math.pow(rnd(), 5) * .9 : 0, 0],
};
const names = Object.keys(figures), used = names.filter(n => n === 'calm' || parts.some(p => p.dataset.sky === n));

/* ------------------------------------------------------------------ programs for the graphics card */
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
const DOTS = HEAD + `
layout(location=0) in vec4 seed;
uniform sampler2D shapes; uniform int rows, kind[2], slot[2];
uniform vec2 view; uniform float dpr, phase, time, blend, live, lag;
uniform vec4 box[2], look[2], quiet[2]; uniform mat3 turn[2]; uniform vec3 hand;
out vec3 tint; flat out float gas;
const vec3 pal[6] = vec3[6](vec3(1.,.97,1.), vec3(.77,.71,.99), vec3(.97,.45,.72), vec3(.88,.14,.5), vec3(.5,.22,.95), vec3(.12,.82,.94));
vec3 colour(float h) { h = clamp(h, 0., .9999) * 5.; int i = int(h); return mix(pal[i], pal[i + 1], fract(h)); }
struct Dot { vec2 at; float light, size, hue; };
vec4 cell(int s, int part) { return texelFetch(shapes, ivec2(gl_VertexID % ${WIDE}, (s * 2 + part) * rows + gl_VertexID / ${WIDE}), 0); }
vec2 edge(float t, vec2 h, float r, out vec2 n) { // a place on a rounded rectangle, and the way out of it
  vec2 k = h - r; float arc = r * 1.5708, s = t * 4. * (k.x + k.y + arc);
  for (int i = 0; i < 4; i++) {
    vec2 out1 = i == 0 ? vec2(0, -1) : i == 1 ? vec2(1, 0) : i == 2 ? vec2(0, 1) : vec2(-1, 0), go = vec2(-out1.y, out1.x), m = abs(go) * k; float len = 2. * (m.x + m.y);
    if (s < len) { n = out1; return out1 * h + go * (s - len * .5); } s -= len;
    if (s < arc) { float a = s / r; n = out1 * cos(a) + go * sin(a); return (out1 + go) * k + n * r; } s -= arc;
  }
  n = vec2(0, -1); return vec2(-k.x, -h.y);
}
Dot put(int i) {
  vec4 a = cell(slot[i], 0), b = cell(slot[i], 1), l = look[i]; vec3 p = a.xyz; float light = b.z; int k = kind[i];
  if (k == 6) { // stars: they pass by slower the farther away they are
    vec2 q = fract(vec2(a.x + time * .0016 * (.3 + a.z), a.y - lag * (.05 + .28 * a.z)));
    return Dot(q * view, light * l.x * (.75 + .25 * sin(time * (.6 + seed.x) + seed.y * 40.)), gas > .5 ? b.y * view.x : b.y * (1. + a.z * .7), b.x);
  }
  if (k == 1) { // galaxy: every star keeps its own pace, the arms are where they slow down. So the arms never wind up.
    float r = a.x, th = a.y + phase * .1 / (r + .2), arm = phase * .035 - 2.7 * log(r / .08), grip = a.w * smoothstep(.05, .22, r);
    th -= .5 * grip * sin(2. * (th - arm));
    light *= mix(1., .28 + 1.05 * pow(.5 + .5 * cos(2. * (th - arm)), 3.), grip);
    p = vec3(r * cos(th), r * sin(th), a.z);
  } else if (k == 2) { // black hole: light from behind it is bent around it, so the far side of the disc shows above and below
    float th = a.y + phase * .9 / pow(a.x, 1.5); vec3 q = turn[i] * vec3(a.x * cos(th), a.x * sin(th), a.z);
    float d = max(length(q.xy), .0001), back = max(-q.z, 0.), n;
    if (a.w < .5) { n = .5 * (d + sqrt(d * d + 4.2 * back)); if (back > 0. && n < 1.) light = 0.; }
    else { n = -max(1.015, .5 * (sqrt(d * d + 1.5 * back) - d) + .42); light *= .55 * smoothstep(.1, .7, back); }
    light *= clamp(.5 / pow(1. + .46 * cos(th), 1.8), .16, 1.7) * (1. + .5 * smoothstep(.2, 1.2, back)); // the side that comes towards us is brighter
    vec2 at = q.xy / d * n;
    return Dot(box[i].xy + vec2(at.x, -at.y) * box[i].zw, light * l.x, gas > .5 ? b.y * box[i].z : b.y * l.y, b.x);
  } else if (k == 3) { // along the edge of a window
    vec2 n, at = edge(fract(a.y + phase * a.w), box[i].zw, 30., n);
    return Dot(box[i].xy + at + n * a.x * box[i].z, light * l.x, gas > .5 ? b.y * box[i].z : b.y * l.y, b.x);
  } else if (k == 5) { float th = a.y + phase * b.w; p = vec3(a.x * cos(th), a.x * sin(th), a.z); }
  else p += (seed.xyz - .5) * .022 * sin(time * (.5 + seed.w) + seed.yzx * 30.);
  bool rim = k == 4 && a.w > .5; // the edge of the globe always faces us
  vec3 q = rim ? p : turn[i] * p;
  if (k == 4 && !rim) light *= smoothstep(-.12, .3, q.z) + .1 * smoothstep(.1, -.4, q.z) * step(.1, b.x); // land shows through a little, cities don't
  else if (!rim) light *= mix(1., l.z, smoothstep(.1, -.7, q.z));
  if (b.w > 0. && k == 4) { float w = fract(b.w - time * .16 + floor(seed.x * 1.)); light *= .3 + 2.4 * pow(w, 9.); }
  float near = 1. / (1. - q.z * l.w);
  return Dot(box[i].xy + vec2(q.x, -q.y) * box[i].zw * near, light * l.x, gas > .5 ? b.y * box[i].z : b.y * l.y * near, b.x);
}
float hush(vec2 at, vec4 q) { return q.z <= 0. ? 1. : mix(gas > .5 ? .55 : .16, 1., smoothstep(0., 110., length(max(abs(at - q.xy) - q.zw, 0.)))); }
void main() {
  gas = gl_VertexID < ${GAS} ? 1. : 0.;
  Dot a = put(0), b = put(1); a.light *= hush(a.at, quiet[0]); b.light *= hush(b.at, quiet[1]);
  float m = smoothstep(0., 1., clamp(blend * 1.6 - seed.x * .6, 0., 1.)), air = 4. * m * (1. - m);
  vec2 at = mix(a.at, b.at, m), d = at - hand.xy;
  float turnby = seed.y * 6.2832 + m * 4.; at += air * live * vec2(cos(turnby), sin(turnby)) * (30. + 130. * seed.z * seed.z);
  float l2 = dot(d, d); at += d / sqrt(l2 + 1.) * 40. * exp(-l2 / 9000.) * hand.z * (1. - gas);
  float size = mix(a.size, b.size, m) * (gas > .5 ? 1. : 2.5);
  float light = mix(a.light, b.light, m) * (1. - .35 * air);
  tint = colour(mix(a.hue, b.hue, m)) * light * (gas > .5 ? 1. : .9 + .3 * sin(time * (.7 + seed.w) + seed.z * 40.) * live);
  float px = size * dpr; if (gas < .5 && px < 1.6) { tint *= px / 1.6; px = 1.6; } // smaller than a pixel: darker instead
  gl_PointSize = min(px, 700.);
  gl_Position = light < .002 ? vec4(2.) : vec4(at.x / view.x * 2. - 1., 1. - at.y / view.y * 2., 0., 1.);
}`;
const DOT = HEAD + `in vec3 tint; flat in float gas; out vec4 o;
void main() { float d = length(gl_PointCoord * 2. - 1.); if (d > 1.) discard; float a = gas > .5 ? pow(1. - d * d, 2.5) : exp(-d * d * 5.) - .0067; o = vec4(tint * a, 1.); }`;
const FLAT = HEAD + 'void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0., 1.); }';
const CLOUDS = HEAD + `uniform vec2 view; uniform float time, lag; out vec4 o;
vec2 slope(ivec2 p) { uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; float a = float(n >> 8) * 3.745e-7; return vec2(cos(a), sin(a)); }
float noise(vec2 p) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = dot(slope(i), f), b = dot(slope(i + ivec2(1, 0)), f - vec2(1, 0)), c = dot(slope(i + ivec2(0, 1)), f - vec2(0, 1)), d = dot(slope(i + 1), f - 1.);
  return .5 + .8 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
const mat2 next = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p, int n) { float s = 0., a = .5, all = 0.; for (int i = 0; i < n; i++) { s += a * noise(p); all += a; p = next * p + 17.3; a *= .5; } return s / all; }
float ridge(vec2 p, int n) { float s = 0., a = .5, all = 0.; for (int i = 0; i < n; i++) { float r = 1. - abs(2. * noise(p) - 1.); s += a * r * r; all += a; p = next * p + 9.1; a *= .52; } return s / all; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, view.y - gl_FragCoord.y) / max(view.x, 230.) * 2.5; p.y += lag * .5; float t = time * .004;
  vec2 bend = vec2(fbm(p * 1.1 + 31. + t, 3), fbm(p * 1.1 + 57. - t, 3)) - .5, q = p + bend * 1.3;
  float gasses = fbm(q * 1.5 + t, 7), wisps = ridge(q * 1.7 + 5., 7), dust = ridge(q * 1.2 + 71., 6);
  float body = smoothstep(.36, .7, gasses), dense = body * (.22 + 1.25 * smoothstep(.5, .92, wisps)) * (1. - .85 * smoothstep(.68, .93, dust));
  vec3 w = vec3(smoothstep(.3, .65, fbm(p * .8 + 3., 3)), smoothstep(.36, .64, fbm(p * .85 + 41., 3)), smoothstep(.38, .64, fbm(p * .85 + 88., 3)));
  w = w * w * w + .004; w /= w.x + w.y + w.z; // one colour leads in each place; an even mix would be grey
  vec3 col = (vec3(.34, .13, .74) * w.x + vec3(.72, .07, .40) * w.y + vec3(.02, .40, .52) * w.z) * dense;
  o = vec4(sqrt(clamp(col * .78, 0., 1.)), 1.); // the square root keeps dark tones apart in ten bits
}`;
const PAINT = HEAD + `uniform sampler2D clouds; uniform vec2 view; uniform vec4 hole; uniform float dpr, most; out vec4 o;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec2 at = vec2(gl_FragCoord.x, view.y * dpr - gl_FragCoord.y) / dpr, d = at - hole.xy; float r = length(d) / max(hole.z, 1.), s = hole.w;
  vec2 from = at - d * s * min(1., 1.35 / max(r * r, .3)); // light passing the hole is bent
  vec3 c = texture(clouds, vec2(from.x, view.y - from.y) / view).rgb; c *= c * 1.25;
  float l = dot(c * c, vec3(.2126, .7152, .0722)); c *= pow(1. + pow(l / most, 1.5), -1. / 3.); // text has to stay readable on it
  vec3 ground = vec3(.0275, .0235, .051); c += ground;
  if (s > 0.) { c *= 1. - s * smoothstep(1.03, .95, r); c += s * vec3(1., .62, .86) * .55 * exp(-pow((r - 1.02) / .022, 2.)); c += s * vec3(.55, .16, .5) * .16 * exp(-pow(max(r - 1., 0.) / .8, 1.2)) * step(1., r); }
  o = vec4(c + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

const program = (vs, fs) => {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn('nebula:', gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s))); return null; }
  const at = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; at[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, at };
};

/* ------------------------------------------------------------------ where each figure stands */
const mul = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]); return o; };
const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }, RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
const state = { px: 0, py: 0, phase: 0, time: 0, from: +(parts[0].dataset.skyFrom || 0) }; // from: which patch of the sky the page starts in
const slim = () => innerWidth < 960;
// kind: how the dots move (see "put" above); box: middle and size in pixels; look: light, size of the dots, light on the far side, perspective; most: how bright the clouds may get
const stage = {
  galaxy: { kind: 1, most: .026, box: r => slim() ? [r.width * .72, r.top + 210, r.width * .95, r.width * .95] : [r.left + r.width * .592, r.top + r.height * .4, r.width * .52, r.width * .52], turn: () => mul(RZ(.4 + state.px * .06), mul(RX(-1.08 + state.py * .16), RY(state.px * .14))), look: () => [slim() ? .7 : 1, 1, .8, .22] },
  hole: { kind: 2, most: .017, box: r => { const s = slim() ? Math.min(96, r.width * .21) : Math.min(122, r.width * .084); return [r.left + r.width * (slim() ? 1 : .735), r.top + r.height * (slim() ? .74 : .6), s, s]; }, turn: () => mul(RZ(-.2 + state.px * .05), RX(-1.42 + state.py * .1)), look: () => [slim() ? .5 : .95, 1, 1, 0] },
  frame: { kind: 3, most: .02, box: r => [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2], turn: () => mul(RY(state.px * .05), RX(state.py * .05)), look: () => [.9, 1, 1, .1] },
  count: { kind: 0, most: .018, box: r => { const s = Math.min(r.width * .46, 158); return slim() ? [r.left + r.width * .5, r.top + 80, 0, 0] : [r.left + r.width * .47, r.bottom + s * .95 + 26, s, s]; }, turn: () => mul(RY(Math.sin(state.time * .35) * .28 + state.px * .5), RX(state.py * .3)), look: () => [slim() ? 0 : .8, 1, 1, .3] },
  globe: { kind: 4, most: .02, box: r => { const s = slim() ? r.width * .4 : Math.min(208, r.width * .155); return slim() ? [r.left + r.width * .86, r.top + s * .5, s, s] : [r.left + r.width * .775, r.top + s + 6, s, s]; }, turn: () => mul(RX(.38 + state.py * .2), RY(.62 - .85 * Math.sin(state.phase * .1) + state.px * .3)), look: () => [slim() ? .5 : .95, 1, 1, .12] },
  shield: { kind: 0, most: .02, box: r => { const s = Math.min(200, r.width * .62, r.height * .5); return [r.left + r.width * .5, r.top + r.height * .5, s, s]; }, turn: () => mul(RY(Math.sin(state.time * .4) * .3 + state.px * .5), RX(state.py * .3)), look: () => [.8, 1, 1, .3] },
  beat: { kind: 0, most: .02, box: r => [r.left + r.width / 2, r.top + r.height / 2, 130, 130], turn: () => mul(RY(Math.sin(state.time * .4) * .3 + state.px * .5), RX(state.py * .3)), look: () => [.8, 1, 1, .3] },
  ring: { kind: 5, most: .022, box: r => { const w = slim() ? r.width * .62 : Math.min(610, r.width * .4); return [r.left + r.width / 2, r.top + r.height * .5, w, slim() ? w : w * .52]; }, turn: () => mul(RX(state.py * .12), RY(state.px * .12)), look: () => [.95, 1, 1, .1] },
  calm: { kind: 6, most: .018, box: () => [0, 0, 1, 1], turn: () => [1, 0, 0, 0, 1, 0, 0, 0, 1], look: () => [.8, 1, 1, 0] },
};
const plan = parts.map(el => ({ el, name: stage[el.dataset.sky] ? el.dataset.sky : 'calm', at: el.querySelector('[data-sky-at]') || el, quiet: el.querySelector('[data-sky-quiet]'), margin: el.hasAttribute('data-sky-margin') }));
/* On the guides a small figure stands in the free space to the right of the title, if there is any. */
const SMALL = { hole: .36, globe: .92, shield: .95, beat: .8, galaxy: 1.15 };
const boxOf = p => { const r = p.at.getBoundingClientRect(); if (!p.margin) return stage[p.name].box(r); const free = W - r.right, s = free < 170 ? 0 : Math.min(170, free * .42) * SMALL[p.name]; return [r.right + free * .5 - 8, r.top + r.height * .56, s, s]; };
const lookOf = (p, box) => { const l = stage[p.name].look(); if (p.margin) l[0] = box[2] ? .85 : 0; return l; };
const hush = q => { if (!q || q.dataset.skyQuiet === 'slim' && !slim()) return [0, 0, 0, 0]; const r = q.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; };

/* ------------------------------------------------------------------ drawing */
let dots, clouds, paint, shapes, sky, frameBuffer, ready = false, W = 0, H = 0, D = 1, cw = 0, ch = 0, count = N, sharp = phone ? 1.5 : 1.6;
let along = null, last = 0, running = false, wanted = false, turns = 0, boost = 0, want = 0, hx = -999, hy = -999, hs = 0, ht = 0, tx = 0, ty = 0, scrolled = 0, slow = 0, seen = 0, onframe = null;

function shape(name) {
  seed = 7 + names.indexOf(name) * 101; const make = figures[name](), data = new Float32Array(WIDE * ROWS * 8), half = WIDE * ROWS * 4;
  for (let i = 0; i < N; i++) { const d = make(i); data.set(d.slice(0, 4), i * 4); data.set(d.slice(4), half + i * 4); }
  gl.bindTexture(gl.TEXTURE_2D, shapes); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, used.indexOf(name) * 2 * ROWS, WIDE, 2 * ROWS, gl.RGBA, gl.FLOAT, data);
}
function build() {
  dots = program(DOTS, DOT); clouds = program(FLAT, CLOUDS); paint = program(FLAT, PAINT); if (!dots || !clouds || !paint) return false;
  const own = gl.createVertexArray(), buffer = gl.createBuffer(), seeds = new Float32Array(N * 4); seed = 99; for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  gl.bindVertexArray(own); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const plain = f => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  shapes = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shapes); plain(gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDE, used.length * 2 * ROWS);
  used.forEach(shape);
  sky = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sky); plain(gl.LINEAR); frameBuffer = gl.createFramebuffer(); W = 0; turns = 0;
  return true;
}
function size() {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(sharp, devicePixelRatio || 1); if (w === W && h === H && d === D) return;
  W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cw = Math.max(2, Math.round(w / 4)); ch = Math.max(2, Math.round(h / 4));
  gl.bindTexture(gl.TEXTURE_2D, sky); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, cw, ch, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sky, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); turns = 0;
}
/* Which part of the page is in the middle of the window: 2.0 is all of the third part, 2.5 halfway between it and the next. */
function goal() {
  const y = scrollY, long = H * .6, end = root.scrollHeight - innerHeight; let g = 0;
  for (let i = 1; i < plan.length; i++) {
    let from = y + plan[i].el.getBoundingClientRect().top - H * .5 - long / 2, to = from + long;
    if (from < 30) to = Math.max(to, long + 30), from = 30; // the first figure is whole while the page is at its top, and the last one at its end
    if (to > end && from < end) to = end;
    const t = (y - from) / (to - from); if (t <= 0) break; g = i - 1 + Math.min(1, t);
  }
  return g;
}
function draw(now) {
  size(); const calm = still(), dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  const target = goal(); along = along === null || calm ? target : along + (target - along) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - along) < .0005) along = target;
  if (!calm) { state.time += dt; boost += (want - boost) * (1 - Math.exp(-dt * 3)); state.phase += dt * (1 + boost * 3); state.px += (tx - state.px) * (1 - Math.exp(-dt * 2.6)); state.py += (ty - state.py) * (1 - Math.exp(-dt * 2.6)); hs += (ht - hs) * (1 - Math.exp(-dt * 5)); }
  const i = Math.min(plan.length - 1, Math.floor(along)), j = Math.min(plan.length - 1, i + 1); let m = along - i, fade = 1;
  if (calm && m > 0) { fade = Math.min(1, Math.abs(m - .5) * 3); m = m < .5 ? 0 : 1; } // no flying: the old figure fades, the new one appears
  const A = stage[plan[i].name], B = stage[plan[j].name], boxA = boxOf(plan[i]), boxB = boxOf(plan[j]), lag = scrollY / Math.max(H, 1);

  if (turns++ % 3 === 0 || calm) { // the clouds move so slowly that every third picture is enough
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer); gl.viewport(0, 0, cw, ch); gl.disable(gl.BLEND); gl.useProgram(clouds.p);
    gl.uniform2f(clouds.at.view, cw, ch); gl.uniform1f(clouds.at.time, state.time); gl.uniform1f(clouds.at.lag, lag + state.from); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.useProgram(paint.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sky);
  const deep = (A.kind === 2 ? 1 - m : 0) + (B.kind === 2 && j !== i ? m : 0), at = A.kind === 2 ? boxA : boxB, open = at[2] ? Math.max(0, deep * 1.7 - .7) * fade : 0;
  gl.uniform1i(paint.at.clouds, 0); gl.uniform2f(paint.at.view, W, H); gl.uniform1f(paint.at.dpr, D); gl.uniform1f(paint.at.most, A.most + (B.most - A.most) * m);
  gl.uniform4f(paint.at.hole, at[0], at[1], at[2] * (.4 + .6 * open), open * (slim() ? .8 : 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dots.p); gl.bindTexture(gl.TEXTURE_2D, shapes); const u = dots.at, la = lookOf(plan[i], boxA), lb = lookOf(plan[j], boxB), lift = Math.sqrt(N / count) * fade; la[0] *= lift; lb[0] *= lift;
  gl.uniform1i(u.shapes, 0); gl.uniform1i(u.rows, ROWS); gl.uniform1iv(u.kind, [A.kind, B.kind]); gl.uniform1iv(u.slot, [used.indexOf(plan[i].name), used.indexOf(plan[j].name)]);
  gl.uniform2f(u.view, W, H); gl.uniform1f(u.dpr, D); gl.uniform1f(u.phase, state.phase); gl.uniform1f(u.time, state.time); gl.uniform1f(u.blend, m); gl.uniform1f(u.live, calm ? 0 : 1); gl.uniform1f(u.lag, lag);
  gl.uniform4fv(u.box, [...boxA, ...boxB]); gl.uniform4fv(u.look, [...la, ...lb]); gl.uniform4fv(u.quiet, [...hush(plan[i].quiet), ...hush(plan[j].quiet)]); gl.uniformMatrix3fv(u.turn, false, [...A.turn(), ...B.turn()]); gl.uniform3f(u.hand, hx, hy, calm ? 0 : hs);
  gl.drawArrays(gl.POINTS, 0, count);
  if (onframe) onframe(now, dt, { name: plan[i].name, away: m, box: boxA, turn: A.turn(), near: la[3] });
}
/* A slow graphics chip gets a coarser picture and fewer dots, instead of a page that stutters. */
function pace(ms) {
  if (ms > 250) return; seen++; slow += ms > 27 ? 1 : 0;
  if (seen < 50) return; if (slow > 25 && sharp > .75) { sharp = sharp > 1 ? 1 : .75; count = Math.max(4000, Math.round(count * .6)); } seen = slow = 0;
}
function loop(now) {
  if (!ready || document.hidden) { running = false; return; }
  const quick = now - scrolled < 300; // 60 pictures a second are plenty, except while the page itself moves
  if (!wanted && !quick && now - last < 14.5) { requestAnimationFrame(loop); return; }
  if (!still() && !wanted) pace(now - last); wanted = false; draw(now); cv.classList.add('on');
  if (still()) running = false; else requestAnimationFrame(loop);
}
const wake = () => { wanted = true; if (!running && ready && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); } };

cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cv.classList.remove('on'); });
cv.addEventListener('webglcontextrestored', () => { ready = build(); wake(); });
ready = build(); if (!ready) return;
document.body.prepend(cv); root.classList.add('cosmic');
addEventListener('scroll', () => { scrolled = performance.now(); if (still()) wake(); }, { passive: true });
new ResizeObserver(wake).observe(document.body); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);
new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['class'] });
if (matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; hx = e.clientX; hy = e.clientY; ht = 1; }, { passive: true });
  root.addEventListener('pointerleave', () => { ht = 0; });
}
if (used.includes('count')) document.fonts.load('700 200px "Space Grotesk"').then(() => { if (ready) { shape('count'); wake(); } });
/* For a page with a globe of its own: where a place is in the window right now; front is 1 for the middle of the globe and below 0 behind it. */
const spot = (view, lat, lon) => { const p = onBall(lat, lon, 1.01), t = view.turn, x = t[0] * p[0] + t[3] * p[1] + t[6] * p[2], y = t[1] * p[0] + t[4] * p[1] + t[7] * p[2], z = t[2] * p[0] + t[5] * p[1] + t[8] * p[2], near = 1 / (1 - z * view.near); return { x: view.box[0] + x * view.box[2] * near, y: view.box[1] - y * view.box[3] * near, front: z }; };
window.cosmos = { boost: on => { want = on ? 1 : 0; }, wake, state, stage, spot, facing: (lat, lon) => mul(RX(lat * Math.PI / 180), RY(-lon * Math.PI / 180)), frame: f => { onframe = f; wake(); }, get info() { return { count, sharp, along, W, H, D }; } };
wake();
})();
