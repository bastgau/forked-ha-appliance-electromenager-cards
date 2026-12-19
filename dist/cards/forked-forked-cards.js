/* Cartes « forked » : toutes nos modifications vivent ici, dans des sous-classes des cartes d'origine.
 *
 * Pourquoi : les fichiers du cœur (base.js, definitions.js, editor.js, i18n…) sont modifiés à chaque version amont ;
 * y ajouter nos options provoquait des conflits à chaque fusion de `main`. Ce fichier ne touche à aucun fichier amont :
 * il est chargé après le cœur et étend les classes déjà enregistrées (`(window.__acHasReal||customElements.get.bind(customElements))(...)`), qui gardent leur
 * `kind` (tv, av_receiver, generic) et donc tout le comportement d'origine, y compris les évolutions futures.
 *
 * Cartes :
 *  - appliance-tv-forked-card          ← appliance-tv-card : halo ambilight, tuile ambilight on/off, bouton sommeil
 *  - appliance-av-receiver-forked-card ← appliance-av-receiver-card : bouton sommeil, état « On » au lieu de « En lecture »
 *  - appliance-hue-sync-forked-card    ← appliance-generic-card : Philips Hue Play HDMI Sync Box
 *  - appliance-smart-plug-forked-card  ← appliance-smart-plug-card : minuteur Simple Timer (curseur de durée + heure d'arrêt)
 *  - appliance-tv-box-forked-card      ← appliance-generic-card : TV box (Xiaomi TV Box S), jumelle indépendante de la Hue
 *
 * Méthodes internes de l'amont utilisées (si l'une est renommée, la carte concernée est désactivée avec un avertissement
 * console) : _build, _ids, _compute, _render, setConfig, getConfigForm, getStubConfig.
 */
(() => {
  const BASE_TV = (window.__acHasReal||customElements.get.bind(customElements))("appliance-tv-card");
  const BASE_AV = (window.__acHasReal||customElements.get.bind(customElements))("appliance-av-receiver-card");
  const BASE_GEN = (window.__acHasReal||customElements.get.bind(customElements))("appliance-generic-card");
  const BASE_SP = (window.__acHasReal||customElements.get.bind(customElements))("appliance-smart-plug-card");
  const REQUIRED = ["_build", "_ids", "_compute", "_render", "setConfig"];

  /* ---- chaînes (inline : aucune clé dans src/i18n, donc aucun conflit sur les fichiers de traduction) ---- */
  const T = {
    "en": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Starting",
      "ambilight": "Ambilight",
      "f_ambilight": "Ambilight switch (on/off)",
      "f_ambilight_level": "Ambilight level (number, halo intensity)",
      "toggle_ambilight": "Turn the ambilight on/off",
      "sleep_btn": "Sleep",
      "f_sleep": "Sleep button (button or switch)",
      "f_switch_hue": "Smart plug switch (off = Off)",
      "f_entity_hue": "Box status switch (on = On, off = Standby)",
      "f_button_hue": "On/off button controls",
      "v_on": "On",
      "v_off": "Off",
      "tv_box": "TV box",
      "volume": "Volume",
      "remote": "Remote",
      "toggle_mute": "Mute / unmute",
      "timer_duration": "Duration",
      "timer_end": "Turns off at",
      "f_timer": "Simple Timer entity (Runtime sensor)",
      "keep_awake_btn": "Keep awake",
      "f_keep_awake": "Keep-awake button (button, switch or script)"
    },
    "fr": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Démarrage",
      "ambilight": "Ambilight",
      "f_ambilight": "Interrupteur ambilight (on/off)",
      "f_ambilight_level": "Niveau ambilight (number, intensité du halo)",
      "toggle_ambilight": "Activer / désactiver l'ambilight",
      "sleep_btn": "Sommeil",
      "f_sleep": "Bouton sommeil (button ou switch)",
      "f_switch_hue": "Switch de la prise connectée (coupé = Éteint)",
      "f_entity_hue": "Switch d'état du boîtier (on = Allumé, off = Veille)",
      "f_button_hue": "Le bouton on/off pilote",
      "v_on": "En marche",
      "v_off": "Éteint",
      "tv_box": "Box TV",
      "volume": "Volume",
      "remote": "Commandes",
      "toggle_mute": "Couper / rétablir le son",
      "timer_duration": "Durée",
      "timer_end": "S'éteindra à",
      "f_timer": "Entité Simple Timer (capteur Runtime)",
      "keep_awake_btn": "Rester allumé",
      "f_keep_awake": "Bouton anti-veille (button, switch ou script)"
    },
    "de": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Startet",
      "ambilight": "Ambilight",
      "f_ambilight": "Ambilight-Schalter (an/aus)",
      "f_ambilight_level": "Ambilight-Stufe (Number, Halo-Intensität)",
      "toggle_ambilight": "Ambilight ein/aus",
      "sleep_btn": "Schlafmodus",
      "f_sleep": "Schlafmodus-Taste (Button oder Schalter)",
      "f_switch_hue": "Schalter der Steckdose (aus = Aus)",
      "f_entity_hue": "Status-Schalter des Geräts (an = Ein, aus = Standby)",
      "f_button_hue": "Die Ein/Aus-Taste schaltet",
      "v_on": "An",
      "v_off": "Aus",
      "tv_box": "TV-Box",
      "volume": "Lautstärke",
      "remote": "Fernbedienung",
      "toggle_mute": "Ton aus / an",
      "timer_duration": "Dauer",
      "timer_end": "Schaltet ab um",
      "keep_awake_btn": "Wach halten",
      "f_keep_awake": "Wachhalte-Taste (Button, Schalter oder Skript)"
    },
    "nb": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Starter",
      "ambilight": "Ambilight",
      "f_ambilight": "Ambilight-bryter (på/av)",
      "f_ambilight_level": "Ambilight-nivå (number, glødens styrke)",
      "toggle_ambilight": "Slå Ambilight av/på",
      "sleep_btn": "Dvalemodus",
      "f_sleep": "Dvalemodus-knapp (button eller bryter)",
      "f_switch_hue": "Bryter for stikkontakten (av = Av)",
      "f_entity_hue": "Statusbryter for enheten (på = På, av = Standby)",
      "f_button_hue": "Av/på-knappen styrer",
      "v_on": "På",
      "v_off": "Av",
      "tv_box": "TV-boks",
      "volume": "Volum",
      "remote": "Fjernkontroll",
      "toggle_mute": "Demp / slå på lyd",
      "timer_duration": "Varighet",
      "timer_end": "Slås av kl.",
      "keep_awake_btn": "Hold våken",
      "f_keep_awake": "Hold-våken-knapp (button, bryter eller skript)"
    },
    "nl": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Opstarten",
      "ambilight": "Ambilight",
      "f_ambilight": "Ambilight-schakelaar (aan/uit)",
      "f_ambilight_level": "Ambilight-niveau (number, intensiteit van de gloed)",
      "toggle_ambilight": "Ambilight aan/uit",
      "sleep_btn": "Slaapstand",
      "f_sleep": "Slaapstandknop (button of schakelaar)",
      "f_switch_hue": "Schakelaar van het stopcontact (uit = Uit)",
      "f_entity_hue": "Statusschakelaar van het apparaat (aan = Aan, uit = Stand-by)",
      "f_button_hue": "De aan/uit-knop bedient",
      "v_on": "Aan",
      "v_off": "Uit",
      "tv_box": "Tv-box",
      "volume": "Volume",
      "remote": "Afstandsbediening",
      "toggle_mute": "Geluid dempen / aan",
      "timer_duration": "Duur",
      "timer_end": "Schakelt uit om",
      "keep_awake_btn": "Wakker houden",
      "f_keep_awake": "Wakker-houden-knop (button, schakelaar of script)"
    },
    "ro": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Pornire",
      "ambilight": "Ambilight",
      "f_ambilight": "Comutator Ambilight (pornit/oprit)",
      "f_ambilight_level": "Nivel Ambilight (number, intensitatea halo)",
      "toggle_ambilight": "Pornește/oprește Ambilight",
      "sleep_btn": "Mod somn",
      "f_sleep": "Buton somn (button sau comutator)",
      "f_switch_hue": "Comutatorul prizei inteligente (oprit = Oprit)",
      "f_entity_hue": "Comutator de stare al dispozitivului (pornit = Pornit, oprit = Standby)",
      "f_button_hue": "Butonul pornit/oprit controlează",
      "v_on": "Pornit",
      "v_off": "Oprit",
      "tv_box": "TV box",
      "volume": "Volum",
      "remote": "Telecomandă",
      "toggle_mute": "Oprește / pornește sunetul",
      "timer_duration": "Durată",
      "timer_end": "Se oprește la",
      "keep_awake_btn": "Menține pornit",
      "f_keep_awake": "Buton menține pornit (button, comutator sau script)"
    },
    "ru": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Запуск",
      "ambilight": "Ambilight",
      "f_ambilight": "Переключатель Ambilight (вкл/выкл)",
      "f_ambilight_level": "Уровень Ambilight (number, яркость ореола)",
      "toggle_ambilight": "Включить/выключить Ambilight",
      "sleep_btn": "Спящий режим",
      "f_sleep": "Кнопка спящего режима (button или переключатель)",
      "f_switch_hue": "Переключатель розетки (выкл. = Выключен)",
      "f_entity_hue": "Переключатель состояния устройства (вкл. = Включён, выкл. = Ожидание)",
      "f_button_hue": "Кнопка вкл/выкл управляет",
      "v_on": "Включено",
      "v_off": "Выкл.",
      "tv_box": "ТВ-приставка",
      "volume": "Громкость",
      "remote": "Пульт",
      "toggle_mute": "Выкл. / вкл. звук",
      "timer_duration": "Длительность",
      "timer_end": "Отключится в",
      "keep_awake_btn": "Не засыпать",
      "f_keep_awake": "Кнопка «не засыпать» (button, переключатель или скрипт)"
    },
    "sr": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Покретање",
      "ambilight": "Ambilight",
      "f_ambilight": "Прекидач Ambilight (укљ./искљ.)",
      "f_ambilight_level": "Ниво Ambilight (number, јачина ореола)",
      "toggle_ambilight": "Укључи/искључи Ambilight",
      "sleep_btn": "Режим спавања",
      "f_sleep": "Дугме за спавање (button или прекидач)",
      "f_switch_hue": "Прекидач паметне утичнице (искључен = Искључен)",
      "f_entity_hue": "Прекидач стања уређаја (укључен = Укључен, искључен = Мировање)",
      "f_button_hue": "Дугме укљ./искљ. управља",
      "v_on": "Укључено",
      "v_off": "Искључено",
      "tv_box": "ТВ бокс",
      "volume": "Јачина звука",
      "remote": "Даљински",
      "toggle_mute": "Искључи / укључи звук",
      "timer_duration": "Трајање",
      "timer_end": "Искључује се у",
      "keep_awake_btn": "Остани укључен",
      "f_keep_awake": "Дугме за останак укљученог (button, прекидач или скрипта)"
    },
    "sr-Latn": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Pokretanje",
      "ambilight": "Ambilight",
      "f_ambilight": "Prekidač Ambilight (uklj./isklj.)",
      "f_ambilight_level": "Nivo Ambilight (number, jačina oreola)",
      "toggle_ambilight": "Uključi/isključi Ambilight",
      "sleep_btn": "Režim spavanja",
      "f_sleep": "Dugme za spavanje (button ili prekidač)",
      "f_switch_hue": "Prekidač pametne utičnice (isključen = Isključen)",
      "f_entity_hue": "Prekidač stanja uređaja (uključen = Uključen, isključen = Mirovanje)",
      "f_button_hue": "Dugme uklj./isklj. upravlja",
      "v_on": "Uključeno",
      "v_off": "Isključeno",
      "tv_box": "TV boks",
      "volume": "Jačina zvuka",
      "remote": "Daljinski",
      "toggle_mute": "Isključi / uključi zvuk",
      "timer_duration": "Trajanje",
      "timer_end": "Isključuje se u",
      "keep_awake_btn": "Ostani uključen",
      "f_keep_awake": "Dugme za ostanak uključenog (button, prekidač ili skripta)"
    },
    "it": {
      "hue_sync": "Hue Sync Box",
      "hue_boot": "Avvio",
      "ambilight": "Ambilight",
      "f_ambilight": "Interruttore Ambilight (on/off)",
      "f_ambilight_level": "Livello Ambilight (number, intensità dell'alone)",
      "toggle_ambilight": "Accendi/spegni Ambilight",
      "sleep_btn": "Sospensione",
      "f_sleep": "Pulsante sospensione (button o interruttore)",
      "f_switch_hue": "Interruttore della presa smart (spento = Spento)",
      "f_entity_hue": "Interruttore di stato del dispositivo (acceso = Acceso, spento = Standby)",
      "f_button_hue": "Il pulsante on/off comanda",
      "v_on": "Acceso",
      "v_off": "Spento",
      "tv_box": "TV box",
      "volume": "Volume",
      "remote": "Telecomando",
      "toggle_mute": "Muto / riattiva audio",
      "timer_duration": "Durata",
      "timer_end": "Si spegne alle",
      "keep_awake_btn": "Resta acceso",
      "f_keep_awake": "Pulsante anti-sospensione (button, interruttore o script)"
    }
  };
  const hassOf = (h) => h || document.querySelector("home-assistant")?.hass;
  const lang = (hass) => {
    const h = hassOf(hass);
    const raw = (h && (h.locale?.language || h.language)) || document.documentElement.lang || "en";
    if (T[raw]) return raw;
    if (raw.replace("_", "-").toLowerCase() === "sr-latn") return "sr-Latn";
    let l = raw.toLowerCase().slice(0, 2);
    if (l === "no" || l === "nn") l = "nb";
    return T[l] ? l : "en";
  };
  const tt = (hass, k) => T[lang(hass)][k] ?? T.en[k] ?? k;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  // ajoute une tuile à la zone des tuiles : la carte d'origine masque cette zone quand elle n'a aucune tuile, avant que le fork n'ajoute la sienne
  const addTile = (root, html) => { const st = root.getElementById("stats"); st.insertAdjacentHTML("beforeend", html); st.style.display = ""; };
  const BAD = ["unavailable", "unknown", "none", ""];
  const low = (st) => (st ? String(st.state).toLowerCase() : "");
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  /* ---- styles injectés dans le shadow root de nos cartes uniquement ---- */
  const CSS_COMMON = `
.actions { display: flex; align-items: flex-start; gap: 6px; }`;
  const CSS_TV = `
/* ambilight : halo coloré derrière l'écran (TV allumée + interrupteur on) ; --amb (0 à 1) règle l'épaisseur et l'opacité, les couleurs dérivent */
.tv-amb { opacity: 0; pointer-events: none; transform-box: view-box; transform-origin: 60px 69.5px; transition: opacity .6s, transform .6s; }
.tv-amb rect { stroke-width: calc(3px + var(--amb, .7) * 9px); }
.k-tv.amb-on .tv-amb { opacity: calc(.2 + var(--amb, .7) * .8); transform: scale(calc(.98 + var(--amb, .7) * .06)); animation: tv-amb-hue 16s linear infinite; }
@keyframes tv-amb-hue { to { filter: hue-rotate(360deg); } }
.no-anim .tv-amb { animation: none !important; }
.amb-tile { cursor: pointer; }
.amb-tile.on { box-shadow: inset 0 0 0 1px var(--c); }`;
  const CSS_HUE = `
/* voyant en façade : éteint sombre, rouge en veille, violet pendant les 10 s de démarrage, blanc allumé */
.k-hue_sync .hs-led { fill: #2a2f35; transition: fill .4s; }
.k-hue_sync .hs-halo { opacity: 0; transition: opacity .4s; }
.k-hue_sync.st-standby .hs-led { fill: #ff3b30; filter: drop-shadow(0 0 1.6px #ff3b30); }
.k-hue_sync.st-hue_boot .hs-led { fill: #b46bff; filter: drop-shadow(0 0 2px #b46bff); animation: ac-pulse 1.6s ease-in-out infinite; }
.k-hue_sync.st-powered .hs-led { fill: #fff; filter: drop-shadow(0 0 2px #fff); }
.k-hue_sync.st-powered .hs-halo { opacity: .6; }`;

  /* ---- dessins ---- */
  // halo ambilight : rectangle flou et dégradé, inséré derrière le dessin de la TV (ids propres, le shadow root les isole)
  const AMB_SVG = `<defs><filter id="fkamb" x="-35%" y="-45%" width="170%" height="190%"><feGaussianBlur stdDeviation="5"/></filter>
<linearGradient id="fkambg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3d6e"/><stop offset=".35" stop-color="#a45cff"/><stop offset=".7" stop-color="#2f8cff"/><stop offset="1" stop-color="#35e08a"/></linearGradient></defs>
<g class="tv-amb"><g filter="url(#fkamb)"><rect x="-1" y="33.5" width="122" height="72" rx="6" fill="none" stroke="url(#fkambg)"/></g></g>`;
  // Philips Hue Play HDMI Sync Box : boîtier noir plat aux angles arrondis, vu de trois quarts, voyant en façade. Silhouette seulement : aucun logo.
  const HUE_SVG = `
<defs>
<radialGradient id="fkhsh"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="fkhstop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2f35"/><stop offset=".5" stop-color="#171a1e"/><stop offset="1" stop-color="#0d0f11"/></linearGradient>
<linearGradient id="fkhsfront" x1="0" x2="1"><stop offset="0" stop-color="#1d2126"/><stop offset="1" stop-color="#0a0b0d"/></linearGradient>
<linearGradient id="fkhsside" x1="0" x2="1"><stop offset="0" stop-color="#14171b"/><stop offset="1" stop-color="#050607"/></linearGradient>
<radialGradient id="fkhsled"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<g transform="translate(-2 5.700)">
<ellipse cx="62" cy="79" rx="56" ry="3.600" fill="url(#fkhsh)"/>
<g class="hs-box" stroke-linejoin="round">
  <path d="M78 70L112 52V63L78 81Z" fill="url(#fkhsside)" stroke="#050607" stroke-width="4"/>
  <path d="M12 64L78 70V81L12 75Z" fill="url(#fkhsfront)" stroke="#0a0b0d" stroke-width="4"/>
  <path d="M78 70L112 52" stroke="#5a636d" stroke-opacity=".5" stroke-width=".7"/>
  <path d="M12 64L46 46L112 52L78 70Z" fill="url(#fkhstop)" stroke="#1b1f23" stroke-width="4"/>
  <path d="M15 63.500L47 48.500L108 54" fill="none" stroke="#7a838d" stroke-opacity=".45" stroke-width=".8"/>
  <path d="M40 62L62 54L84 58" fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="5"/>
  <circle class="hs-halo" cx="58" cy="76.200" r="5" fill="url(#fkhsled)"/>
  <circle class="hs-led" cx="58" cy="76.200" r="1.200"/>
  <ellipse cx="68" cy="77.300" rx="3.500" ry="2.200" fill="#050607" stroke="#3a424b" stroke-width=".4"/>
</g>
</g>`;

  /* ---- champs de l'éditeur visuel ---- */
  const FIELD_SEL = {
    sleep: { entity: { domain: ["button", "input_button", "switch", "input_boolean"] } },
    timer: { entity: { domain: ["sensor"] } },
    ambilight: { entity: { domain: ["switch", "input_boolean", "light"] } },
    ambilight_level: { entity: { domain: ["number", "input_number", "sensor"] } },
    keep_awake: { entity: { domain: ["button", "input_button", "switch", "input_boolean", "script"] } },
    button: { select: { mode: "dropdown", options: [
      { value: "switch", label: "Prise (switch) / Plug (switch)" }, { value: "entity", label: "Statut du boîtier (entity) / Box status (entity)" }] } },
  };

  /* Fabrique : ajoute à une carte d'origine le bouton sommeil, l'élargissement de la liste d'entités surveillées, le style
     injecté et les champs de l'éditeur. opts : sleepOn (statuts « allumé »), fields (champs ajoutés à l'éditeur),
     labels ({champ: clé de T}), css, sleepIcon (icône du bouton sleep, mdi:auto-mode par défaut), buttons (boutons d'action
     supplémentaires [{ key, icon, labelKey, cls }], à gauche du bouton sleep, visibles selon buttonsOn, sleepOn par défaut). */
  const withFork = (Parent, opts) => class extends Parent {
    static get _fork() { return opts; }

    // entités surveillées : sinon le cache de rendu ignore leurs changements pendant 30 s
    _ids() {
      const c = this._cfg();
      return super._ids().concat(["sleep", "ambilight", "ambilight_level", "timer", ...(opts.buttons || []).map((b) => b.key)].map((k) => c[k]).filter((i) => typeof i === "string" && i));
    }
    _cfg() { return this._fc || this._config || {}; }

    _build() {
      super._build();
      const root = this.shadowRoot;
      const st = document.createElement("style");
      st.textContent = CSS_COMMON + opts.css;
      root.appendChild(st);
      // tuiles à bascule (data-toggle) : un clic change l'état de l'entité au lieu d'ouvrir sa fiche (phase de capture : avant la carte)
      if (!this._forkCap) {
        this._forkCap = true;
        root.addEventListener("click", (ev) => {
          const path = ev.composedPath(), mu = path.find((n) => n.dataset && n.dataset.mute);
          if (mu) { ev.stopPropagation(); this._forkMute(mu.dataset.mute); return; }
          const tg = path.find((n) => n.dataset && n.dataset.toggle);
          if (!tg) return;
          ev.stopPropagation();
          this._forkToggle(tg.dataset.toggle);
        }, true);
      }
      if (this._forkBuilt) this._forkBuilt(root);
    }

    // tuile volume d'un media_player : un clic bascule la sourdine
    _forkMute(id) {
      const hass = this._hass, st = id && hass && hass.states[id];
      if (!st) return;
      hass.callService("media_player", "volume_mute", { entity_id: id, is_volume_muted: !(st.attributes && st.attributes.is_volume_muted) });
    }
    _forkToggle(id) {
      const hass = this._hass;
      if (!id || !hass) return;
      const dom = id.split(".")[0];
      hass.callService(["switch", "input_boolean", "light"].includes(dom) ? dom : "homeassistant", "toggle", { entity_id: id });
    }
    // bouton sommeil : button / input_button → press ; switch, input_boolean… → toggle
    _sleep() {
      const id = this._cfg().sleep, hass = this._hass;
      if (!id || !hass) return;
      const dom = id.split(".")[0], press = ["button", "input_button"].includes(dom);
      hass.callService(press || ["switch", "input_boolean", "light"].includes(dom) ? dom : "homeassistant", press ? "press" : "toggle", { entity_id: id });
    }

    // bouton d'action supplémentaire : button / input_button → press ; script → script.turn_on ; switch, input_boolean… → toggle
    _press(id) {
      const hass = this._hass;
      if (!id || !hass) return;
      const dom = id.split(".")[0];
      if (["button", "input_button"].includes(dom)) hass.callService(dom, "press", { entity_id: id });
      else if (dom === "script") hass.callService("script", "turn_on", { entity_id: id });
      else hass.callService(["switch", "input_boolean", "light"].includes(dom) ? dom : "homeassistant", "toggle", { entity_id: id });
    }

    _render(m) {
      super._render(m);
      const root = this.shadowRoot, c = this._cfg(), hass = this._hass;
      if (!root || !hass) return;
      if (this._forkRender) this._forkRender(m, root.getElementById("wrap"), root);
      // bouton sommeil : à gauche du bouton power, seulement appareil allumé et entité présente (style neutre du bouton power éteint)
      const actions = root.getElementById("actions");
      const slp = c.sleep && opts.sleepOn.includes(m.status) ? hass.states[c.sleep] : null;
      if (slp) {
        const label = c.labels && c.labels.sleep_btn ? String(c.labels.sleep_btn) : tt(hass, "sleep_btn");
        actions.insertAdjacentHTML("afterbegin", `<button class="toggle slp" title="${esc(label)}" aria-label="${esc(label)}" ${slp.state === "unavailable" ? "disabled" : ""}><ha-icon icon="${opts.sleepIcon || "mdi:auto-mode"}"></ha-icon></button>`);
        actions.querySelector("button.slp").onclick = (ev) => { ev.stopPropagation(); this._sleep(); };
      }
      // boutons d'action supplémentaires (opts.buttons) : insérés à gauche du bouton sleep, mêmes règles de visibilité
      for (const b of opts.buttons || []) {
        const st = c[b.key] && (opts.buttonsOn || opts.sleepOn).includes(m.status) ? hass.states[c[b.key]] : null;
        if (!st) continue;
        const label = c.labels && c.labels[b.labelKey] ? String(c.labels[b.labelKey]) : tt(hass, b.labelKey);
        actions.insertAdjacentHTML("afterbegin", `<button class="toggle ${b.cls}" title="${esc(label)}" aria-label="${esc(label)}" ${st.state === "unavailable" ? "disabled" : ""}><ha-icon icon="${b.icon}"></ha-icon></button>`);
        actions.querySelector(`button.${b.cls}`).onclick = (ev) => { ev.stopPropagation(); this._press(c[b.key]); };
      }
    }

    // éditeur : champs de l'amont + les nôtres avant le groupe « Options » ; libellés traduits par nos chaînes
    static getConfigForm() {
      const f = super.getConfigForm();
      const extra = opts.fields.map((name) => ({ name, selector: FIELD_SEL[name] }));
      const i = f.schema.findIndex((s) => s.type === "expandable");
      f.schema.splice(i < 0 ? f.schema.length : i, 0, ...extra);
      const orig = f.computeLabel;
      f.computeLabel = (s) => (opts.labels[s.name] ? tt(null, opts.labels[s.name]) : orig ? orig(s) : s.name);
      return f;
    }
  };

  // names : noms traduits pour la liste du sélecteur « carte unique » (picker.js) ; sans « / » (ce sélecteur réserve « EN / FR » aux cartes d'origine)
  const customCard = (tag, name, description, names) => {
    window.customCards = window.customCards || [];
    window.customCards.push({ type: tag, forked: true, name, names, description, preview: true, documentationURL: "https://github.com/bastgau/ha-appliance-electromenager-cards" });
  };
  // convention du fork : toute carte créée ici s'appelle appliance-<nom>-forked-card (aucune collision possible avec l'amont)
  const FORKED_TAG = /^appliance-[a-z0-9-]+-forked-card$/;
  const define = (tag, Parent, build, name, description, names) => {
    if (!FORKED_TAG.test(tag)) { console.error(`[forked] ${tag} refusée : le type d'une carte du fork doit finir par -forked-card.`); return; }
    if ((window.__acHasReal||customElements.get.bind(customElements))(tag)) return;
    if (!Parent || REQUIRED.some((m) => typeof Parent.prototype[m] !== "function")) {
      console.warn(`[forked] ${tag} désactivée : la carte d'origine est absente ou ses méthodes internes (${REQUIRED.join(", ")}) ont changé.`);
      return;
    }
    (window.__acDefine||customElements.define.bind(customElements))(tag, build(Parent));
    customCard(tag, name, description, names);
  };

  /* ================= TV : ambilight + bouton sommeil ================= */
  define("appliance-tv-forked-card", BASE_TV, (P) => class extends withFork(P, {
    sleepOn: ["screen_on", "standby"], buttonsOn: ["screen_on"], css: CSS_TV, fields: ["ambilight", "ambilight_level", "sleep", "keep_awake"],
    labels: { ambilight: "f_ambilight", ambilight_level: "f_ambilight_level", sleep: "f_sleep", keep_awake: "f_keep_awake" },
    // sleep button: default auto-mode icon ; keep-awake button (press when the TV sleep notification shows): sleep-off icon
    buttons: [{ key: "keep_awake", icon: "mdi:sleep-off", labelKey: "keep_awake_btn", cls: "kaw" }],
  }) {
    // halo : groupe SVG inséré une fois, derrière le dessin de la TV
    _forkBuilt(root) {
      const svg = root.querySelector(".illus svg");
      if (svg) svg.insertAdjacentHTML("afterbegin", AMB_SVG);
    }
    // Ambilight : halo si la TV est allumée et l'interrupteur on ; ambilight_level (number) règle l'intensité, normalisée avec
    // min / max de l'entité (0 à 100 par défaut). Sans niveau, intensité moyenne ; sans interrupteur, un niveau > 0 suffit.
    _compute() {
      const m = super._compute(), c = this._cfg(), S = (id) => (id ? this._hass.states[id] : undefined);
      const aSt = S(c.ambilight), lSt = S(c.ambilight_level), aState = low(aSt);
      let frac = null;
      if (lSt && !BAD.includes(low(lSt))) {
        const v = parseFloat(String(lSt.state).replace(",", ".")), a = lSt.attributes || {};
        const lo = Number.isFinite(Number(a.min)) ? Number(a.min) : 0, hi = Number.isFinite(Number(a.max)) ? Number(a.max) : 100;
        if (Number.isFinite(v) && hi > lo) frac = clamp01((v - lo) / (hi - lo));
      }
      m.ambSt = aSt && ["on", "off"].includes(aState) ? aSt : null;
      m.ambPct = frac != null ? frac * 100 : null;
      m.ambFrac = frac ?? 0.7;
      const on = c.ambilight ? aState === "on" : frac != null;
      m.ambOn = m.status === "screen_on" && on && (frac == null || frac > 0);
      return m;
    }
    _forkRender(m, wrap, root) {
      const c = this._cfg(), hass = this._hass;
      wrap.classList.toggle("amb-on", !!m.ambOn);
      wrap.style.setProperty("--amb", (m.ambFrac ?? 0.7).toFixed(2));
      // tuile Ambilight : niveau (ou On / Off), un clic bascule l'interrupteur ; TV allumée et interrupteur on ou off seulement
      if (c.ambilight && m.status === "screen_on" && m.ambSt) {
        const on = low(m.ambSt) === "on", val = on ? (m.ambPct != null ? `${Math.round(m.ambPct)} %` : tt(hass, "v_on")) : tt(hass, "v_off");
        const label = c.labels && c.labels.ambilight ? String(c.labels.ambilight) : tt(hass, "ambilight");
        addTile(root, `<div class="tile amb-tile ${on ? "on" : ""}" data-entity="${esc(c.ambilight)}" data-toggle="${esc(c.ambilight)}" title="${esc(tt(hass, "toggle_ambilight"))}">
          <span class="val">${esc(val)}</span><span class="lbl"><ha-icon icon="mdi:television-ambient-light"></ha-icon>${esc(label)}</span></div>`);
      }
    }
  }, "Appliance – TV (forked)", "TV card with ambilight halo, ambilight tile and sleep button.",
    { en: "TV (forked)", fr: "Téléviseur (forked)", de: "Fernseher (forked)" });

  /* ================= Ampli home cinéma : bouton sommeil ================= */
  define("appliance-av-receiver-forked-card", BASE_AV, (P) => class extends withFork(P, {
    sleepOn: ["playing", "paused", "muted", "standby"], css: "", fields: ["sleep"], labels: { sleep: "f_sleep" },
  }) {
    // l'ampli allumé affiche « On » au lieu de « En lecture » (le volume et la source après « · » sont conservés)
    _render(m) {
      super._render(m);
      if (!m || m.status !== "playing" || !this._hass) return;
      const span = this.shadowRoot && this.shadowRoot.querySelector(".status span:last-child");
      if (!span) return;
      const rest = span.textContent.indexOf(" · ");
      span.textContent = tt(this._hass, "v_on") + (rest >= 0 ? span.textContent.slice(rest) : "");
    }
  }, "Appliance – AV receiver (forked)", "AV receiver card with a sleep button, status On instead of Playing.",
    { en: "AV receiver (forked)", fr: "Ampli home cinéma (forked)", de: "AV-Receiver (forked)" });

  /* ================= Philips Hue Play HDMI Sync Box ================= */
  // switch = prise connectée (coupée → Off) ; entity = switch d'état du boîtier (on → On, off → Standby) ; sans entity, la puissance
  // de la prise décide (threshold, 3 W par défaut) ; 10 s de « Démarrage » après le passage de la prise de coupée à allumée.
  define("appliance-hue-sync-forked-card", BASE_GEN, (P) => class extends withFork(P, {
    sleepOn: ["powered"], css: CSS_HUE, fields: ["sleep", "button"],
    labels: { entity: "f_entity_hue", switch: "f_switch_hue", button: "f_button_hue", sleep: "f_sleep" },
  }) {
    static getStubConfig(hass) {
      const cfg = super.getStubConfig(hass) || {};
      const ids = Object.keys((hass && hass.states) || {});
      if (!cfg.switch) { const sw = ids.find((i) => i.startsWith("switch.") && /(hue|sync).*(box|sync)|sync_?box/.test(i)); if (sw) cfg.switch = sw; }
      return cfg;
    }
    // button: entity → le bouton on/off de la base pilote le switch d'état (copie de config : la base ne connaît que `switch`)
    setConfig(config) {
      this._fc = config;
      super.setConfig(config && config.button === "entity" && config.entity ? { ...config, switch: config.entity } : config);
    }
    _forkBuilt(root) {
      const svg = root.querySelector(".illus svg");
      if (svg) svg.innerHTML = HUE_SVG;
    }
    _compute() {
      const m = super._compute(), c = this._cfg(), hass = this._hass, S = (id) => (id ? hass.states[id] : undefined);
      const sw = S(c.switch), main = S(c.entity), pw = S(c.power);
      let watts = null;
      if (pw && !BAD.includes(low(pw))) {
        const v = parseFloat(String(pw.state).replace(",", "."));
        if (Number.isFinite(v)) watts = String(pw.attributes && pw.attributes.unit_of_measurement || "").toLowerCase() === "kw" ? v * 1000 : v;
      }
      const thr = Number(c.threshold ?? 3), plugOff = !!sw && low(sw) === "off";
      if (plugOff) m.status = "off";
      else if (main && !BAD.includes(low(main))) m.status = low(main) === "on" ? "powered" : "standby";
      else if (!c.entity && watts !== null) m.status = watts > thr ? "powered" : "standby";
      else m.status = "unavailable";
      // démarrage : 10 s après le passage de la prise de coupée à allumée (LED violette), quel que soit l'état du switch d'état
      if (plugOff) { this._hsWasOff = true; this._hsBootUntil = 0; }
      else if (this._hsWasOff && sw && !BAD.includes(low(sw))) {
        this._hsWasOff = false; this._hsBootUntil = Date.now() + 10000;
        clearTimeout(this._hsBootT); this._hsBootT = setTimeout(() => { if (this._hass) this._render(this._compute()); }, 10100);
      }
      if (!plugOff && this._hsBootUntil && Date.now() < this._hsBootUntil) m.status = "hue_boot";
      return m;
    }
    _forkRender(m, wrap, root) {
      const c = this._cfg(), hass = this._hass;
      wrap.classList.remove("k-generic");
      wrap.classList.add("k-hue_sync");
      const nm = root.querySelector(".name");
      if (nm && !c.name) nm.textContent = tt(hass, "hue_sync");
      if (m.status === "hue_boot") { const t = root.querySelector(".status span:nth-child(2)"); if (t) t.textContent = tt(hass, "hue_boot"); }
    }
  }, "Appliance – Hue Sync Box (forked)", "Philips Hue Play HDMI Sync Box: plug + status switch, LED states, sleep button.",
    { en: "Hue Sync Box (forked)" });

  /* ================= TV box (Xiaomi TV Box S, vue de trois quarts) =================
     Carte jumelle de la Hue Sync Box, mais INDÉPENDANTE : sa propre copie de la logique, de la CSS et du dessin ; seul l'outillage
     commun (withFork, define, customCard, T…) est partagé. Même sémantique : switch = prise (coupée → Off), entity = switch d'état
     de la box (on → On, off → Standby), 10 s de « Démarrage » (LED violette) après le passage de la prise de coupée à allumée. */
  const CSS_TVBOX = `
/* voyant en façade : éteint sombre, rouge en veille, violet pendant les 10 s de démarrage, blanc allumé */
.k-tv_box .tb-led { fill: none; stroke: #2a2f35; stroke-width: 1.7; stroke-linecap: round; transition: stroke .4s; }
.k-tv_box .tb-halo { opacity: 0; transition: opacity .4s; }
.k-tv_box.st-standby .tb-led { stroke: #ff3b30; filter: drop-shadow(0 0 1.6px #ff3b30); }
.k-tv_box.st-hue_boot .tb-led { stroke: #b46bff; filter: drop-shadow(0 0 2px #b46bff); animation: ac-pulse 1.6s ease-in-out infinite; }
.k-tv_box.st-powered .tb-led { stroke: #fff; filter: drop-shadow(0 0 2px #fff); }
.k-tv_box.st-powered .tb-halo { opacity: .55; }
.vol-tile { cursor: pointer; }
/* tuile Remote : icône + texte sur une seule ligne, centrés */
.remote-tile { justify-content: center; }
.remote-tile .val { display: flex; align-items: center; justify-content: center; gap: 6px; }
.remote-tile .val ha-icon { --mdc-icon-size: 18px; flex: none; }
.remote-tile .val span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }`;

  // Xiaomi TV Box S : galet noir mat très plat, « carré arrondi » à grands coins, bord biseauté, voyant blanc au centre de la face avant.
  // Dessin vectoriel d'après deux photos du produit (devant, dessus) ; aucun logo, aucune image embarquée.
  const TVBOX_SVG = (() => {
    const f = (n) => (Math.round(n * 10) / 10).toString();
    // polygone fermé à coins arrondis (courbes quadratiques) : r = longueur d'arrondi le long de chaque arête
    const roundPoly = (pts, r) => {
      const n = pts.length; let d = "";
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
        const v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
        const l1 = Math.hypot(v1[0], v1[1]), l2 = Math.hypot(v2[0], v2[1]), k1 = Math.min(r, l1 / 2) / l1, k2 = Math.min(r, l2 / 2) / l2;
        d += `${i ? "L" : "M"}${f(p1[0] + v1[0] * k1)} ${f(p1[1] + v1[1] * k1)}Q${f(p1[0])} ${f(p1[1])} ${f(p1[0] + v2[0] * k2)} ${f(p1[1] + v2[1] * k2)}`;
      }
      return d + "Z";
    };
    const H = 8, R = 24; // épaisseur et arrondi des coins (galet très plat, coins très arrondis)
    const top = [[8, 64], [60, 42], [112, 64], [60, 86]]; // gauche, fond, droite, avant (vue de trois quarts, ~2,4 fois plus large que haut)
    const at = (dy) => roundPoly(top.map((p) => [p[0], p[1] + dy]), R);
    // épaisseur : copies empilées de la forme, de bas en haut (le dégradé horizontal éclaire la gauche, assombrit la droite)
    const stack = Array.from({ length: H }, (_, i) => `<path d="${at(H - i)}" fill="url(#fktbside)"/>`).join("");
    const inner = roundPoly([[18, 64], [60, 46], [102, 64], [60, 82]], R - 4);
    const led = [23.6, 74.6]; // au tiers de l'arête avant gauche (comme la photo), à mi-épaisseur
    return `
<defs>
<radialGradient id="fktbsh"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="fktbside" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="112" y2="0"><stop offset="0" stop-color="#2d2f32"/><stop offset=".55" stop-color="#17181a"/><stop offset="1" stop-color="#070708"/></linearGradient>
<linearGradient id="fktbtop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b3d40"/><stop offset=".45" stop-color="#232426"/><stop offset="1" stop-color="#131415"/></linearGradient>
<radialGradient id="fktbled"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<g transform="translate(0 -2.4)">
<ellipse cx="60" cy="87.1" rx="54" ry="3.6" fill="url(#fktbsh)"/>
<g class="tb-box">
  ${stack}
  <path d="${at(0)}" fill="url(#fktbtop)" stroke="#4b525b" stroke-opacity=".75" stroke-width=".7" stroke-linejoin="round"/>
  <path d="${inner}" fill="none" stroke="#fff" stroke-opacity=".10" stroke-width=".8"/>
  <path d="M26 58Q42 50 58 47" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2" stroke-linecap="round"/>
  <circle class="tb-halo" cx="${led[0]}" cy="${led[1]}" r="6" fill="url(#fktbled)"/>
  <path class="tb-led" d="M${f(led[0] - 2.2)} ${f(led[1] - 0.9)}L${f(led[0] + 2.2)} ${f(led[1] + 0.9)}"/>
</g>
</g>`;
  })();

  // switch = prise connectée (coupée → Off) ; entity = switch d'état de la box (on → On, off → Standby) ; sans entity, la puissance de
  // la prise décide (threshold, 3 W par défaut) ; 10 s de « Démarrage » après le passage de la prise de coupée à allumée.
  define("appliance-tv-box-forked-card", BASE_GEN, (P) => class extends withFork(P, {
    sleepOn: ["powered"], css: CSS_TVBOX, fields: ["sleep", "button"],
    labels: { entity: "f_entity_hue", switch: "f_switch_hue", button: "f_button_hue", sleep: "f_sleep" },
  }) {
    static getStubConfig(hass) {
      const cfg = super.getStubConfig(hass) || {};
      const ids = Object.keys((hass && hass.states) || {});
      if (!cfg.switch) { const sw = ids.find((i) => i.startsWith("switch.") && /tv_?box|shield|freebox|xiaomi/.test(i)); if (sw) cfg.switch = sw; }
      return cfg;
    }
    // button: entity → le bouton on/off de la base pilote le switch d'état (copie de config : la base ne connaît que `switch`)
    setConfig(config) {
      this._fc = config;
      super.setConfig(config && config.button === "entity" && config.entity ? { ...config, switch: config.entity } : config);
    }
    _forkBuilt(root) {
      const svg = root.querySelector(".illus svg");
      if (svg) svg.innerHTML = TVBOX_SVG;
    }
    _compute() {
      const m = super._compute(), c = this._cfg(), hass = this._hass, S = (id) => (id ? hass.states[id] : undefined);
      const sw = S(c.switch), main = S(c.entity), pw = S(c.power);
      let watts = null;
      if (pw && !BAD.includes(low(pw))) {
        const v = parseFloat(String(pw.state).replace(",", "."));
        if (Number.isFinite(v)) watts = String(pw.attributes && pw.attributes.unit_of_measurement || "").toLowerCase() === "kw" ? v * 1000 : v;
      }
      const thr = Number(c.threshold ?? 3), plugOff = !!sw && low(sw) === "off";
      if (plugOff) m.status = "off";
      // entity peut être un media_player (ex. Android TV Remote) : éteint / veille → Standby, sinon allumé
      else if (main && !BAD.includes(low(main))) m.status = main.entity_id.startsWith("media_player.") ? (["off", "standby"].includes(low(main)) ? "standby" : "powered") : low(main) === "on" ? "powered" : "standby";
      else if (!c.entity && watts !== null) m.status = watts > thr ? "powered" : "standby";
      else m.status = "unavailable";
      // démarrage : 10 s après le passage de la prise de coupée à allumée (LED violette), quel que soit l'état du switch d'état
      if (plugOff) { this._tbWasOff = true; this._tbBootUntil = 0; }
      else if (this._tbWasOff && sw && !BAD.includes(low(sw))) {
        this._tbWasOff = false; this._tbBootUntil = Date.now() + 10000;
        clearTimeout(this._tbBootT); this._tbBootT = setTimeout(() => { if (this._hass) this._render(this._compute()); }, 10100);
      }
      if (!plugOff && this._tbBootUntil && Date.now() < this._tbBootUntil) m.status = "hue_boot";
      return m;
    }
    _forkRender(m, wrap, root) {
      const c = this._cfg(), hass = this._hass;
      wrap.classList.remove("k-generic");
      wrap.classList.add("k-tv_box");
      const nm = root.querySelector(".name");
      if (nm && !c.name) nm.textContent = tt(hass, "tv_box");
      if (m.status === "hue_boot") { const t = root.querySelector(".status span:nth-child(2)"); if (t) t.textContent = tt(hass, "hue_boot"); }
      // entity = media_player, box allumée : tuile volume (comme appliance-tv-box-card ; 0 % en sourdine ; show_volume: false la masque)
      // et tuile « Commandes » (mdi:remote) qui ouvre la fenêtre du media_player ; show_remote: false la masque
      const mp = c.entity ? hass.states[c.entity] : null, at = (mp && mp.attributes) || {};
      if (m.status === "powered" && mp && c.entity.startsWith("media_player.")) {
        const v = Number(at.volume_level), muted = !!at.is_volume_muted;
        if (at.volume_level != null && Number.isFinite(v) && c.show_volume !== false) addTile(root, `<div class="tile vol-tile" data-mute="${esc(c.entity)}" title="${esc(tt(hass, "toggle_mute"))}">
          <span class="val">${muted ? 0 : Math.round(v * 100)} %</span><span class="lbl"><ha-icon icon="${muted ? "mdi:volume-off" : "mdi:volume-high"}"></ha-icon>${esc(tt(hass, "volume"))}</span></div>`);
        if (c.show_remote !== false) addTile(root, `<div class="tile remote-tile" data-entity="${esc(c.entity)}">
          <span class="val"><ha-icon icon="mdi:remote"></ha-icon><span>${esc(tt(hass, "remote"))}</span></span></div>`);
      }
    }
  }, "Appliance – TV box (forked)", "TV box: plug + status switch, LED states, sleep button (same options as the Hue Sync Box card).",
    { en: "TV box (forked)", fr: "Box TV (forked)", de: "TV-Box (forked)" });
  /* ================= Prise connectée : minuteur Simple Timer ================= */
  // timer = capteur « Runtime » d'une instance de l'intégration Simple Timer (ArikShemesh/ha-simple-timer). Prise allumée : curseur de durée
  // (un relâchement démarre le minuteur : simple_timer.start_timer, durée en minutes) et heure d'arrêt (attribut timer_finishes_at).
  const CSS_TIMER = `
.tile.tm-tile { grid-column: 1 / -1; cursor: default; }
.tm-end { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--secondary-text-color); min-width: 0; }
.tm-end span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tm-slider { --pct: 50%; width: 100%; height: 16px; margin: 2px 0 4px; background: none; cursor: pointer; -webkit-appearance: none; appearance: none; }
.tm-slider::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--primary-color) var(--pct), rgba(127, 127, 127, .35) var(--pct)); }
.tm-slider::-moz-range-track { height: 4px; border-radius: 2px; background: rgba(127, 127, 127, .35); }
.tm-slider::-moz-range-progress { height: 4px; border-radius: 2px; background: var(--primary-color); }
.tm-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; margin-top: -6px; border-radius: 50%; border: 0; background: var(--primary-color); box-shadow: 0 0 0 0 transparent; }
.tm-slider::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; border: 0; background: var(--primary-color); }
.tm-slider:focus-visible { outline: none; }
.tm-slider:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 5px color-mix(in srgb, var(--primary-color) 25%, transparent); }`;
  const fmtDate = (d, f) => {
    const p2 = (n) => String(n).padStart(2, "0");
    return String(f || "YYYY-MM-DD HH:mm").replace(/YYYY|MM|DD|HH|mm/g, (t) => ({ YYYY: d.getFullYear(), MM: p2(d.getMonth() + 1), DD: p2(d.getDate()), HH: p2(d.getHours()), mm: p2(d.getMinutes()) }[t]));
  };
  define("appliance-smart-plug-forked-card", BASE_SP, (P) => class extends withFork(P, {
    sleepOn: [], css: CSS_TIMER, fields: ["timer"], labels: { timer: "f_timer" },
  }) {
    // durée mémorisée par minuteur dans le navigateur (l'intégration n'a pas d'entité number pour la durée)
    _tmKey() { return `ac-forked-timer:${this._cfg().timer}`; }
    _tmDuration() {
      const c = this._cfg(), min = Number(c.timer_min ?? 5), max = Number(c.timer_max ?? 240);
      let v = Number(c.timer_default ?? 120);
      try { const s = Number(localStorage.getItem(this._tmKey())); if (s > 0) v = s; } catch (e) { /* stockage indisponible */ }
      return Math.min(max, Math.max(min, v));
    }
    // minutes restantes du minuteur en cours (arrondies au-dessus) : calculées depuis timer_finishes_at pour rester à jour entre deux
    // mises à jour du capteur ; en pause, attribut timer_remaining (secondes) ; null si aucun minuteur n'est en cours
    _tmRemaining() {
      const c = this._cfg(), st = c.timer && this._hass && this._hass.states[c.timer], at = st && st.attributes;
      if (!at) return null;
      if (at.timer_state === "active") {
        const d = at.timer_finishes_at ? new Date(at.timer_finishes_at).getTime() : NaN;
        if (Number.isFinite(d)) return d > Date.now() ? Math.ceil((d - Date.now()) / 60000) : null;
      }
      if (at.timer_state === "paused" && Number(at.timer_remaining) > 0) return Math.ceil(Number(at.timer_remaining) / 60);
      return null;
    }
    // curseur : durée restante si un minuteur tourne (la plage s'étend au besoin), sinon durée mémorisée / par défaut
    _tmSync() {
      const a = this._tmSlTile, sl = a && a.querySelector("#tmsl");
      if (!sl || this._tmDrag) return;
      const c = this._cfg(), rem = this._tmRemaining();
      sl.min = c.timer_min ?? 5; sl.step = c.timer_step ?? 1;
      sl.max = Math.max(Number(c.timer_max ?? 240), rem || 0);
      sl.value = rem != null ? Math.max(Number(sl.min), rem) : this._tmDuration();
      a.querySelector("#tmval").textContent = `${sl.value} min`;
      this._tmPct();
    }
    // rafraîchit le curseur toutes les 5 s tant qu'un minuteur tourne (le capteur ne change pas à chaque minute)
    _tmTimer(on) {
      if (on && !this._tmIv) this._tmIv = setInterval(() => this._tmSync(), 5000);
      else if (!on && this._tmIv) { clearInterval(this._tmIv); this._tmIv = null; }
    }
    disconnectedCallback() { this._tmTimer(false); if (super.disconnectedCallback) super.disconnectedCallback(); }
    // deux tuiles persistantes (le curseur garde sa position quand la carte d'origine reconstruit la zone des tuiles) : durée et heure d'arrêt
    _forkBuilt(root) {
      if (this._tmSlTile) return;
      const mk = (html) => { const d = document.createElement("div"); d.className = "tile tm-tile"; d.innerHTML = html; return d; };
      this._tmSlTile = mk(`<input type="range" class="tm-slider" id="tmsl"><span class="lbl"><ha-icon icon="mdi:timer-outline"></ha-icon><span><span id="tmlbl"></span> : <span id="tmval"></span></span></span>`);
      this._tmSlTile.addEventListener("click", (ev) => ev.stopPropagation());
      const sl = this._tmSlTile.querySelector("#tmsl"), val = this._tmSlTile.querySelector("#tmval");
      const pct = () => sl.style.setProperty("--pct", `${((sl.value - sl.min) / ((sl.max - sl.min) || 1)) * 100}%`);
      sl.addEventListener("pointerdown", () => { this._tmDrag = true; });
      const endDrag = () => { this._tmDrag = false; };
      sl.addEventListener("pointerup", endDrag); sl.addEventListener("pointercancel", endDrag);
      sl.addEventListener("input", () => { val.textContent = `${sl.value} min`; pct(); });
      this._tmPct = pct;
      sl.addEventListener("change", () => {
        this._tmDrag = false;
        const c = this._cfg(), v = Number(sl.value);
        try { localStorage.setItem(this._tmKey(), String(v)); } catch (e) { /* ignore */ }
        // comme la carte officielle de l'intégration : entry_id (attribut du capteur Runtime) + durée et unité ; à défaut, entity_id
        const st = c.timer && this._hass && this._hass.states[c.timer], eid = st && st.attributes && st.attributes.entry_id;
        if (st) this._hass.callService("simple_timer", "start_timer", { ...(eid ? { entry_id: eid } : { entity_id: c.timer }), duration: v, unit: "min" });
      });
    }
    _forkRender(m, wrap, root) {
      const c = this._cfg(), hass = this._hass, stats = root.getElementById("stats"), info = root.getElementById("info");
      const st = c.timer ? hass.states[c.timer] : null, a = this._tmSlTile;
      if (!a || !stats) return;
      // prise éteinte : la durée mémorisée est oubliée, le curseur repart sur timer_default à la prochaine mise sous tension
      if (c.timer && m.status === "off") { try { localStorage.removeItem(this._tmKey()); } catch (e) { /* ignore */ } }
      if (!(st && ["powered", "standby"].includes(m.status))) { a.remove(); this._tmTimer(false); return; }
      a.querySelector("#tmlbl").textContent = tt(hass, "timer_duration");
      this._tmSync();
      this._tmTimer(this._tmRemaining() != null);
      // curseur de durée : toujours la première tuile
      if (stats.firstChild !== a) stats.insertBefore(a, stats.firstChild);
      stats.style.display = "";
      // heure d'arrêt : une ligne sous l'état (recréée à chaque rendu, la carte d'origine reconstruit l'en-tête), seulement si un minuteur tourne
      const fin = st.attributes && st.attributes.timer_finishes_at, d = fin ? new Date(fin) : null, status = info && info.querySelector(".status");
      if (info) info.querySelectorAll(".tm-end").forEach((e) => e.remove());
      if (status && d && Number.isFinite(d.getTime())) {
        status.insertAdjacentHTML("afterend", `<div class="tm-end"><span>${esc(tt(hass, "timer_end"))} ${esc(fmtDate(d, c.timer_format))}</span></div>`);
      }
    }
  }, "Appliance – Smart plug (forked)", "Smart plug card with a Simple Timer duration slider and turn-off time.",
    { en: "Smart plug (forked)", fr: "Prise connectée (forked)", de: "Smarte Steckdose (forked)" });
})();
