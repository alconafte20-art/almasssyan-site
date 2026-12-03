import { site } from '@/content/site';

/**
 * Геометрия схемы доставки: азимутальная проекция с центром в Хоргосе.
 * Считается на сервере (при сборке) и передаётся в клиентский компонент готовыми числами.
 */

const R = 6371;
const rad = (d: number) => (d * Math.PI) / 180;
const round = (n: number) => Math.round(n * 10) / 10;

export const RADAR_SIZE = 460; // радиус схемы в единицах viewBox
const MAX_KM = 9400;
/** степенная шкала: ближние страны не слипаются в центре */
const scale = (km: number) => Math.pow(km / MAX_KM, 0.6) * RADAR_SIZE;

function geo(lat: number, lon: number) {
  const origin = site.place.coords;
  const φ1 = rad(origin.lat);
  const φ2 = rad(lat);
  const Δλ = rad(lon - origin.lon);
  const a = Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const distance = 2 * R * Math.asin(Math.sqrt(a));
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI; // 0 = север, по часовой
  return { distance, bearing: (bearing + 360) % 360 };
}

export type RadarPoint = {
  code: string;
  name: string;
  city: string;
  km: number;
  bearing: number;
  x: number;
  y: number;
};

export function radarPoints(): RadarPoint[] {
  return site.countries.map((c) => {
    const { distance, bearing } = geo(c.lat, c.lon);
    const r = scale(distance);
    const a = rad(bearing - 90);
    return {
      code: c.code,
      name: c.name,
      city: c.city,
      km: Math.round(distance / 10) * 10,
      bearing: round(bearing),
      x: round(Math.cos(a) * r),
      y: round(Math.sin(a) * r),
    };
  });
}

export function radarRings() {
  return [500, 1500, 3000, 5000, 8000].map((km) => ({ km, r: round(scale(km)) }));
}

/** сектор луча радара */
export function radarSweepPath() {
  const a = rad(-28);
  return `M0 0L${RADAR_SIZE} 0A${RADAR_SIZE} ${RADAR_SIZE} 0 0 0 ${round(RADAR_SIZE * Math.cos(a))} ${round(RADAR_SIZE * Math.sin(a))}Z`;
}
