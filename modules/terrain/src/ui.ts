/**
 * The Route panel (a GPX file, parsed here and kept as its points) and the Heightmap panel
 * (a greyscale picture). Each shows only for the products that use it.
 */
import type { ModuleUI, PickedFile } from '@pf/core';
import { decodePicked, h, icon } from '@pf/shell';
import type { PhotoInput } from './heightmap';
import { photoFromRgba } from './heightmap';
import type { RouteInput } from './route';
import { distanceLabel, parseGpx, stats } from './route';

const IMAGE_FILE = /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i;
const GPX_FILE = /\.gpx$/i;

export function ui(api: ModuleUI): () => void {
  const routeBody = api.panel({ title: 'Route', id: 'terrain-route' });
  const routeCaption = h('p', { class: 'pf-muted' });
  const chooseRoute = h('button', { type: 'button', class: 'pf-btn pf-btn-primary', onclick: () => void pickRoute() }, icon('upload', 16), 'Choose GPX file…');
  const removeRoute = h('button', { type: 'button', class: 'pf-btn', onclick: () => api.setInput('route', undefined) }, 'Use the sample');
  routeBody.append(routeCaption, h('div', { class: 'pf-image-actions' }, chooseRoute, removeRoute), h('p', { class: 'pf-muted' }, 'Export the GPX file of an activity from Strava, Garmin Connect, Komoot or your watch app.'));

  const mapBody = api.panel({ title: 'Heightmap', id: 'terrain-heightmap' });
  const mapCaption = h('p', { class: 'pf-muted' });
  const chooseMap = h('button', { type: 'button', class: 'pf-btn pf-btn-primary', onclick: () => void pickMap() }, icon('upload', 16), 'Choose heightmap…');
  const removeMap = h('button', { type: 'button', class: 'pf-btn', onclick: () => api.setInput('heightmap', undefined) }, 'Use the sample');
  mapBody.append(mapCaption, h('div', { class: 'pf-image-actions' }, chooseMap, removeMap), h('p', { class: 'pf-muted' }, 'A greyscale picture where white is high, such as a PNG heightmap exported from a terrain map site.'));

  async function loadRoute(f: PickedFile) {
    const { name, points } = parseGpx(new TextDecoder().decode(f.bytes));
    if (points.length < 2) {
      api.toast(`${f.name} has no track or route points.`, 'error');
      return;
    }
    api.setInput('route', { name: name || f.name.replace(GPX_FILE, ''), points } satisfies RouteInput);
  }
  async function loadMap(f: PickedFile) {
    try {
      const r = await decodePicked(f, 800);
      api.setInput('heightmap', photoFromRgba(f.name, r.width, r.height, r.data));
    } catch (e) {
      api.toast(`Could not read ${f.name}: ${(e as Error).message}`, 'error');
    }
  }
  async function pickRoute() {
    const f = await api.host.openFile('.gpx,application/gpx+xml');
    if (f) await loadRoute(f);
  }
  async function pickMap() {
    const f = await api.host.openFile('image/png,image/jpeg,image/webp,image/tiff,.tif,.tiff');
    if (f) await loadMap(f);
  }

  function render() {
    const product = api.values().product;
    for (const [id, on] of [['terrain-route', product !== 'terrain'], ['terrain-heightmap', product === 'terrain']] as const) {
      const el = document.querySelector<HTMLElement>(`.pf-module-panel[data-panel="${id}"]`);
      if (el) el.hidden = !on;
    }
    const r = api.getInput<RouteInput>('route');
    removeRoute.toggleAttribute('disabled', !r);
    routeCaption.textContent = r ? `${r.name}: ${distanceLabel(stats(r.points).length, 'km')}, ${r.points.length.toLocaleString('en-GB')} points.` : 'A sample loop. Choose a GPX file to make it yours.';
    const m = api.getInput<PhotoInput>('heightmap');
    removeMap.toggleAttribute('disabled', !m);
    mapCaption.textContent = m ? `${m.name}: ${m.width} × ${m.height} px.` : 'Sample hills. Choose a heightmap to make it yours.';
  }
  const offDrop = api.onDrop((f) => {
    if (GPX_FILE.test(f.name)) void loadRoute(f);
    else if (/^image\//.test(f.type) || IMAGE_FILE.test(f.name)) void loadMap(f);
  });
  const offValues = api.onValues(render);
  const offResult = api.onResult(render);
  render();
  return () => {
    offDrop();
    offValues();
    offResult();
  };
}
