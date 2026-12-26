import { useRef, useState } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import SocialAvatar from './SocialAvatar';
import './SocialVenueMap.css';

const MAP_BOUNDS = { width: 240, height: 590 };
const ZONE_POINTS = {
  terrace: [120, 544],
  entrance: [120, 482],
  foosball: [73, 456],
  pool: [120, 404],
  tables: [143, 254],
  bar: [63, 135],
};
// Touch areas cover the furniture and the floor beside it.
const ZONE_AREAS = {
  terrace: [29, 503, 182, 73],
  entrance: [100, 433, 58, 70],
  foosball: [29, 426, 71, 51],
  pool: [81, 310, 78, 123],
  tables: [30, 167, 180, 143],
  bar: [30, 95, 92, 72],
};
const ZONE_LABELS = {
  es: { terrace: 'Terraza', entrance: 'Entrada', foosball: 'Futbolín', pool: 'Billar', tables: 'Mesas', bar: 'Barra' },
  en: { terrace: 'Terrace', entrance: 'Entrance', foosball: 'Foosball', pool: 'Pool table', tables: 'Tables', bar: 'Bar' },
};

function ZoneMarker({ zone, people, onSelect, onSelectZone, lang }) {
  const [x, y] = ZONE_POINTS[zone] || ZONE_POINTS.entrance;
  const [left, top, width, height] = ZONE_AREAS[zone];
  const zonePeople = people.filter(person => person.zone === zone).slice(0, 5);
  if (!zonePeople.length && !onSelectZone) return null;
  const label = ZONE_LABELS[lang]?.[zone] || ZONE_LABELS.es[zone];
  return <g className="social-venue-zone" transform={`translate(${x} ${y})`}>
    {onSelectZone && <rect className="social-venue-zone-hit" x={left - x} y={top - y} width={width} height={height} role="button" tabIndex="0" aria-label={`${lang === 'en' ? 'Choose' : 'Elegir'} ${label}`} onClick={() => onSelectZone(zone)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectZone(zone); } }} />}
    {zonePeople.map((person, index) => {
      const offset = zonePeople.length === 1 ? [0, 0] : [((index % 3) - 1) * 21, Math.floor(index / 3) * 21 - 8];
      return <foreignObject key={person.uid} x={offset[0] - 16} y={offset[1] - 19} width="32" height="38" className="social-venue-person">
        <button type="button" aria-label={person.name || (lang === 'en' ? 'DJ profile' : 'Ficha de DJ')} onClick={() => onSelect?.(person.uid)}>
          <SocialAvatar equipped={person.equipped} size={29} />
        </button>
      </foreignObject>;
    })}
  </g>;
}

function VenueDrawing({ lang = 'es', people = [], onSelect, onSelectZone }) {
  const zones = Object.keys(ZONE_POINTS);
  return <>
    <defs>
      <linearGradient id="venue-floor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#574838" /><stop offset="1" stopColor="#2c241d" /></linearGradient>
      <linearGradient id="venue-outside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#334039" /><stop offset="1" stopColor="#202a27" /></linearGradient>
      <linearGradient id="venue-felt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#35635c" /><stop offset="1" stopColor="#203d38" /></linearGradient>
      <filter id="venue-shadow" x="-20%" y="-15%" width="140%" height="135%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000" floodOpacity=".42" /></filter>
    </defs>
    <rect width="240" height="590" fill="#171511" />
    <path d="M22 30h196v448H22z" fill="#16130f" stroke="#b59a68" strokeWidth="3" />
    <path d="M29 36h182v435H29z" fill="url(#venue-floor)" />
    <path d="M29 478h182v98H29z" fill="url(#venue-outside)" />
    <path d="M29 478h182" stroke="#92784f" strokeWidth="3" />
    <path d="M104 478h32" stroke="#171511" strokeWidth="5" />
    <path d="M106 479a15 15 0 0 1 28 0" fill="none" stroke="#d7be8a" strokeWidth="1.5" opacity=".8" />

    <g className="social-venue-wall-detail" opacity=".55">
      <path d="M42 42v423M58 42v423M198 42v423" />
      <path d="M29 183h182M29 312h182" strokeDasharray="2 10" opacity=".25" />
    </g>

    <g filter="url(#venue-shadow)">
      {/* Bathrooms sit behind the bar; the access gap is around the bar's back end. */}
      <path className="social-venue-partition" d="M32 40h58v54H32z" />
      <path className="social-venue-door" d="M89 70a18 18 0 0 0-18 18" />
      <g className="social-venue-toilet">
        <path d="M42 50h13v8H42zM44 58h9v12h-9z" /><path d="M63 50h13v8H63zM65 58h9v12h-9z" />
      </g>

      {/* Bar at the far left; its open end leads around to the bathrooms. */}
      <path className="social-venue-bar" d="M37 106h59v15H37zM37 124h48v9H37z" />
      <path className="social-venue-bar-detail" d="M44 109v8m12-8v8m12-8v8m12-8v8m12-8v8" />
      <path className="social-venue-route" d="M110 176V98H95V78" />
      <path className="social-venue-route-arrow" d="m91 84 4-7 4 7" />

      {/* Dining tables start beyond the billiard table. */}
      <g className="social-venue-table">
        <rect x="77" y="187" width="42" height="25" rx="3" /><path d="M98 187v25m-27-19v13m52-13v13" />
        <rect x="133" y="187" width="42" height="25" rx="3" /><path d="M154 187v25m-27-19v13m52-13v13" />
        <rect x="77" y="258" width="42" height="25" rx="3" /><path d="M98 258v25m-27-19v13m52-13v13" />
        <rect x="133" y="258" width="42" height="25" rx="3" /><path d="M154 258v25m-27-19v13m52-13v13" />
      </g>

      {/* Billiard table just inside, with its long axis pointing into the room. */}
      <g className="social-venue-pool">
        <rect x="92" y="322" width="56" height="104" rx="7" />
        <rect x="98" y="329" width="44" height="90" rx="4" />
        <circle cx="103" cy="334" r="3" /><circle cx="137" cy="334" r="3" />
        <circle cx="103" cy="414" r="3" /><circle cx="137" cy="414" r="3" />
        <circle cx="120" cy="372" r="2.5" />
      </g>

      {/* Entrance area: foosball on the left and a wall-side table on the right. */}
      <g className="social-venue-foosball">
        <rect x="43" y="438" width="56" height="25" rx="4" />
        <path d="M54 438v25m12-25v25m12-25v25m12-25v25M43 446h56m-56 9h56" />
        <circle cx="71" cy="450" r="2" />
      </g>
      <g className="social-venue-table"><rect x="160" y="439" width="40" height="27" rx="3" /><path d="M180 439v27m-26-20v13m52-13v13" /></g>
    </g>

    {zones.map(zone => <ZoneMarker key={zone} zone={zone} people={people} onSelect={onSelect} onSelectZone={onSelectZone} lang={lang} />)}
  </>;
}

export default function SocialVenueMap({ people = [], onSelect, onSelectZone, lang = 'es', compact = false }) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const suppressClick = useRef(false);

  if (compact) return <svg className="social-venue-drawing" viewBox="0 0 240 590" aria-hidden="true"><VenueDrawing lang={lang} /></svg>;

  const viewWidth = MAP_BOUNDS.width / zoom;
  const viewHeight = MAP_BOUNDS.height / zoom;
  const minX = (MAP_BOUNDS.width - viewWidth) / 2;
  const minY = (MAP_BOUNDS.height - viewHeight) / 2;
  const viewBox = `${Math.max(0, Math.min(MAP_BOUNDS.width - viewWidth, minX - offset.x))} ${Math.max(0, Math.min(MAP_BOUNDS.height - viewHeight, minY - offset.y))} ${viewWidth} ${viewHeight}`;

  const onPointerDown = event => {
    if (!event.isPrimary) return;
    suppressClick.current = false;
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const onPointerMove = event => {
    const start = dragRef.current;
    if (zoom === 1 || !start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!suppressClick.current && Math.hypot(dx, dy) < 6) return;
    suppressClick.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const scale = event.currentTarget.getScreenCTM().a;
    const bound = (n, limit) => Math.max(-limit, Math.min(limit, n));
    setOffset(value => ({
      x: bound(value.x + dx / scale, minX),
      y: bound(value.y + dy / scale, minY),
    }));
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const onPointerUp = event => {
    if (dragRef.current?.id !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const zoomBy = delta => setZoom(value => Math.max(1, Math.min(2.4, Number((value + delta).toFixed(2)))));
  const reset = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };

  return <div className="social-venue-map">
    <svg className="social-venue-viewport" role="group" viewBox={viewBox} aria-label={lang === 'en' ? 'Interactive venue plan' : 'Plano interactivo del local'} onClickCapture={event => { if (suppressClick.current && event.detail) event.stopPropagation(); }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <VenueDrawing lang={lang} people={people} onSelect={onSelect} onSelectZone={onSelectZone} />
    </svg>
    <div className="social-venue-controls" aria-label={lang === 'en' ? 'Map controls' : 'Controles del mapa'}>
      <button type="button" onClick={() => zoomBy(.25)} aria-label={lang === 'en' ? 'Zoom in' : 'Acercar'} title={lang === 'en' ? 'Zoom in' : 'Acercar'}><Plus size={16} /></button>
      <button type="button" onClick={() => zoomBy(-.25)} aria-label={lang === 'en' ? 'Zoom out' : 'Alejar'} title={lang === 'en' ? 'Zoom out' : 'Alejar'}><Minus size={16} /></button>
      <button type="button" onClick={reset} aria-label={lang === 'en' ? 'Reset map view' : 'Centrar plano'} title={lang === 'en' ? 'Reset map view' : 'Centrar plano'}><LocateFixed size={16} /></button>
    </div>
  </div>;
}
