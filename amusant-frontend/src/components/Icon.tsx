import type { SVGProps } from 'react';

const paths = {
  logo: 'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5m4-1 5-8 5 8m-8-3h6',
  scan: 'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M6 12h12',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-8a4 4 0 0 1 0 8',
  building: 'M3 21h18M5 21V5l14-2v18M9 8h2m3 0h2M9 12h2m3 0h2m-5 9v-5h4v5',
  machine: 'M6 3h12v18H6zM8 6h8v7H8zM9 17h6m4-6h2v5',
  arrow: 'm9 18 6-6-6-6',
  back: 'm12 19-7-7 7-7M5 12h14',
  camera: 'M4 7h4l2-3h4l2 3h4v13H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  logout: 'M10 3H4v18h6m4-5 4-4-4-4m-6 4h10',
  pin: 'M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  chart: 'M3 3v18h18M7 15l4-5 4 2 5-6',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6',
} as const;

export default function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: keyof typeof paths }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]} /></svg>;
}
