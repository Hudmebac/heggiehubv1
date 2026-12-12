'use client';

import { useEffect, useRef } from 'react';
import { officeRooms } from '@/data/projects';

const ROOM_W = 156;
const ROOM_H = 96;
const LEFT_COLS = [30, 196, 362];
const RIGHT_COLS = [574, 740, 906];
const ROWS = [30, 174, 318, 462];
const CENTRE_X = 546;

type Route = {
  points: [number, number][];
  speed: number;
  offset: number;
  palette: { shirt: string; skin: string; hair: string; trousers: string };
};

const ROUTES: Route[] = [
  {
    points: [
      [40, 150],
      [1070, 150],
    ],
    speed: 62,
    offset: 0,
    palette: { shirt: '#ffc857', skin: '#f3c9a2', hair: '#2b1b12', trousers: '#2f5d8a' },
  },
  {
    points: [
      [CENTRE_X, 60],
      [CENTRE_X, 610],
      [1050, 610],
    ],
    speed: 48,
    offset: 210,
    palette: { shirt: '#ef476f', skin: '#e8b48c', hair: '#3a2418', trousers: '#20364f' },
  },
  {
    points: [
      [1070, 294],
      [40, 294],
    ],
    speed: 54,
    offset: 120,
    palette: { shirt: '#4fd1ff', skin: '#f3c9a2', hair: '#1d2b36', trousers: '#4b3f72' },
  },
  {
    points: [
      [40, 438],
      [1070, 438],
      [1070, 300],
    ],
    speed: 44,
    offset: 330,
    palette: { shirt: '#8ee36b', skin: '#d9a273', hair: '#241a12', trousers: '#33475b' },
  },
];

type Slot = { x: number; y: number };

const SLOTS: Slot[] = ROWS.flatMap((y) => [...LEFT_COLS, ...RIGHT_COLS].map((x) => ({ x, y })));

function Sprite({ palette }: { palette: Route['palette'] }) {
  return (
    <g>
      <rect x={-4} y={-17} width={8} height={4} fill={palette.hair} />
      <rect x={-3} y={-14} width={6} height={4} fill={palette.skin} />
      <rect x={-4} y={-10} width={8} height={7} fill={palette.shirt} />
      <rect x={-6} y={-10} width={2} height={5} fill={palette.shirt} />
      <rect x={4} y={-10} width={2} height={5} fill={palette.shirt} />
      <rect x={-3} y={-3} width={2} height={3} fill={palette.trousers} />
      <rect x={1} y={-3} width={2} height={3} fill={palette.trousers} />
    </g>
  );
}

export function OfficeBlueprint() {
  const spriteRefs = useRef<Array<SVGGElement | null>>([]);

  useEffect(() => {
    const shapes = ROUTES.map((route) => {
      const segments: { x0: number; y0: number; x1: number; y1: number; len: number }[] = [];
      let total = 0;
      for (let i = 0; i < route.points.length - 1; i++) {
        const [x0, y0] = route.points[i];
        const [x1, y1] = route.points[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0);
        segments.push({ x0, y0, x1, y1, len });
        total += len;
      }
      return { segments, total };
    });

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const place = (index: number, travelled: number) => {
      const el = spriteRefs.current[index];
      if (!el) return;
      const route = ROUTES[index];
      const { segments, total } = shapes[index];
      const cycle = total * 2 || 1;
      const p = ((travelled % cycle) + cycle) % cycle;
      const distance = p <= total ? p : cycle - p;
      const direction = p <= total ? 1 : -1;

      let walked = 0;
      let x = route.points[0][0];
      let y = route.points[0][1];
      for (const segment of segments) {
        if (distance <= walked + segment.len || segment === segments[segments.length - 1]) {
          const t = segment.len === 0 ? 0 : Math.min(1, (distance - walked) / segment.len);
          x = segment.x0 + (segment.x1 - segment.x0) * t;
          y = segment.y0 + (segment.y1 - segment.y0) * t;
          break;
        }
        walked += segment.len;
      }

      const bob = Math.sin(travelled / 14) > 0 ? -1 : 0;
      el.setAttribute('transform', `translate(${x.toFixed(2)} ${(y + bob).toFixed(2)}) scale(${direction} 1)`);
    };

    if (reduced) {
      ROUTES.forEach((route, index) => place(index, route.offset));
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      ROUTES.forEach((route, index) => place(index, route.offset + elapsed * route.speed));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const rooms: (typeof officeRooms[number] | null)[] = [...officeRooms];
  while (rooms.length < SLOTS.length) rooms.push(null);

  return (
    <section id="office" className="scroll-mt-20 border-b bg-muted/30 section-padding">
      <div className="container mx-auto">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl">The office</h2>
          <p className="mt-3 text-muted-foreground">
            Every room is one of my projects. The little people walk the corridors between them.
            Click a room to open that project.
          </p>
        </div>

        <div className="mt-8 overflow-x-auto rounded-lg border bg-[#081827] p-2 shadow-inner">
          <svg
            viewBox="0 0 1120 700"
            role="img"
            aria-label="Floor plan of an office where each room is a project"
            className="mx-auto block h-auto w-full min-w-[900px]"
          >
            <defs>
              <pattern id="bp-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1c3d55" strokeWidth="1" />
              </pattern>
            </defs>

            <rect x={0} y={0} width={1120} height={700} fill="#081827" />
            <rect x={0} y={0} width={1120} height={700} fill="url(#bp-grid)" opacity={0.75} />

            {/* outer wall */}
            <rect x={10} y={10} width={1100} height={680} fill="none" stroke="#5ad1ff" strokeOpacity={0.75} strokeWidth={3} />
            <rect x={18} y={18} width={1084} height={664} fill="none" stroke="#5ad1ff" strokeOpacity={0.18} strokeWidth={1} />

            {/* corridor guide lines */}
            {[150, 294, 438, 610].map((y) => (
              <line
                key={y}
                x1={26}
                y1={y}
                x2={1094}
                y2={y}
                stroke="#2c6a8f"
                strokeOpacity={0.45}
                strokeWidth={1.5}
                strokeDasharray="8 8"
              />
            ))}
            <line
              x1={CENTRE_X}
              y1={54}
              x2={CENTRE_X}
              y2={646}
              stroke="#2c6a8f"
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeDasharray="8 8"
            />

            {SLOTS.map((slot, index) => {
              const project = rooms[index];
              const { x, y } = slot;
              const name = project ? project.room || project.title : 'Storage';
              const sub = project ? project.kind || 'Project' : 'No access';

              const room = (
                <g key={`${x}-${y}`} className="blueprint-room">
                  <rect
                    x={x}
                    y={y}
                    width={ROOM_W}
                    height={ROOM_H}
                    rx={2}
                    className="room-fill"
                    stroke="#5ad1ff"
                    strokeOpacity={0.6}
                    strokeWidth={1.5}
                  />
                  {/* window on the top wall */}
                  <line x1={x + 24} y1={y} x2={x + 64} y2={y} stroke="#081827" strokeWidth={4} />
                  <line x1={x + 24} y1={y - 2} x2={x + 64} y2={y - 2} stroke="#5ad1ff" strokeOpacity={0.35} strokeWidth={1} />
                  {/* door on the bottom wall, with a swing */}
                  <line x1={x + ROOM_W / 2 - 16} y1={y + ROOM_H} x2={x + ROOM_W / 2 + 16} y2={y + ROOM_H} stroke="#081827" strokeWidth={4} />
                  <path
                    d={`M ${x + ROOM_W / 2 - 16} ${y + ROOM_H} a 16 16 0 0 1 32 0`}
                    fill="none"
                    stroke="#5ad1ff"
                    strokeOpacity={0.3}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={x + ROOM_W / 2}
                    y={y + 44}
                    textAnchor="middle"
                    fill="#d7efff"
                    fontSize={13}
                    fontWeight={600}
                    letterSpacing={0.5}
                  >
                    {name}
                  </text>
                  <text
                    x={x + ROOM_W / 2}
                    y={y + 62}
                    textAnchor="middle"
                    fill="#6ea9c9"
                    fontSize={10}
                    letterSpacing={1.2}
                  >
                    {sub.toUpperCase()}
                  </text>
                  {/* tiny desk */}
                  <rect x={x + ROOM_W / 2 - 22} y={y + 72} width={44} height={3} fill="#2c6a8f" />
                  <rect x={x + ROOM_W / 2 - 17} y={y + 75} width={3} height={6} fill="#2c6a8f" />
                  <rect x={x + ROOM_W / 2 + 14} y={y + 75} width={3} height={6} fill="#2c6a8f" />
                </g>
              );

              if (!project || !project.liveUrl) return room;

              return (
                <a
                  key={`${x}-${y}`}
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${project.title}: open the live site`}
                >
                  <title>{`${project.title} — ${project.tagline || project.description}`}</title>
                  {room}
                </a>
              );
            })}

            {/* walking staff */}
            {ROUTES.map((route, index) => (
              <g
                key={index}
                ref={(el) => {
                  spriteRefs.current[index] = el;
                }}
              >
                <g transform="scale(1.6)">
                  <Sprite palette={route.palette} />
                </g>
              </g>
            ))}

            {/* title block */}
            <g>
              <rect x={24} y={636} width={320} height={44} fill="#081827" stroke="#5ad1ff" strokeOpacity={0.5} />
              <text x={38} y={654} fill="#d7efff" fontSize={11} letterSpacing={1.5}>HEGGIEHUB · FLOOR PLAN 01</text>
              <text x={38} y={670} fill="#6ea9c9" fontSize={10} letterSpacing={1}>{`${officeRooms.length} ROOMS · 4 STAFF ON SHIFT`}</text>
            </g>
          </svg>
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground md:hidden">
          Swipe the plan sideways to see every room.
        </p>
      </div>
    </section>
  );
}
