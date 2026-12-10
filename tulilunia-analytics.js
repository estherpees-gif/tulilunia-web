/* Tulilunia: GA4 is opt-in. Never reads mic/audio, student data, or URL parameters. */
(() => {
  'use strict';
  if (window.TuliluniaAnalytics) return;
  const KEY = 'tulilunia_analytics_consent';
  const ID = 'G-H4CRM5G18B';
  const DISABLE = 'ga-disable-' + ID;
  const here = location.pathname === '/index.html' ? '/' : location.pathname;
  const ROOT = 'https://tulilunia.com';
  const production = ['tulilunia.com','www.tulilunia.com'].includes(location.hostname);
  const choiceFromStorage = () => {
    try { return localStorage.getItem(KEY); } catch { return null; }
  };
  let choice = choiceFromStorage();
  let configured = false;
  let pageSent = false;
  let settings;
  const canMeasure = () => production && choice === 'accepted' && !window[DISABLE];
  window[DISABLE] = true;

  const cookieClear = () => {
    try {
      for (const raw of document.cookie.split(';')) {
        const name = raw.split('=')[0].trim();
        if (!/^_ga(?:_[A-Z0-9]+)?$/i.test(name)) continue;
        document.cookie = name + '=; Path=/; Max-Age=0; Secure; SameSite=Lax';
        document.cookie = name + '=; Path=/; Domain=tulilunia.com; Max-Age=0; Secure; SameSite=Lax';
      }
    } catch { /* Optional functionality cannot break the page. */ }
  };
  const cleanReferrer = () => {
    try {
      if (!document.referrer) return '';
      const u = new URL(document.referrer);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      return u.origin + '/';
    } catch { return ''; }
  };
  const context = () => ({ page_location: ROOT + here, page_referrer: cleanReferrer() });
  const enable = () => {
    if (!production) return;
    window[DISABLE] = false;
    if (!configured) {
      configured = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', {
        analytics_storage: 'granted', ad_storage: 'denied',
        ad_user_data: 'denied', ad_personalization: 'denied'
      });
      window.gtag('js', new Date());
      window.gtag('config', ID, {
        ...context(), send_page_view: false, allow_google_signals: false,
        allow_ad_personalization_signals: false
      });
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
      document.head.appendChild(script);
    }
    if (!pageSent) {
      pageSent = true;
      const qs = new URLSearchParams(location.search || '');
      const content = qs.get('utm_content');
      const campaign = qs.get('utm_source') === 'pinterest' && qs.get('utm_medium') === 'social' && qs.get('utm_campaign') === 'poema_croqueta' && ['ficha','video'].includes(content)
        ? { campaign_source:'pinterest',campaign_medium:'social',campaign_name:'poema_croqueta',campaign_content:content } : {};
      window.gtag('event', 'page_view', { ...context(), ...campaign, send_to: ID });
    }
  };
  const disable = () => {
    window[DISABLE] = true;
    cookieClear();
  };
  const push = (name, data) => {
    if (!canMeasure() || !configured || typeof window.gtag !== 'function') return;
    try { window.gtag('event', name, { ...context(), ...data, send_to: ID }); } catch { /* No effect on interaction. */ }
  };
  window.TuliluniaAnalytics = Object.freeze({
    ruidometroStarted() {
      if (here === '/ruidometro.html') push('ruidometro_start', {});
    }
  });

  // Aggregate only. Never send link titles, selectors, query strings, IDs or PDF filenames.
  const downloads = new Set([location.hostname, 'tulilunia.com', 'tulilunia-recursos-familias.estherpees.chatgpt.site']);
  const matchesHost = (host, base) => host === base || host.endsWith('.' + base);
  const publicResources = new Map([
    ['/manualidades-en-casa.html','manualidades_en_casa'], ['/manualidades-navidad-tulilunia.pdf','manualidades_navidad_pdf'],
    ['/poema-croqueta-pagina-2.png','poema_croqueta'], ['/poema-croqueta.html','poema_croqueta'],
    ['/repaso-morfologia-guia-visual.pdf','guia_morfologia'],
    ['/repaso-detectives-sustantivos.pdf','detectives_sustantivos'],
    ['/cinco-sentidos.html','cinco_sentidos'], ['/partes-de-un-cuento.html','partes_cuento'],
    ['/partes-de-un-cuento.pdf','partes_cuento'],
    ['/esquema-lengua-unidad-1.html','lengua_unidad_1'], ['/esquema-lengua-unidad-1.pdf','lengua_unidad_1'],
    ['/01_DESCARGABLE_ESTELA.pdf','rutina_estela'], ['/02_DESCARGABLE_BRISA.pdf','respiro_brisa'],
    ['/03_DESCARGABLE_ARTURO.pdf','orden_arturo']
  ]);
  const publicVideos = new Map([
    ['m3yKaacz5Bc','estela_luces'], ['ii6JZ1MuSv0','arturo_dibujo'],
    ['4VxqbxjMvSY','parece_patata'], ['e1eV6ZhL2TE','halloween_tulilunia'],
    ['URObEAjBAmQ','calma_daniel'], ['MSLiT7bFGPg','calma_pablo'], ['i1rFXg268eI','calma_estela'],
    ['linSdVuXB-E','calma_arturo'], ['KH2p1sakAVc','calma_brisa']
  ]);
  function handleLink(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    if (!canMeasure()) return;
    const link = e.target?.closest?.('a[href]');
    if (!link) return;
    let u;
    try { u = new URL(link.href, location.href); } catch { return; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
    const from = /^\/(?:colegio|privado)(?:[\/.]|$)/i;
    if (from.test(here) || from.test(u.pathname)) return;
    const host = u.hostname;
    const pdf = /\.pdf$/i.test(u.pathname);
    if (downloads.has(host) && (pdf || link.hasAttribute('download'))) {
      const recurso = publicResources.get(u.pathname) || (here === '/cinco-sentidos.html' ? (/(?:ingl|english)/i.test(u.pathname) ? 'cinco_sentidos_ingles' : 'cinco_sentidos') : null);
      push('descarga_recurso', { tipo_recurso: pdf ? 'pdf' : 'archivo', ...(recurso ? { recurso } : {}) });
      return;
    }
    if (u.origin === location.origin) {
      const acceso = u.pathname === '/ruidometro.html' ? 'ruidometro' : publicResources.get(u.pathname) || (u.pathname === '/' ? ({'#cuento':'cuentos','#recursos':'recursos'})[u.hash] : null);
      if (acceso) push('acceso_publico', { acceso });
      return;
    }
    const allowed = [
      ['youtube.com','youtube'], ['youtu.be','youtube'], ['spotify.com','spotify'],
      ['apple.com','apple'], ['play.google.com','google_play'], ['kobo.com','kobo'], ['storytel.com','storytel'],
      ['canva.com','canva'], ['wordwall.net','wordwall'], ['liveworksheets.com','liveworksheets'],
      ['kahoot.com','kahoot'], ['pinterest.com','pinterest'], ['instagram.com','instagram'], ['tiktok.com','tiktok'], ['amazon.es','amazon']
    ];
    const destination = allowed.find(([domain]) => matchesHost(host, domain))?.[1];
    if (!destination) return;
    const hint = link.dataset.tlLink;
    const kind = ['cuento','cancion','recurso','red_social'].includes(hint)
      ? hint
      : link.closest('#cuento,#escucha') ? 'cuento'
      : link.closest('#canciones') ? 'cancion'
      : link.closest('#descargables,#tulilunia-en-clase') ? 'recurso'
      : link.closest('footer') ? 'red_social' : 'enlace';
    const contenido = destination === 'youtube' ? publicVideos.get(u.searchParams.get('v')) : null;
    push('clic_externo', { destino: destination, tipo_enlace: kind, ...(contenido ? { contenido } : {}) });
  }
  document.addEventListener('click', handleLink, true);
  document.addEventListener('auxclick', handleLink, true);
  document.addEventListener('play', (event) => {
    if (here === '/' && event.target?.matches?.('.intro-film video')) push('reproducir_video', { contenido: 'intro_tulilunia' });
  }, true);

  const closeBanner = (focus) => {
    const current = document.getElementById('tulilunia-cookie-banner');
    current?.remove();
    settings?.setAttribute('aria-expanded', 'false');
    if (focus) settings?.focus();
  };
  const showBanner = (focus = false) => {
    let banner = document.getElementById('tulilunia-cookie-banner');
    if (banner) {
      if (focus) banner.querySelector('button')?.focus();
      return;
    }
    banner = document.createElement('section');
    banner.id = 'tulilunia-cookie-banner';
    banner.setAttribute('role','dialog');
    banner.setAttribute('aria-label','Preferencias de cookies');
    banner.innerHTML = '<p><strong>Medición de visitas.</strong> Con tu permiso, Google Analytics nos ayuda a saber qué páginas y recursos se usan. El ruidómetro no envía audio ni niveles de sonido. Puedes rechazar la medición o cambiar tu elección en cualquier momento. <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacidad de Google</a>.</p><div id="tulilunia-cookie-actions"><button type="button" data-choice="accepted">Aceptar analítica</button><button type="button" data-choice="rejected">Rechazar</button></div>';
    for (const button of banner.querySelectorAll('button[data-choice]')) {
      button.addEventListener('click', () => {
        choice = button.dataset.choice;
        try { localStorage.setItem(KEY, choice); } catch { /* choice lasts on this page */ }
        if (choice === 'accepted') enable(); else disable();
        closeBanner(true);
      });
    }
    banner.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && focus) closeBanner(true);
    });
    document.body.appendChild(banner);
    settings?.setAttribute('aria-expanded','true');
    if (focus) banner.querySelector('button')?.focus();
  };
  function init() {
    settings = document.createElement('button');
    settings.id = 'tulilunia-cookie-settings';
    settings.type = 'button';
    settings.textContent = 'Cambiar cookies';
    settings.setAttribute('aria-expanded','false');
    settings.addEventListener('click', () => showBanner(true));
    document.body.appendChild(settings);
    if (choice === 'accepted') enable();
    else if (choice === 'rejected') disable();
    else showBanner();
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY && event.key !== null) return;
    choice = choiceFromStorage();
    if (choice === 'accepted') { enable(); closeBanner(false); }
    else { disable(); if (choice === 'rejected') closeBanner(false); else showBanner(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
