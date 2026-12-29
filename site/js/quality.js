// Kendini ayarlayan görüntü kalitesi. Kademeler 0 = en iyi. Yavaşlayınca hızlı iner, rahatlayınca temkinli çıkar.
// Ekran 60'a kilitli olduğu için boş güç ölçülemez: çıkış bir denemedir, tutmazsa geri iner ve sonraki deneme uzar.
export class Auto {
  constructor(n, { start = 0, low = 42, high = 56, down = 2.5, up = 9 } = {}) { Object.assign(this, { n, i: start, low, high, down, up }); this.bad = this.good = this.t = this.n0 = this.acc = 0; this.wait = up; this.fails = 0; this.trial = 0; this.probe = null; this.cap = false; this.fps = 60; }
  // raw: son karenin gerçek süresi (sn). Kademe değiştiyse true döner.
  step(raw) {
    if (raw > .24) { if ((this.jam = (this.jam || 0) + 1) < 3) return false; } else this.jam = 0;   // sekme değişimi ya da tek seferlik takılma sayılmaz
    this.acc += raw; if (++this.n0, this.acc < .5) return false; const f = this.fps = this.n0 / this.acc, d = this.acc; this.acc = this.n0 = 0; if (this.skip > 0) { this.skip--; return false; }   // değişimden sonraki ilk ölçüm derleme takılması içerir
    if (this.probe) { const p = this.probe; p.t += d; p.s += f; p.k++; if (p.t >= 1.5) { this.probe = null; const now = p.s / p.k; // inmek kazandırmadıysa en alta bakılır; orada da 30'da kalıyorsa sınır ekrandır, güzel görüntüye dönülür
        if (now < p.f * 1.07 && now > 26 && now < 34) { if (this.i < this.n - 1) { this.probe = { i: p.i, f: p.f, t: 0, s: 0, k: 0 }; return this.set(this.n - 1); } this.cap = true; this.o = [this.low, this.high]; this.low = 26; this.high = 1e9; this.bad = 0; return this.set(p.i); } } return false; }
    if (this.cap && f > 45) { this.cap = false; [this.low, this.high] = this.o; }
    if (this.trial > 0) this.trial -= d;
    this.bad = f < this.low ? this.bad + d : 0; this.good = f >= this.high ? this.good + d : 0;
    if (this.bad >= (f < this.low * .7 ? this.down * .5 : this.down) && this.i < this.n - 1) { if (this.trial > 0) { this.fails++; this.wait = Math.min(240, this.wait * 2.5); this.trial = 0; } if (!this.cap) this.probe = { i: this.i, f, t: 0, s: 0, k: 0 }; this.bad = 0; return this.set(this.i + 1); }
    if (this.good >= this.wait && this.i > 0 && this.fails < 4) { this.trial = 10; return this.set(this.i - 1); }
    return false;
  }
  set(i) { this.good = 0; this.skip = 1; if (i === this.i) return false; this.i = i; return true; }
}
