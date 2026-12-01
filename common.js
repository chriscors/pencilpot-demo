// Shared layout, PostHog setup and helpers for every Pencilpot page.
;(function () {
  const cfg = window.PENCILPOT_CONFIG || {}

  // Display-only copy (GitHub Pages, used as the heatmap screenshot target): no PostHog at all,
  // so the public copy never sends events. Stub the calls the pages make.
  if (cfg.disabled) {
    const noop = function () {}
    window.posthog = { init: noop, capture: noop, identify: noop, reset: noop, register: noop, onFeatureFlags: noop, getFeatureFlag: noop }
    document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('.loading').forEach((el) => el.classList.remove('loading')))
  } else {
  // --- PostHog snippet (loads array.js from the PostHog asset host) ---
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags on onFeatureFlags onSessionId identify setPersonProperties group resetGroups setPersonPropertiesForFlags reset get_distinct_id get_session_id alias set_config startSessionRecording stopSessionRecording captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  posthog.init(cfg.token, {
    api_host: cfg.api_host,
    ui_host: cfg.ui_host,
    person_profiles: 'identified_only', // same as the real account: anonymous visitors get no person profile
    autocapture: true,
    capture_pageview: true,
    capture_pageleave: true,             // needed for scroll depth
    enable_heatmaps: true,
    capture_dead_clicks: true,
    // Identify once, not on every page load. posthog-js remembers the identified distinct_id,
    // so re-calling identify() with properties on each load would only send a redundant $set.
    // This only re-identifies if PostHog's storage lost the signed-in user (e.g. cleared cookies).
    loaded: function (ph) {
      let u = null
      try { u = JSON.parse(localStorage.getItem('pp_user') || 'null') } catch (e) {}
      if (u && ph.get_distinct_id() !== u.id) ph.identify(u.id, { user_type: u.type })
    },
  })
  }

  // --- helpers ---
  const P = (window.Pencilpot = {})
  P.projects = window.PENCILPOT_PROJECTS || []
  P.byId = (id) => P.projects.find((p) => String(p.id) === String(id))
  P.money = (n) => '$' + Number(n).toLocaleString('en-US')
  P.pct = (p) => Math.min(100, Math.round((p.raised / p.goal) * 100))
  P.user = () => { try { return JSON.parse(localStorage.getItem('pp_user') || 'null') } catch (e) { return null } }
  P.cart = () => { try { return JSON.parse(localStorage.getItem('pp_cart') || '[]') } catch (e) { return [] } }
  P.setCart = (c) => localStorage.setItem('pp_cart', JSON.stringify(c))

  P.signIn = function (type) {
    const n = Math.floor(Math.random() * 1800) + 1
    const u = { id: (type === 'teacher' ? 'teacher_' : 'donor_') + n, type }
    localStorage.setItem('pp_user', JSON.stringify(u))
    posthog.identify(u.id, { user_type: type, email: u.id + '@example.com' })
    renderHeader()
  }
  P.signOut = function () {
    localStorage.removeItem('pp_user')
    posthog.reset()
    renderHeader()
  }

  P.card = function (p) {
    return `<article class="card" data-project-id="${p.id}">
      <a class="card-img" href="/project/${p.id}" style="background:${p.color}"><span>${p.emoji}</span></a>
      <div class="card-body">
        <a class="card-title" href="/project/${p.id}">${p.title}</a>
        <div class="card-meta">${p.teacher} · ${p.school} · ${p.city}</div>
        <div class="bar"><div style="width:${P.pct(p)}%"></div></div>
        <div class="card-meta"><strong>${P.money(p.goal - p.raised)}</strong> still needed</div>
        <a class="btn btn-give card-give" href="/project/${p.id}">Give</a>
      </div>
    </article>`
  }

  function renderHeader() {
    const h = document.getElementById('site-header')
    if (!h) return
    const u = P.user()
    const n = P.cart().length
    h.innerHTML = `<div class="wrap nav">
      <a class="logo" href="/">✏️ Pencilpot</a>
      <nav>
        <a href="/search">Find a classroom</a>
        <a href="/givingtuesday" class="nav-gt">#GivingTuesday</a>
        <a href="/teachers">For teachers</a>
        <a href="/about">About</a>
      </nav>
      <div class="nav-right">
        <a href="/cart" class="cart-link">Cart${n ? ' (' + n + ')' : ''}</a>
        ${u ? `<span class="who">${u.type === 'teacher' ? '🍎' : '💛'} ${u.id}</span><button class="btn-link" id="sign-out">Sign out</button>`
            : `<button class="btn btn-ghost" id="sign-in">Sign in</button>`}
      </div>
    </div>`
    const si = document.getElementById('sign-in')
    if (si) si.onclick = () => P.signIn(location.pathname.startsWith('/teachers') ? 'teacher' : 'donor')
    const so = document.getElementById('sign-out')
    if (so) so.onclick = P.signOut
  }

  function renderFooter() {
    const f = document.getElementById('site-footer')
    if (!f) return
    f.innerHTML = `<div class="wrap foot">
      <div><strong>✏️ Pencilpot</strong><p>Pencilpot is a fictional non-profit made up for a PostHog demo. Teachers post what their classrooms need; donors fund it.</p></div>
      <form id="newsletter" class="newsletter">
        <label for="nl-email">Stories from classrooms, once a month</label>
        <div><input id="nl-email" type="email" placeholder="you@example.com" required><button class="btn" type="submit">Sign up</button></div>
      </form>
    </div>`
    document.getElementById('newsletter').onsubmit = (e) => {
      e.preventDefault()
      posthog.capture('newsletter_signup', { page: location.pathname })
      e.target.innerHTML = '<p>Thanks, you\'re on the list.</p>'
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader()
    renderFooter()
  })
})()
