// Tom e acorde do momento: música, vozes dos filhotes e efeitos se afinam por aqui.
const MAJ = [0, 2, 4, 5, 7, 9, 11];
export const harmony = {
  key: 67, chord: [0, 4, 7], pent: [0, 2, 4, 7, 9],
  tonic(lo) { return lo + (((this.key - lo) % 12) + 12) % 12; },
  scale(lo = 55) { const t = this.tonic(lo); return d => t + MAJ[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); },
  pick(i) { return this.tonic(55) + this.pent[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5); },
  near(f) { const m = 69 + 12 * Math.log2(f / 440); let b = Math.round(m), bd = 99; for (let q = Math.floor(m) - 5; q <= m + 6; q++) { const c = ((q - this.key) % 12 + 12) % 12, d = Math.abs(q - m); if (this.chord.some(x => ((x % 12) + 12) % 12 === c) && d < bd) { bd = d; b = q; } } return 440 * Math.pow(2, (b - 69) / 12); },
};
