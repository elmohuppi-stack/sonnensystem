import { useState, useEffect, useRef, useCallback } from 'react';

interface PlanetData {
  name: string;
  nameDE: string;
  radius: number; // display radius in px
  orbitRadius: number; // orbit radius in px
  color: string;
  speed: number; // radians per frame
  realDiameter: string; // km
  realDistance: string; // million km
  orbitalPeriod: string;
  description: string;
  angle: number;
  ringColor?: string;
}

const initialPlanets: PlanetData[] = [
  {
    name: 'Mercury',
    nameDE: 'Merkur',
    radius: 4,
    orbitRadius: 60,
    color: '#b5b5b5',
    speed: 0.04,
    realDiameter: '4.879 km',
    realDistance: '57,9 Mio. km',
    orbitalPeriod: '88 Tage',
    description: 'Der kleinste Planet und der sonnennächste. Er hat keine Atmosphäre und extreme Temperaturschwankungen.',
    angle: Math.random() * Math.PI * 2,
  },
  {
    name: 'Venus',
    nameDE: 'Venus',
    radius: 7,
    orbitRadius: 95,
    color: '#e8cda0',
    speed: 0.015,
    realDiameter: '12.104 km',
    realDistance: '108,2 Mio. km',
    orbitalPeriod: '225 Tage',
    description: 'Der heißeste Planet mit einer dichten Atmosphäre aus CO₂. Oberflächentemperaturen erreichen 460°C.',
    angle: Math.random() * Math.PI * 2,
  },
  {
    name: 'Earth',
    nameDE: 'Erde',
    radius: 8,
    orbitRadius: 135,
    color: '#4fa4e8',
    speed: 0.01,
    realDiameter: '12.756 km',
    realDistance: '149,6 Mio. km',
    orbitalPeriod: '365,25 Tage',
    description: 'Unser Heimatplanet. Der einzige bekannte Planet mit flüssigem Wasser und Leben.',
    angle: Math.random() * Math.PI * 2,
  },
  {
    name: 'Mars',
    nameDE: 'Mars',
    radius: 6,
    orbitRadius: 175,
    color: '#e07040',
    speed: 0.008,
    realDiameter: '6.792 km',
    realDistance: '227,9 Mio. km',
    orbitalPeriod: '687 Tage',
    description: 'Der "Rote Planet" mit der höchsten Erhebung im Sonnensystem – dem Olympus Mons.',
    angle: Math.random() * Math.PI * 2,
  },
  {
    name: 'Jupiter',
    nameDE: 'Jupiter',
    radius: 18,
    orbitRadius: 240,
    color: '#c8a060',
    speed: 0.004,
    realDiameter: '142.984 km',
    realDistance: '778,6 Mio. km',
    orbitalPeriod: '11,86 Jahre',
    description: 'Der größte Planet. Sein Großer Roter Fleck ist ein Sturm, der seit über 300 Jahren tobt.',
    angle: Math.random() * Math.PI * 2,
  },
  {
    name: 'Saturn',
    nameDE: 'Saturn',
    radius: 15,
    orbitRadius: 310,
    color: '#e8d088',
    speed: 0.003,
    realDiameter: '120.536 km',
    realDistance: '1.433,5 Mio. km',
    orbitalPeriod: '29,46 Jahre',
    description: 'Bekannt für sein beeindruckendes Ringsystem aus Eis und Gestein.',
    angle: Math.random() * Math.PI * 2,
    ringColor: '#d4b86a',
  },
  {
    name: 'Uranus',
    nameDE: 'Uranus',
    radius: 11,
    orbitRadius: 370,
    color: '#7de0e0',
    speed: 0.002,
    realDiameter: '51.118 km',
    realDistance: '2.872,5 Mio. km',
    orbitalPeriod: '84,01 Jahre',
    description: 'Ein Eisriese, der auf der Seite rotiert. Seine Achsneigung beträgt 98°.',
    angle: Math.random() * Math.PI * 2,
  },
  {
    name: 'Neptune',
    nameDE: 'Neptun',
    radius: 10,
    orbitRadius: 420,
    color: '#4060e0',
    speed: 0.001,
    realDiameter: '49.528 km',
    realDistance: '4.495,1 Mio. km',
    orbitalPeriod: '164,8 Jahre',
    description: 'Der äußerste Planet mit den stärksten Winden im Sonnensystem – bis zu 2.100 km/h.',
    angle: Math.random() * Math.PI * 2,
  },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const planetsRef = useRef<PlanetData[]>(JSON.parse(JSON.stringify(initialPlanets)));
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const isPlayingRef = useRef(true);
  const speedRef = useRef(1);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const drawSun = useCallback((ctx: CanvasRenderingContext2D, cx: number, cy: number) => {
    // Sun glow
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 45);
    gradient.addColorStop(0, '#fff7a0');
    gradient.addColorStop(0.3, '#ffdd44');
    gradient.addColorStop(0.7, '#ff9900');
    gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.beginPath();
    ctx.arc(cx, cy, 45, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Sun core
    const coreGradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 25);
    coreGradient.addColorStop(0, '#ffffff');
    coreGradient.addColorStop(0.5, '#ffee55');
    coreGradient.addColorStop(1, '#ffaa00');
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fillStyle = coreGradient;
    ctx.fill();
  }, []);

  const drawPlanet = useCallback((ctx: CanvasRenderingContext2D, planet: PlanetData, cx: number, cy: number, isHovered: boolean) => {
    const x = cx + Math.cos(planet.angle) * planet.orbitRadius;
    const y = cy + Math.sin(planet.angle) * planet.orbitRadius;

    // Planet glow when hovered
    if (isHovered) {
      ctx.beginPath();
      ctx.arc(x, y, planet.radius + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fill();
    }

    // Saturn's ring
    if (planet.ringColor) {
      ctx.beginPath();
      ctx.ellipse(x, y, planet.radius + 10, (planet.radius + 10) * 0.3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = planet.ringColor;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Planet body
    const planetGradient = ctx.createRadialGradient(x - planet.radius * 0.3, y - planet.radius * 0.3, 0, x, y, planet.radius);
    planetGradient.addColorStop(0, lightenColor(planet.color, 40));
    planetGradient.addColorStop(1, planet.color);
    ctx.beginPath();
    ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
    ctx.fillStyle = planetGradient;
    ctx.fill();

    // Planet name label
    if (isHovered) {
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(planet.nameDE, x, y - planet.radius - 10);
    }
  }, []);

  const drawOrbit = useCallback((ctx: CanvasRenderingContext2D, orbitRadius: number, cx: number, cy: number, isHovered: boolean) => {
    ctx.beginPath();
    ctx.arc(cx, cy, orbitRadius, 0, Math.PI * 2);
    ctx.strokeStyle = isHovered ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = isHovered ? 1.5 : 1;
    ctx.setLineDash(isHovered ? [] : [4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }, []);

  const drawStars = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number, stars: { x: number; y: number; size: number; opacity: number }[]) => {
    stars.forEach((star) => {
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
      ctx.fill();
    });
  }, []);

  const starsRef = useRef<{ x: number; y: number; size: number; opacity: number }[]>(
    Array.from({ length: 200 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.7 + 0.3,
    }))
  );

  const getPlanetAtPosition = useCallback((mouseX: number, mouseY: number, cx: number, cy: number): PlanetData | null => {
    const planets = planetsRef.current;
    for (let i = planets.length - 1; i >= 0; i--) {
      const planet = planets[i];
      const px = cx + Math.cos(planet.angle) * planet.orbitRadius;
      const py = cy + Math.sin(planet.angle) * planet.orbitRadius;
      const dist = Math.sqrt((mouseX - px) ** 2 + (mouseY - py) ** 2);
      if (dist <= planet.radius + 8) {
        return planet;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (container) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;

      // Clear
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, width, height);

      // Stars
      drawStars(ctx, width, height, starsRef.current);

      // Orbits
      planetsRef.current.forEach((planet) => {
        drawOrbit(ctx, planet.orbitRadius, cx, cy, hoveredPlanet === planet.name);
      });

      // Sun
      drawSun(ctx, cx, cy);

      // Planets
      planetsRef.current.forEach((planet) => {
        drawPlanet(ctx, planet, cx, cy, hoveredPlanet === planet.name);
      });

      // Update positions
      if (isPlayingRef.current) {
        planetsRef.current.forEach((planet) => {
          planet.angle += planet.speed * speedRef.current;
        });
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationRef.current);
    };
  }, [drawSun, drawPlanet, drawOrbit, drawStars, hoveredPlanet]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const planet = getPlanetAtPosition(mouseX, mouseY, cx, cy);
    if (planet) {
      setSelectedPlanet({ ...planet });
    } else {
      setSelectedPlanet(null);
    }
  }, [getPlanetAtPosition]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const planet = getPlanetAtPosition(mouseX, mouseY, cx, cy);
    if (planet) {
      setHoveredPlanet(planet.name);
      canvas.style.cursor = 'pointer';
    } else {
      setHoveredPlanet(null);
      canvas.style.cursor = 'default';
    }
  }, [getPlanetAtPosition]);

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white flex flex-col overflow-hidden">
      {/* Header */}
      <header className="text-center py-4 px-4 bg-gradient-to-b from-[#0f0f2e] to-transparent relative z-10">
        <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-yellow-300 via-orange-300 to-blue-400 bg-clip-text text-transparent">
          🌌 Interaktives Sonnensystem
        </h1>
        <p className="text-sm text-gray-400 mt-1">Klicke auf einen Planeten, um mehr zu erfahren</p>
      </header>

      {/* Main content */}
      <div className="flex-1 relative">
        {/* Canvas */}
        <div className="absolute inset-0">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            className="w-full h-full"
          />
        </div>

        {/* Controls */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/60 backdrop-blur-md rounded-full px-5 py-3 border border-white/10 z-10">
          {/* Play/Pause */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            title={isPlaying ? 'Pause' : 'Wiedergabe'}
          >
            {isPlaying ? (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          {/* Speed control */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Geschwindigkeit:</span>
            <input
              type="range"
              min="0.1"
              max="5"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-24 h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-400 [&::-webkit-slider-thumb]:cursor-pointer"
            />
            <span className="text-xs text-blue-300 font-mono w-8">{speed.toFixed(1)}x</span>
          </div>

          {/* Speed presets */}
          <div className="flex gap-1">
            {[0.5, 1, 2, 5].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 text-xs rounded-md transition-colors ${
                  Math.abs(speed - s) < 0.05
                    ? 'bg-blue-500/40 text-blue-200'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Planet Info Panel */}
        {selectedPlanet && (
          <div className="absolute top-4 right-4 w-80 bg-black/70 backdrop-blur-xl rounded-2xl border border-white/10 p-5 z-10 animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full shadow-lg"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${lightenColor(selectedPlanet.color, 40)}, ${selectedPlanet.color})`,
                  }}
                />
                <div>
                  <h2 className="text-xl font-bold">{selectedPlanet.nameDE}</h2>
                  <p className="text-xs text-gray-400">{selectedPlanet.name}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPlanet(null)}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-gray-300 mb-4 leading-relaxed">{selectedPlanet.description}</p>

            <div className="space-y-2">
              <InfoRow icon="📏" label="Durchmesser" value={selectedPlanet.realDiameter} />
              <InfoRow icon="☀️" label="Entfernung zur Sonne" value={selectedPlanet.realDistance} />
              <InfoRow icon="🔄" label="Umlaufzeit" value={selectedPlanet.orbitalPeriod} />
            </div>
          </div>
        )}

        {/* Planet list (left side) */}
        <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md rounded-xl border border-white/10 p-3 z-10 hidden md:block">
          <h3 className="text-xs text-gray-400 uppercase tracking-wider mb-2 px-1">Planeten</h3>
          <div className="space-y-1">
            {planetsRef.current.map((planet) => (
              <button
                key={planet.name}
                onClick={() => setSelectedPlanet({ ...planet })}
                className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-left text-sm transition-colors ${
                  selectedPlanet?.name === planet.name
                    ? 'bg-white/15 text-white'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: planet.color }}
                />
                <span>{planet.nameDE}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-2">
      <span className="text-base">{icon}</span>
      <div className="flex-1">
        <div className="text-xs text-gray-400">{label}</div>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  );
}

function lightenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0x00ff) + amount);
  const b = Math.min(255, (num & 0x0000ff) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
