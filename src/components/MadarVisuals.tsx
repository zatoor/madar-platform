const paths: Record<string, string> = {
  user:'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  review:'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9z M8 14l3 3 5-6',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v5m0-9v.1',
  dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  target:'M22 12a10 10 0 1 1-10-10 10 10 0 0 1 10 10z M18 12a6 6 0 1 1-6-6 6 6 0 0 1 6 6z M14 12a2 2 0 1 1-2-2 2 2 0 0 1 2 2z',
  bulb:'M9 18h6m-5 4h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7z',
  spark:'M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3z M19 2v4m-2-2h4',
  matrix:'M3 3v18h18 M8 16v-4m5 4V8m5 8V5',
  layers:'M12 3l9 5-9 5-9-5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  wallet:'M3 7V5h16v3 M3 7v12h18V8H3 M21 12h-6v4h6',
  trophy:'M8 3h8v8a4 4 0 0 1-8 0z M8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 3v6m-4 0h8',
  report:'M6 2h9l4 4v16H6z M14 2v5h5 M9 11h7m-7 4h7m-7 4h4',
  settings:'M9 3h6l1 3 3 1 2 4-2 2v3l-3 3h-3l-2 2-4-2-1-3-3-1V9l3-1 1-3z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  chevron:'m6 9 6 6 6-6', arrow:'M19 12H5m6-6-6 6 6 6', plus:'M12 5v14M5 12h14', search:'M16 16l5 5 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0', globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20 M12 2a16 16 0 0 1 0 20 16 16 0 0 1 0-20z',
  moon:'M20 15a8 8 0 0 1-11-11 9 9 0 1 0 11 11z', sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2',
  up:'m3 17 6-6 4 4 8-8m-5 0h5v5', check:'m5 12 4 4L19 6', lock:'M5 10h14v11H5z M8 10V6a4 4 0 1 1 8 0v4',
  menu:'M4 6h16M4 12h16M4 18h16', close:'m6 6 12 12M18 6 6 18', people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm8 14v-2a4 4 0 0 0-3-4m-2-12a4 4 0 0 1 0 8',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', vote:'m7 10 5-5 5 5m-5-5v14', comment:'M21 4H3v14h5l4 4 4-4h5z', help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M9 9a3 3 0 1 1 4 3c-1 1-1 1-1 2m0 3h.01',
}

export function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={paths[name] || paths.spark}/></svg>
}
export function Mark() { return <svg width="28" height="28" aria-hidden="true" viewBox="0 0 32 32" fill="none"><ellipse cx="16" cy="16" rx="6" ry="13" transform="rotate(45 16 16)" stroke="currentColor" strokeWidth="1.7"/><ellipse cx="16" cy="16" rx="6" ry="13" transform="rotate(-45 16 16)" stroke="currentColor" strokeWidth="1.7"/><circle cx="16" cy="16" r="2.8" fill="currentColor"/></svg> }

export function OrbitArt() {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-0 w-1/2 max-w-lg bg-[url('/madar-orbit.webp')] bg-cover bg-[center_34%] opacity-35 mask-r-from-40% ltr:mask-r-from-100% ltr:mask-l-from-40% md:opacity-95"/>
}
