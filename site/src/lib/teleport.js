// Quantum teleportation, the same steps as examples/06_teleportation.qasm in Quantum-Emulator.
// Three qubits, eight amplitudes: Q0 is the cat, Q1 stays on Earth, Q2 is on the Moon.
// The cat is a qubit tilted by some angle: 0 stands up, 180 is on its head.
const S = Math.SQRT1_2;
const bit = (i, q) => (i >> (2 - q)) & 1;
const hadamard = (v, q) => v.map((_, i) => {
  const other = v[i ^ (4 >> q)];
  return bit(i, q) ? S * (other - v[i]) : S * (v[i] + other);
});
const cnot = (v, from, to) => v.map((a, i) => (bit(i, from) ? v[i ^ (4 >> to)] : a));

export function teleport(tilt, random = Math.random) {
  const half = (tilt * Math.PI) / 360;
  let v = [Math.cos(half), 0, 0, 0, Math.sin(half), 0, 0, 0];
  v = cnot(hadamard(v, 1), 1, 2); // Q1 and Q2 become a linked pair
  v = hadamard(cnot(v, 0, 1), 0);
  // Look at both qubits on Earth. That is what makes the cat there disappear.
  let dice = random();
  let seen = 0;
  while (seen < 3 && (dice -= v[seen * 2] ** 2 + v[seen * 2 + 1] ** 2) >= 0) seen++;
  const size = Math.hypot(v[seen * 2], v[seen * 2 + 1]);
  return { mirror: Boolean(seen & 2), turn: Boolean(seen & 1), moon: [v[seen * 2] / size, v[seen * 2 + 1] / size] };
}
// The two repairs: X turns the cat over, Z mirrors it.
export function repair([a, b], turn, mirror) {
  if (turn) [a, b] = [b, a];
  return mirror ? [a, -b] : [a, b];
}
export const tiltOf = ([a, b]) => ((((2 * Math.atan2(b, a) * 180) / Math.PI) % 360) + 360) % 360;
