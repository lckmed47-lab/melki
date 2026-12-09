import { useState } from 'react'
import { photoUrl } from '../lib/supabase.js'

// Illustrated placeholder used when a listing has no photo yet.
export function Art({ p }) {
  const v = Number(p.id || 0) % 6
  const id = `a${p.id}-${p.type}`
  const skies = [['#0f1f45', '#3a4f86', '#d9a56b'], ['#14254f', '#5a6aa0', '#e8c08a'], ['#1d3466', '#7c8fbf', '#f1d3a1'], ['#0e1a3a', '#2f4580', '#c98a5a'], ['#26407a', '#9bb0d6', '#f3e3c4'], ['#122248', '#46598f', '#e0b37c']]
  const [s1, s2, s3] = skies[v]
  const lit = `url(#${id}w)`, dark = '#2a3b66'
  const W = (x, y, w, h, on, k) => <rect key={k} x={x} y={y} width={w} height={h} fill={on ? lit : dark} />
  const sky = []
  for (let i = 0; i < 9; i++) { const h = 30 + ((i * 37 + v * 13) % 60); sky.push(<rect key={'s' + i} x={i * 46 - 10} y={170 - h} width="34" height={h} fill="#0b1633" opacity=".35" />) }
  let body = []
  if (p.type === 'villa') {
    body = [<rect key="g" x="0" y="205" width="400" height="55" fill="#2b3a2e" />, <rect key="p" x="40" y="214" width="190" height="30" rx="3" fill="#5fb3d6" opacity=".9" />,
      <rect key="b1" x="120" y="95" width="200" height="115" fill="#ece6dc" />, <rect key="b2" x="95" y="60" width="170" height="45" fill="#f6f2ea" />, <rect key="b3" x="95" y="100" width="170" height="6" fill="#c9bfae" />,
      W(108, 70, 70, 28, 1, 'w1'), W(188, 70, 64, 28, 1, 'w2'), W(132, 118, 80, 86, 1, 'w3'), W(222, 118, 34, 86, v % 2, 'w4'), W(268, 118, 40, 40, 1, 'w5')]
    for (const px of [30, 350]) body.push(<g key={'palm' + px}><path d={`M${px} 210 q4 -60 2 -110`} stroke="#3a2f22" strokeWidth="5" fill="none" /><path d={`M${px + 2} 100 q-30 0 -42 18 M${px + 2} 100 q30 -2 40 16 M${px + 2} 100 q-18 -20 -34 -18 M${px + 2} 100 q20 -20 34 -14`} stroke="#1f3b25" strokeWidth="7" fill="none" strokeLinecap="round" /></g>)
  } else if (p.type === 'apt') {
    const bx = 110 + (v % 3) * 10
    body = [<rect key="g" x="0" y="215" width="400" height="45" fill="#2d3550" />, <rect key="b" x={bx} y="40" width="180" height="180" fill="#efe9df" />, <rect key="r" x={bx - 8} y="34" width="196" height="8" fill="#d8cfbf" />]
    for (let f = 0; f < 7; f++) for (let c = 0; c < 5; c++) body.push(W(bx + 12 + c * 34, 50 + f * 24, 24, 16, ((f * 5 + c + v) * 7) % 5 < 3, `w${f}${c}`))
    body.push(<rect key="d" x={bx + 70} y="196" width="40" height="24" fill="#6c5a44" />, <rect key="l" x="20" y="120" width="70" height="100" fill="#d9d0c1" />, <rect key="rr" x="310" y="100" width="80" height="120" fill="#e3dbcd" />)
  } else {
    body = [<rect key="g" x="0" y="222" width="400" height="38" fill="#6f6a60" />, <rect key="b" x="60" y="60" width="280" height="160" fill="#ebe4d6" />,
      <rect key="sg" x="60" y="112" width="280" height="20" fill="#0f1f45" />]
    for (let c = 0; c < 4; c++) body.push(W(80 + c * 64, 72, 40, 30, (c + v) % 3 !== 0, 'w' + c))
    for (let s = 0; s < 10; s++) body.push(<path key={'aw' + s} d={`M${60 + s * 28} 132 h28 l-4 18 h-20z`} fill={s % 2 ? '#e8d4b4' : '#1a2d5c'} />)
    body.push(<rect key="v" x="78" y="152" width="170" height="66" fill={lit} opacity=".9" />, <rect key="dd" x="262" y="152" width="60" height="66" fill="#3d3328" />)
  }
  return (
    <svg className="art" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s1} /><stop offset=".65" stopColor={s2} /><stop offset="1" stopColor={s3} /></linearGradient>
        <linearGradient id={id + 'w'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2a8" /><stop offset="1" stopColor="#f0b060" /></linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id})`} />{sky}{body}
    </svg>
  )
}

export function Cover({ p, idx = 0 }) {
  const [err, setErr] = useState(false)
  const path = p.photos && p.photos[idx]
  if (!path || err) return <Art p={p} />
  return <img className="art" src={photoUrl(path)} alt="" loading="lazy" onError={() => setErr(true)} />
}

export function Gallery({ p, labels = {} }) {
  const [i, setI] = useState(0)
  const [x0, setX0] = useState(null)
  const n = (p.photos || []).length
  const go = (d) => setI((v) => (v + d + n) % n)
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
  return (
    <div className="gallery"
      onPointerDown={(e) => setX0(e.clientX)}
      onPointerUp={(e) => { if (x0 == null || n < 2) return; const dx = e.clientX - x0; setX0(null); if (Math.abs(dx) > 40) go((dx < 0) !== rtl ? 1 : -1) }}>
      <Cover p={p} idx={i} key={i} />
      {n > 1 && <>
        <button type="button" className="round gal-nav prev" aria-label={labels.prev} onClick={() => go(-1)}><Chevron back /></button>
        <button type="button" className="round gal-nav next" aria-label={labels.next} onClick={() => go(1)}><Chevron /></button>
        <div className="gal-dots" aria-hidden="true">{p.photos.slice(0, 8).map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
      </>}
      {n > 0 && <span className="count num" aria-live="polite">{i + 1} / {n}</span>}
    </div>
  )
}

// back/forward chevron; the .flip class mirrors it in right-to-left layouts
function Chevron({ back }) {
  return <svg className="ic sm flip" viewBox="0 0 24 24" aria-hidden="true"><path d={back ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>
}

export const LOGO = (
  <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3dcae" /><stop offset=".5" stopColor="#c9a46a" /><stop offset="1" stopColor="#8f6a35" /></linearGradient></defs>
    <g fill="none" stroke="url(#lg)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M60 8l40 14v30c0 28-18 48-40 58C38 100 20 80 20 52V22z" /><path d="M50 10l4-7 6 5 6-5 4 7" />
      <path d="M42 58V30h10v28M56 58V22h10v36M70 58V34h9v24" /><path d="M34 66l26-18 26 18" /><path d="M40 64v20h40V64" />
      <rect x="55" y="70" width="10" height="9" /><circle cx="34" cy="92" r="7" /><path d="M41 92h46M78 92v7M84 92v5" />
    </g>
  </svg>
)
