// 丘の起伏。形は平らなまま、描くときだけ高さをずらす。計算（sim.js）は平地のまま。
import { TUNING } from './tuning.js';
const { height: A, wave: K } = TUNING.hills;
export const hill = { value: 0 }; // 0 平地 / 1 丘
export const hillY = (z) => hill.value * A * (Math.sin(z * K) + 0.45 * Math.sin(z * K * 2.3 + 1));
export const BEND = `uniform float uHill; float hillY(float z){ return uHill*${A.toFixed(3)}*(sin(z*${K.toFixed(4)})+.45*sin(z*${(K * 2.3).toFixed(4)}+1.)); }`;
// すべての材質に同じ起伏を足す
export function bend(m, key) {
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    inner.call(m, s, r); s.uniforms.uHill = hill;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`).replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz+=(viewMatrix*vec4(0.,hillY((modelMatrix*vec4(transformed,1.)).z),0.,0.)).xyz; gl_Position=projectionMatrix*mvPosition;');
  };
  m.customProgramCacheKey = () => 'bend-' + key; return m;
}
