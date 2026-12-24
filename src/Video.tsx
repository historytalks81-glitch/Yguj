import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { Scene } from './med';
const SEG: [number, number, string][] = [[0.02, 2.6, 'He opened a medicine store in a crowded market.'], [2.99, 4.5, 'Everyone thought he was doomed,'], [4.88, 7.96, 'while his friends chose a market with no rival shops nearby.']];
const W: [number, number, string][] = SEG.flatMap(([a, b, s]) => { const ws = s.split(' '); const tot = ws.reduce((n, w) => n + w.length + 2, 0); let t = a; return ws.map((w) => { const d = ((b - a) * (w.length + 2)) / tot; const r: [number, number, string] = [t, t + d, w]; t += d; return r; }); });
const fontWait = delayRender('font');
new FontFace('Poppins', `url(${staticFile('Poppins-Bold.ttf')})`, { weight: '900' }).load().then((f) => { (document.fonts as any).add(f); continueRender(fontWait); });
export const Video: React.FC = () => {
  const f = useCurrentFrame(); const { fps, width, height } = useVideoConfig(); const t = f / fps; const k = width / 1080;
  const w = W.find(([a, b]) => t >= a && t < b + 0.04);
  return (<AbsoluteFill style={{ background: '#000' }}>
    <ThreeCanvas width={width} height={height} dpr={1} gl={{ antialias: false }}><Scene t={t} frame={f} /></ThreeCanvas>
    {w ? <div style={{ position: 'absolute', top: 1340 * k, width: '100%', textAlign: 'center', font: `900 ${82 * k}px Poppins, Arial Black, sans-serif`, color: '#fff', WebkitTextStroke: `${16 * k}px #000`, paintOrder: 'stroke fill' as const, transform: `translateY(${-14 * k * Math.max(0, 1 - (t - w[0]) / 0.1)}px)` }}>{w[2]}</div> : null}
  </AbsoluteFill>);
};
