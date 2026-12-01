import '@pf/shell/styles.css';
import { createHub } from '@pf/hub';
import { modules } from './registry.generated';
import { version } from '../../../package.json';

/** Offline use: a service worker where the browser allows one (not in automated checks). */
const offline = 'serviceWorker' in navigator && window.isSecureContext && !navigator.webdriver;
if (offline) void navigator.serviceWorker.register('./sw.js').catch((e: unknown) => console.warn('Offline use is not available:', e));

function saveForOffline(button: HTMLButtonElement) {
  const label = button.textContent;
  void navigator.serviceWorker.ready.then((reg) => {
    const channel = new MessageChannel();
    button.disabled = true;
    channel.port1.onmessage = (e: MessageEvent<{ done?: number; total?: number; finished?: boolean; error?: string }>) => {
      const m = e.data;
      if (m.error) {
        button.textContent = 'Could not save everything; try again online';
        button.disabled = false;
      } else if (m.finished) button.textContent = 'Every generator works offline';
      else button.textContent = `Saving for offline use… ${Math.round(((m.done ?? 0) / (m.total || 1)) * 100)} %`;
    };
    reg.active?.postMessage({ type: 'cache-all' }, [channel.port2]);
    if (!reg.active) {
      button.textContent = label;
      button.disabled = false;
    }
  });
}

const hub = createHub(document.getElementById('app')!, {
  title: 'Print Factory',
  tagline: 'Parametric generators for 3D printing and laser cutting. Everything runs on this device.',
  modules,
  version,
  links: [{ label: 'Source', href: 'https://github.com/DrFlGd/Print-Factory' }],
  actions: offline ? [{ label: 'Save every generator for offline use', run: saveForOffline }] : [],
});

// The browser check drives the app through this.
(window as unknown as { __pf: typeof hub }).__pf = hub;
