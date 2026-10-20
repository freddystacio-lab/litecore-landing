"use client";

import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";

type Consent = "pending" | "accepted" | "rejected";

const CONSENT_KEY = "litecore-analytics-consent";
const consentListeners = new Set<() => void>();

function readConsent(): Consent {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    return saved === "accepted" || saved === "rejected" ? saved : "pending";
  } catch { return "pending"; }
}

function subscribeConsent(onChange: () => void) {
  consentListeners.add(onChange);
  addEventListener("storage", onChange);
  return () => { consentListeners.delete(onChange); removeEventListener("storage", onChange); };
}

function saveConsent(value: Exclude<Consent, "pending">) {
  try { localStorage.setItem(CONSENT_KEY, value); } catch { /* Storage blocked: the banner will ask again next visit. */ }
  consentListeners.forEach((notify) => notify());
}

function sessionIdFor(ref: { current: string }) {
  if (!ref.current) {
    try {
      ref.current = sessionStorage.getItem("litecore-session") || crypto.randomUUID();
      sessionStorage.setItem("litecore-session", ref.current);
    } catch { ref.current = crypto.randomUUID(); }
  }
  return ref.current;
}

const modules = [
  ["01", "Clientes e historial", "La información importante deja de vivir en conversaciones sueltas."],
  ["02", "Agenda y atención", "Citas, sesiones y seguimiento en un flujo que el equipo entiende."],
  ["03", "Stock y ventas", "Movimientos trazables, productos, cobros y caja con contexto."],
  ["04", "Documentos", "Cotizaciones y documentos claros, listos para compartir."],
  ["05", "Equipo y permisos", "Cada persona ve y hace lo que corresponde a su rol."],
  ["06", "Datos para decidir", "Un panorama simple de lo que pasó y lo que requiere atención."],
];

function devicePayload() {
  const nav = navigator as Navigator & { connection?: { effectiveType?: string } };
  return {
    language: nav.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewport: `${Math.round(innerWidth / 100) * 100}x${Math.round(innerHeight / 100) * 100}`,
    screenClass: innerWidth < 640 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop",
    connection: nav.connection?.effectiveType ?? "unknown",
    touch: navigator.maxTouchPoints > 0,
    referrerHost: document.referrer ? new URL(document.referrer).hostname : "direct",
  };
}

export function Landing() {
  // Server render and hydration start as "pending"; the stored choice applies right after.
  const storedConsent = useSyncExternalStore(subscribeConsent, readConsent, (): Consent => "pending");
  const [reviewing, setReviewing] = useState(false);
  const consent: Consent = reviewing ? "pending" : storedConsent;
  const [status, setStatus] = useState("");
  const sentDepths = useRef(new Set<number>());
  const sessionId = useRef("");
  const formStartedAt = useRef(0);

  const track = async (event: string, data: Record<string, unknown> = {}) => {
    if (consent !== "accepted") return;
    try {
      await fetch("/api/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, sessionId: sessionIdFor(sessionId), path: location.pathname, consent: "accepted", data }) });
    } catch { /* Analytics never blocks the experience. */ }
  };

  useEffect(() => {
    if (consent !== "accepted") return;
    track("page_view", devicePayload());
    const started = Date.now();
    const onScroll = () => {
      const depth = Math.min(100, Math.round(((scrollY + innerHeight) / document.documentElement.scrollHeight) * 100));
      [25, 50, 75, 90].forEach((mark) => { if (depth >= mark && !sentDepths.current.has(mark)) { sentDepths.current.add(mark); track("scroll_depth", { percent: mark }); } });
    };
    const onHide = () => navigator.sendBeacon("/api/events", new Blob([JSON.stringify({ event: "time_on_page", sessionId: sessionIdFor(sessionId), path: location.pathname, consent: "accepted", data: { seconds: Math.round((Date.now() - started) / 1000) } })], { type: "application/json" }));
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pagehide", onHide);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("pagehide", onHide); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consent]);

  function chooseConsent(value: Exclude<Consent, "pending">) {
    saveConsent(value);
    setReviewing(false);
  }

  function formStarted() {
    if (!formStartedAt.current) formStartedAt.current = Date.now();
    track("form_started");
  }

  async function submitLead(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("Enviando…");
    const form = e.currentTarget;
    const fields: Record<string, FormDataEntryValue> = Object.fromEntries(new FormData(form));
    const payload = { ...fields, elapsedMs: formStartedAt.current ? Date.now() - formStartedAt.current : 0 };
    const response = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    if (response.ok) { setStatus("Listo. Te contactaremos para coordinar una demo."); form.reset(); formStartedAt.current = 0; track("lead_submitted", { channel: fields.channel }); }
    else if (response.status === 429) setStatus("Recibimos varios mensajes seguidos. Inténtalo de nuevo en unos minutos.");
    else setStatus("No pudimos enviar el mensaje. Revisa los datos e inténtalo nuevamente.");
  }

  return <main>
    <header className="nav">
      <a className="brand" href="#inicio" aria-label="LiteCore, inicio"><span>LC</span> LiteCore</a>
      <nav aria-label="Navegación principal"><a href="#producto">Producto</a><a href="#rubros">Rubros</a><a href="#confianza">Confianza</a></nav>
      <a className="button button-small" href="#contacto" onClick={() => track("cta_click", { label: "nav_demo" })}>Ver una demo</a>
    </header>

    <section className="hero" id="inicio">
      <div className="hero-copy">
        <p className="eyebrow">GESTIÓN SIMPLE · HECHA PARA LA VIDA REAL</p>
        <h1>Tu negocio no debería depender de <em>acordarse de todo.</em></h1>
        <p className="lead">LiteCore reúne clientes, agenda, productos, documentos y ventas en un sistema claro que se adapta a tu forma de trabajar.</p>
        <div className="actions"><a className="button" href="#contacto" onClick={() => track("cta_click", { label: "hero_demo" })}>Quiero ordenar mi negocio <b>↗</b></a><a className="text-link" href="#producto">Conocer el sistema ↓</a></div>
        <p className="micro">Sin promesas mágicas. Una herramienta seria, acompañada y gradual.</p>
      </div>
      <div className="product-scene" aria-label="Vista representativa del panel LiteCore">
        <div className="scene-top"><span className="scene-logo">L</span><span>Resumen de hoy</span><i>Martes 15</i></div>
        <div className="scene-grid">
          <aside><b>Hoy</b><span>Agenda</span><span>Clientes</span><span>Inventario</span><span>Ventas</span><span>Documentos</span></aside>
          <div className="scene-main"><p>BUEN DÍA, CAMILA</p><h3>Esto necesita tu atención.</h3><div className="metric-row"><article><small>Próximas citas</small><strong>08</strong><span>3 confirmadas</span></article><article><small>Stock bajo</small><strong>04</strong><span>Revisar hoy</span></article></div><div className="timeline"><div><time>10:30</time><p><b>Control de seguimiento</b><span>Martina · Confirmada</span></p></div><div><time>12:00</time><p><b>Primera atención</b><span>Roco · Por confirmar</span></p></div><div><time>15:15</time><p><b>Vacunación anual</b><span>Mora · Confirmada</span></p></div></div></div>
        </div>
        <div className="note-card"><b>Todo conectado</b><span>La atención actualizó el historial y descontó 1 unidad del inventario.</span></div>
      </div>
    </section>

    <section className="problem-strip"><p>WhatsApp</p><i>+</i><p>Cuaderno</p><i>+</i><p>Planilla</p><i>+</i><p>La memoria del equipo</p><strong>= información que se pierde</strong></section>

    <section className="story" id="producto"><div><p className="eyebrow">MENOS PARCHE. MÁS CONTINUIDAD.</p><h2>El problema no es cómo trabajas.<br/>Es que la información <em>no conversa.</em></h2></div><div><p>Una cita queda en WhatsApp. El stock, en una planilla. El pago pendiente, en la cabeza de alguien. LiteCore conecta esos momentos sin obligarte a cambiar todo de un día para otro.</p><ul><li><span>✓</span> Empieza por lo que más te duele</li><li><span>✓</span> Mantén un historial que cualquiera puede seguir</li><li><span>✓</span> Suma módulos cuando realmente los necesites</li></ul></div></section>

    <section className="modules"><div className="section-heading"><p className="eyebrow">UNA BASE, DISTINTAS FORMAS DE TRABAJAR</p><h2>Lo esencial, bien conectado.</h2><p>No es un sistema gigante. Es una base modular que habla el idioma de tu negocio.</p></div><div className="module-grid">{modules.map(([n,t,d]) => <article key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section>

    <section className="presets" id="rubros"><div className="preset-intro"><p className="eyebrow">EL SISTEMA SE ADAPTA AL RUBRO</p><h2>La misma base.<br/><em>Tu manera de nombrarla.</em></h2><p>En una veterinaria son tutores, mascotas y atenciones. En una tienda son clientes, productos y ventas. La estructura es sólida; la experiencia, propia.</p></div><div className="preset-stack"><article className="active"><span>01 / DISPONIBLE</span><h3>VetLite</h3><p>Agenda, tutores, mascotas, fichas, servicios, inventario y recordatorios.</p><b>Para veterinarias pequeñas →</b></article><article><span>02 / EN PREPARACIÓN</span><h3>StockLite</h3><p>Productos, ventas, caja y alertas de stock para tiendas y minimarkets.</p></article><article><span>03 / A TU MEDIDA</span><h3>Servicios</h3><p>Clientes, agenda, sesiones y documentos para profesionales.</p></article></div></section>

    <section className="trust" id="confianza"><div className="trust-proof"><p>09:42</p><h3>Carolina actualizó<br/>“Vacuna séxtuple”</h3><div><span>Stock anterior</span><del>12 unidades</del><span>Stock actual</span><b>11 unidades</b></div><small>Motivo: aplicado en atención #0284</small></div><div className="trust-copy"><p className="eyebrow">CONFIANZA QUE SE PUEDE REVISAR</p><h2>No solo guarda datos.<br/><em>Guarda contexto.</em></h2><p>Saber qué cambió, quién lo hizo y por qué reduce errores y evita depender de una sola persona.</p><div className="trust-list"><p><b>Roles y permisos</b><span>Protege las acciones sensibles.</span></p><p><b>Historial visible</b><span>Sigue cada atención y documento.</span></p><p><b>Movimientos trazables</b><span>El stock no cambia sin explicación.</span></p></div></div></section>

    <section className="contact" id="contacto"><div><p className="eyebrow">CONVERSEMOS SIN COMPROMISO</p><h2>Muéstranos cómo trabajas hoy.</h2><p>Te mostramos cómo LiteCore podría ordenar tu operación, sin venderte funciones que no necesitas.</p><div className="socials"><a href="https://wa.me/?text=Hola%2C%20quiero%20conocer%20LiteCore" target="_blank" rel="noreferrer" onClick={() => track("social_click", { network: "whatsapp" })}>WhatsApp ↗</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer" onClick={() => track("social_click", { network: "instagram" })}>Instagram ↗</a><a href="https://www.facebook.com/" target="_blank" rel="noreferrer" onClick={() => track("social_click", { network: "facebook" })}>Facebook ↗</a></div></div>
      <form onSubmit={submitLead} onFocus={formStarted}><div className="form-trap" aria-hidden="true"><label>Sitio web<input name="website" tabIndex={-1} autoComplete="off" /></label></div><label>Tu nombre<input name="name" required maxLength={80} placeholder="¿Cómo te llamas?" /></label><label>Negocio o rubro<input name="business" required maxLength={100} placeholder="Ej. veterinaria, salón, tienda…" /></label><div className="form-row"><label>Email<input name="email" type="email" required maxLength={120} placeholder="tu@email.com" /></label><label>Teléfono <small>opcional</small><input name="phone" maxLength={30} placeholder="+56…" /></label></div><label>¿Qué te gustaría ordenar primero?<textarea name="message" required maxLength={1000} rows={4} placeholder="Cuéntanos brevemente…" /></label><label>Prefiero que me contacten por<select name="channel"><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="phone">Teléfono</option></select></label><button className="button" type="submit">Pedir una demo <b>↗</b></button><p className="form-note">Usaremos estos datos únicamente para responder tu consulta.</p><p className="form-status" aria-live="polite">{status}</p></form>
    </section>

    <footer><a className="brand" href="#inicio"><span>LC</span> LiteCore</a><p>Software simple para negocios reales.</p><button onClick={() => setReviewing(true)}>Privacidad y preferencias</button><span>© 2026 LiteCore</span></footer>

    {consent === "pending" && <div className="consent" role="dialog" aria-label="Preferencias de privacidad"><div><b>Tu visita, bajo tus reglas.</b><p>Con tu permiso medimos páginas vistas, clics, tiempo, profundidad de lectura y datos generales del dispositivo como idioma, zona horaria y tamaño aproximado de pantalla. No usamos huella digital ni guardamos tu IP en analítica.</p></div><div className="consent-actions"><button onClick={() => chooseConsent("rejected")}>Solo lo necesario</button><button className="button" onClick={() => chooseConsent("accepted")}>Aceptar medición</button></div></div>}
  </main>;
}
