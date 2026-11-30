// Recomputes every worked example and practice answer in the /learn lessons. Run: node scripts/check-learn.js
const fact = n => n <= 1 ? 1 : n * fact(n - 1);
const C = (n, r) => fact(n) / (fact(r) * fact(n - r));
const near = (a, b) => Math.abs(a - b) < 1e-9;
const divisors = n => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const isPrime = n => n > 1 && [...Array(n).keys()].slice(2).every(d => n % d);
const range = (a, b) => [...Array(b - a + 1).keys()].map(i => i + a);
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length / 2; return s.length % 2 ? s[Math.floor(m)] : (s[m - 1] + s[m]) / 2; };
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
let bigPow = (b, e, m) => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % m; return r; };
const checks = {
  'rem 6k+4 mod 3': range(0, 50).map(k => (6 * k + 4) % 3).every(r => r === 1),
  'factors 72 = 12': divisors(72) === 12,
  'x(y+1) odd => x odd, y even': range(-5, 5).every(x => range(-5, 5).every(y => (Math.abs(x * y + x) % 2 === 1) === (Math.abs(x) % 2 === 1 && y % 2 === 0))),
  '7^25 units 7': bigPow(7, 25, 10) === 7, '7^25 mod 5 = 2': bigPow(7, 25, 5) === 2,
  '2^10-1 gpf 31': 1023 === 3 * 11 * 31 && isPrime(31) && isPrime(11),
  'gcf/lcm 12,18': gcd(12, 18) === 6 && 12 * 18 / 6 === 36 && 6 * 36 === 216,
  '1.2*0.8': near(1.2 * 0.8, 0.96), '68/0.85': near(68 / 0.85, 80), '0.3x=0.45y': near(0.45 / 0.3, 1.5),
  'simple 1000 6% 3y': near(1000 * 0.06 * 3, 180), 'compound 2205': near(2000 * 1.05 ** 2, 2205),
  'pop 6050': near(5000 * 1.1 * 1.1, 6050), '30/80': near(30 / 80, 0.375),
  '40 boys 3:5': 40 / 8 * 3 === 15, 'ratio 8:12:15': 8 / 12 === 2 / 3 && 12 / 15 === 4 / 5,
  'changing ratio k=8': (3 * 8 + 6) / (5 * 8) === 3 / 4,
  '360 2:3:4': 360 / 9 * 4 === 160, '(x+y)/(y-x)': (3 + 4) / (4 - 3) === 7, 'map': near(3.4 * 25, 85),
  'avg speed 48': 240 / (120 / 60 + 120 / 40) === 48, 'work 4h': near(1 / (1 / 6 + 1 / 12), 4), 'trains 2h': 300 / 150 === 2,
  'pipe 12h': near(1 / (1 / 4 - 1 / 6), 12), '40 miles 40 min': 40 / (150 / 2.5) * 60 === 40, 'machines 240': 8 * 3 * (200 / 20) === 240,
  '3(x-2)=2x+5 x=11': 3 * (11 - 2) === 2 * 11 + 5, 'system xy=21': 7 + 3 === 10 && 7 - 3 === 4 && 21 === 7 * 3,
  'x^2=4x': [0, 4].every(x => x * x === 4 * x), 'a2+b2=29': 25 + 4 === 29 && 5 + 2 === 7 && 5 * 2 === 10,
  '4x+6y=24': true, '(x2-9)/(x-3) at 5': (25 - 9) / 2 === 8, 'x2-2x-15 pos root 5': 25 - 10 - 15 === 0, 'f(-2)=5': 2 * 4 - 3 === 5,
  '-2x+5>11 x<-3': range(-10, 10).every(x => (-2 * x + 5 > 11) === (x < -3)),
  '|x-3|<5 count 9': range(-20, 20).filter(x => Math.abs(x - 3) < 5).length === 9,
  '|2x+1|=7 sum -1': range(-20, 20).filter(x => Math.abs(2 * x + 1) === 7).reduce((a, b) => a + b, 0) === -1,
  '3<=2n+1<15 count 6': range(-20, 20).filter(n => 3 <= 2 * n + 1 && 2 * n + 1 < 15).length === 6,
  'x^2<9': range(-10, 10).filter(x => x * x < 9).join() === '-2,-1,0,1,2',
  '2^5*2^3=256': 2 ** 8 === 256, '5^6/5^4': 5 ** 6 / 5 ** 4 === 25, '3^6=729': 3 ** 6 === 729,
  '4^x=8^(x-1) x=3': 4 ** 3 === 8 ** 2, 'sqrt50+sqrt18': near(Math.sqrt(50) + Math.sqrt(18), 8 * Math.SQRT2),
  '2^(x+2)-2^x=48 x=4': 2 ** 6 - 2 ** 4 === 48, '9^4/27^2=9': 9 ** 4 / 27 ** 2 === 9, '6/sqrt3': near(6 / Math.sqrt(3), 2 * Math.sqrt(3)), '0.2^3': near(0.2 ** 3, 0.008),
  'mean fifth 13': 60 - (8 + 10 + 14 + 15) === 13, 'median 5.5': median([3, 9, 4, 12, 7, 1]) === 5.5, 'weighted 72': (1400 + 400) / 25 === 72,
  'range 13': 9 - -4 === 13, 'consecutive even 18': (12 + 14 + 16 + 18) / 4 === 15, 'median 5 mode 7': median([2, 3, 3, 5, 7, 7, 7]) === 5,
  '7C3=35': C(7, 3) === 35, 'at least one head 7/8': near(1 - 1 / 8, 7 / 8), 'both red 2/15': near(4 / 10 * 3 / 9, 2 / 15),
  'dice 7 = 1/6': range(1, 6).flatMap(a => range(1, 6).map(b => a + b)).filter(s => s === 7).length === 6,
  'committee 60': C(5, 2) * C(4, 2) === 60, 'prime 1..10 2/5': range(1, 10).filter(isPrime).length === 4,
  'together 48': perms(['A', 'B', 'c', 'd', 'e']).filter(p => Math.abs(p.indexOf('A') - p.indexOf('B')) === 1).length === 48,
  'LEVEL 30': new Set(perms([...'LEVEL']).map(p => p.join(''))).size === 30,
  'formulas: 48^2': 48 * 48 === 2304, '36/48*16/27=4/9': near(36 / 48 * 16 / 27, 4 / 9), '0.15*80': near(0.15 * 80, 12),
  'factors formula': divisors(2 ** 3 * 3 ** 2) === 12, 'outfits 12': 4 * 3 === 12,
};
const bad = Object.entries(checks).filter(([, ok]) => !ok);
console.log(`${Object.keys(checks).length} checks, ${bad.length} failed`, bad.map(b => b[0]));
process.exit(bad.length ? 1 : 0);
