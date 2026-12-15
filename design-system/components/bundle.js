/* @ds-bundle: {"format":4,"namespace":"PokerArena","components":[{"name":"ArenaRoot"},{"name":"NavBar"},{"name":"Button"},{"name":"Input"},{"name":"Badge"},{"name":"Chip"},{"name":"Avatar"},{"name":"PlayingCard"},{"name":"Deck"},{"name":"Seat"},{"name":"TicketPanel"},{"name":"ArgueItem"},{"name":"Timer"},{"name":"Toast"},{"name":"Modal"},{"name":"ThemeShowcase"},{"name":"ChipStack"},{"name":"ChipPot"},{"name":"WinnerWindow"},{"name":"Confetti"},{"name":"ResultsPopup"},{"name":"ArguePopup"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState, useContext = React.useContext, useEffect = React.useEffect, useRef = React.useRef, useId = React.useId;

  var THEMES = [
    { id: 'arena', name: 'Arena' },
    { id: 'felt', name: 'Felt' },
    { id: 'arcade', name: 'Arcade' },
    { id: 'calm', name: 'Calm' }
  ];
  var ACCENTS = [
    { id: 'indigo', name: 'Indigo', swatch: '#4B3FE0' },
    { id: 'pink', name: 'Pink', swatch: '#B8185F' },
    { id: 'teal', name: 'Teal', swatch: '#0B6E66' },
    { id: 'orange', name: 'Orange', swatch: '#A6470A' },
    { id: 'green', name: 'Green', swatch: '#17703A' },
    { id: 'blue', name: 'Blue', swatch: '#1D5FCC' }
  ];
  var DECKS = {
    hours: ['1', '2', '3', '5', '8', '13', '21', '34', '?', 'coffee'],
    fibonacci: ['0', '1', '2', '3', '5', '8', '13', '21', '34', '?'],
    tshirt: ['XS', 'S', 'M', 'L', 'XL', '?']
  };

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
    return out.join(' ');
  }
  function omit(obj, keys) {
    var out = {};
    for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k) && keys.indexOf(k) < 0) out[k] = obj[k];
    return out;
  }

  function Icon(props) {
    var paths = {
      check: 'M5 12.5l4.5 4.5L19 7.5',
      alert: 'M12 8v5M12 16.5v.5M10.3 3.9L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
      lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z',
      globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9',
      up: 'M12 19V5M6 11l6-6 6 6',
      down: 'M12 5v14M6 13l6 6 6-6',
      x: 'M6 6l12 12M18 6L6 18',
      sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
      moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
      clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2',
      crown: 'M4 18h16M4 18L3 7l5 4 4-6 4 6 5-4-1 11',
      dot: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
      coffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3',
      menu: 'M4 7h16M4 12h16M4 17h16'
    };
    return h('svg', {
      className: cx('Icon_root', props.className), viewBox: '0 0 24 24', width: props.size || 16, height: props.size || 16,
      fill: props.name === 'dot' ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: 2,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false'
    }, h('path', { d: paths[props.name] || paths.dot }));
  }

  var COFFEE = 'coffee';
  function face(value, px) { return value === COFFEE ? h(Icon, { name: 'coffee', size: px }) : value; }
  function spoken(value, unit) {
    if (value === COFFEE) return 'Coffee break';
    if (value === '?') return 'Not sure';
    if (!unit || unit === 'none') return value;
    return value + ' ' + (Number(value) === 1 ? unit.replace(/s$/, '') : unit);
  }

  var ArenaContext = React.createContext(null);
  function useArena() {
    var ctx = useContext(ArenaContext);
    return ctx || { theme: 'arena', mode: 'light', accent: undefined, setTheme: function () {}, setMode: function () {}, setAccent: function () {} };
  }

  function ArenaRoot(props) {
    var t = useState(props.theme || 'arena'), m = useState(props.mode || 'light'), a = useState(props.accent);
    var onChange = props.onChange;
    function wrap(setter, key) {
      return function (v) {
        setter(v);
        if (onChange) {
          var next = { theme: t[0], mode: m[0], accent: a[0] };
          next[key] = v;
          onChange(next);
        }
      };
    }
    var value = { theme: t[0], mode: m[0], accent: a[0], setTheme: wrap(t[1], 'theme'), setMode: wrap(m[1], 'mode'), setAccent: wrap(a[1], 'accent') };
    var Tag = props.as || 'div';
    return h(ArenaContext.Provider, { value: value },
      h(Tag, {
        className: cx('arena', 'ArenaRoot_root', 'reduced-motion', props.className),
        'data-theme': value.theme, 'data-mode': value.mode, 'data-accent': value.accent || undefined, style: props.style
      }, props.children));
  }

  function Button(props) {
    var variant = props.variant || 'primary', size = props.size || 'md';
    var iconOnly = props.icon && (props.children === undefined || props.children === null);
    var className = cx('Button_root', 'Button_' + variant, 'Button_' + size, iconOnly && 'Button_iconOnly', 'focus-ring', props.className);
    var rest = omit(props, ['variant', 'size', 'icon', 'className', 'children', 'href', 'disabled', 'type']);
    var kids = [props.icon ? h('span', { key: 'i', className: 'Button_icon', 'aria-hidden': 'true' }, props.icon) : null,
      props.children !== undefined && props.children !== null ? h('span', { key: 'l', className: 'Button_label' }, props.children) : null];
    if (props.href !== undefined) {
      return h('a', Object.assign({}, rest, {
        className: className, href: props.disabled ? undefined : props.href,
        'aria-disabled': props.disabled ? 'true' : undefined, role: props.disabled ? 'link' : undefined
      }), kids);
    }
    return h('button', Object.assign({}, rest, { className: className, type: props.type || 'button', disabled: props.disabled }), kids);
  }

  function Input(props) {
    var autoId = useId();
    var id = props.id || autoId, hintId = id + '-hint', errId = id + '-error';
    var rest = omit(props, ['label', 'hint', 'error', 'className', 'id']);
    var describedBy = cx(props.hint && hintId, props.error && errId) || undefined;
    return h('div', { className: cx('Input_root', props.error && 'Input_invalid', props.className) },
      h('label', { className: 'Input_label', htmlFor: id }, props.label),
      h('input', Object.assign({ type: 'text' }, rest, {
        id: id, className: 'Input_field focus-ring', 'aria-invalid': props.error ? 'true' : undefined, 'aria-describedby': describedBy
      })),
      props.hint ? h('p', { id: hintId, className: 'Input_hint' }, props.hint) : null,
      props.error ? h('p', { id: errId, className: 'Input_error' }, h(Icon, { name: 'alert', size: 14 }), props.error) : null);
  }

  var BADGE_DEFAULTS = {
    neutral: [null, null], success: ['check', 'Done'], warning: ['alert', 'Check'], danger: ['alert', 'Error'],
    live: ['dot', 'Voting now'], 'invite-only': ['lock', 'Invite only'], public: ['globe', 'Public'],
    high: ['up', 'High'], low: ['down', 'Low']
  };
  function Badge(props) {
    var tone = props.tone || 'neutral', d = BADGE_DEFAULTS[tone] || BADGE_DEFAULTS.neutral;
    var icon = props.icon === false ? null : d[0];
    return h('span', { className: cx('Badge_root', 'pill', 'Badge_' + tone, props.className) },
      icon ? h(Icon, { name: icon, size: 14 }) : null,
      h('span', null, props.children !== undefined ? props.children : d[1]));
  }

  function Chip(props) {
    var label = props.children;
    return h('span', { className: cx('Chip_root', 'pill', props.onClick && 'Chip_toggle', props.selected && 'Chip_selected', props.className) },
      props.onClick
        ? h('button', { type: 'button', className: 'Chip_main focus-ring', onClick: props.onClick, 'aria-pressed': props.selected ? 'true' : 'false' }, label)
        : h('span', { className: 'Chip_main' }, label),
      props.onRemove ? h('button', {
        type: 'button', className: 'Chip_remove focus-ring', onClick: props.onRemove,
        'aria-label': 'Remove ' + (typeof label === 'string' ? label : 'item')
      }, h(Icon, { name: 'x', size: 14 })) : null);
  }

  var AVATAR_SIZES = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80 };
  var AVATAR_TONES = ['accent', 'accent-2', 'success', 'warning', 'card-back', 'low-fg'];
  function hash(str) {
    var n = 2166136261;
    for (var i = 0; i < str.length; i++) { n ^= str.charCodeAt(i); n = Math.imul(n, 16777619); }
    return n >>> 0;
  }
  function Avatar(props) {
    var seed = String(props.seed || props.name || 'player'), n = hash(seed), px = AVATAR_SIZES[props.size || 'md'] || 40;
    var tone = AVATAR_TONES[n % AVATAR_TONES.length], eyes = (n >>> 3) % 3, mouth = (n >>> 6) % 3, hair = (n >>> 9) % 3;
    var hairD = ['M8 18c2-9 22-9 24 0c-4-3-20-3-24 0z', 'M9 16c0-8 22-8 22 0h-4l-2-3-3 3-3-3-3 3z', 'M8 20c-1-11 25-11 24 0c-3-6-9-4-12-7-3 3-9 1-12 7z'][hair];
    var eyeEls = [
      [h('circle', { key: 'a', cx: 15, cy: 21, r: 2.5 }), h('circle', { key: 'b', cx: 25, cy: 21, r: 2.5 })],
      [h('rect', { key: 'a', x: 13, y: 20, width: 5, height: 3, rx: 1.2 }), h('rect', { key: 'b', x: 22, y: 20, width: 5, height: 3, rx: 1.2 })],
      [h('path', { key: 'a', d: 'M13 22q2-3 4 0', fill: 'none', strokeWidth: 2.4 }), h('path', { key: 'b', d: 'M23 22q2-3 4 0', fill: 'none', strokeWidth: 2.4 })]
    ][eyes];
    var mouthD = ['M15 27q5 4 10 0', 'M16 28h8', 'M15 26q5 6 10 0z'][mouth];
    return h('span', {
      className: cx('Avatar_root', props.className), style: { width: px, height: px, '--tone': 'var(--' + tone + ')' },
      role: props.name ? 'img' : undefined, 'aria-label': props.name || undefined, 'aria-hidden': props.name ? undefined : 'true'
    }, h('svg', { viewBox: '0 0 40 40', width: px, height: px, focusable: 'false', 'aria-hidden': 'true' },
      h('circle', { className: 'Avatar_face', cx: 20, cy: 20, r: 18.5 }),
      h('path', { className: 'Avatar_hair', d: hairD }),
      h('g', { className: 'Avatar_features' }, eyeEls),
      h('path', { className: 'Avatar_mouth', d: mouthD }),
      h('circle', { className: 'Avatar_ring', cx: 20, cy: 20, r: 18.5 })));
  }

  var CARD_ICON = { xs: 14, sm: 20, md: 30, lg: 42 };
  var CARD_LABELS = { voted: 'Voted', consensus: 'Consensus', high: 'High', low: 'Low', selected: 'Selected' };
  function PlayingCard(props) {
    var state = props.state || 'default', size = props.size || 'md';
    var faceDown = state === 'face-down' || state === 'voted';
    var label = CARD_LABELS[state];
    var aria = faceDown ? (state === 'voted' ? 'Card face down, voted' : 'Card face down') : 'Card ' + spoken(props.value) + (label ? ', ' + label : '');
    var body = [
      h('span', { key: 'in', className: 'PlayingCard_inner', 'aria-hidden': 'true' },
        h('span', { className: 'PlayingCard_back' }),
        h('span', { className: 'PlayingCard_face' },
          h('span', { className: 'PlayingCard_corner' }, face(props.value, 12)),
          h('span', { className: 'PlayingCard_value' }, face(props.value, CARD_ICON[size] || 30)),
          h('span', { className: 'PlayingCard_corner PlayingCard_corner-br' }, face(props.value, 12)))),
      label ? h('span', { key: 'l', className: cx('PlayingCard_tag', 'pill', 'PlayingCard_tag-' + state), 'aria-hidden': 'true' }, label) : null
    ];
    var common = {
      className: cx('PlayingCard_root', 'PlayingCard_' + size, 'PlayingCard_' + state, faceDown && 'PlayingCard_down', props.className),
      style: props.index !== undefined ? { '--i': props.index } : undefined
    };
    if (props.onClick) {
      return h('button', Object.assign(common, {
        type: 'button', className: cx(common.className, 'focus-ring'), onClick: props.onClick,
        'aria-pressed': state === 'selected' ? 'true' : 'false', 'aria-label': aria
      }), body);
    }
    return h('span', Object.assign(common, { role: 'img', 'aria-label': aria }), body);
  }

  function Deck(props) {
    var autoName = useId();
    var values = props.values || DECKS[props.deck || 'hours'] || DECKS.hours;
    var inner = useState(props.defaultValue);
    var controlled = props.value !== undefined;
    var current = controlled ? props.value : inner[0];
    function pick(v) {
      if (!controlled) inner[1](v);
      if (props.onChange) props.onChange(v);
    }
    var unit = props.unit || (props.deck === 'fibonacci' ? 'points' : props.deck === 'tshirt' ? 'none' : 'hours');
    var last = Math.max(1, values.length - 1);
    return h('fieldset', { className: cx('Deck_root', props.className), disabled: props.disabled },
      h('legend', { className: 'Deck_legend' }, props.legend || (unit === 'none' ? 'Your estimate' : 'Your estimate (' + unit + ')')),
      h('div', { className: 'Deck_row', style: { '--n': last, '--fan': (5 / last).toFixed(2) + 'deg' } }, values.map(function (v, i) {
        var checked = current === v;
        return h('label', { key: v, className: 'Deck_option', style: { '--i': i } },
          h('input', {
            type: 'radio', className: 'visually-hidden Deck_input', name: props.name || autoName, value: v,
            checked: checked, onChange: function () { pick(v); }
          }),
          h('span', { className: cx('Deck_card', checked && 'Deck_card-checked'), 'aria-hidden': 'true' },
            h('span', { className: 'Deck_corner' }, face(v, 11)), h('span', { className: 'Deck_value' }, face(v, 24)),
            h('span', { className: 'Deck_corner Deck_corner-br' }, face(v, 11))),
          h('span', { className: 'visually-hidden' }, spoken(v, unit)));
      })));
  }

  var SEAT_STATUS = { idle: 'Waiting', thinking: 'Thinking', voted: 'Voted', away: 'Away' };
  function Seat(props) {
    var state = props.state || 'idle';
    var result = props.result;
    var status = state === 'revealed' ? (result === 'consensus' ? 'Consensus' : result === 'high' ? 'High' : result === 'low' ? 'Low' : 'Revealed') : SEAT_STATUS[state];
    var cardState = state === 'revealed' ? (result || 'revealed') : state === 'voted' ? 'voted' : null;
    return h('div', {
      className: cx('Seat_root', 'Seat_' + state, result && 'Seat_' + result, props.you && 'Seat_you', props.className),
      style: props.index !== undefined ? { '--i': props.index } : undefined
    },
      h('div', { className: 'Seat_card' }, cardState
        ? h(PlayingCard, { state: cardState, value: props.value, size: 'sm', index: props.index })
        : h('span', { className: 'Seat_slot', 'aria-hidden': 'true' })),
      h('div', { className: 'Seat_avatarRow' },
        h('div', { className: 'Seat_avatar' }, h(Avatar, { seed: props.seed || props.name, size: 'lg' }),
          props.host ? h('span', { className: 'Seat_host', title: 'Host' }, h(Icon, { name: 'crown', size: 14 }), h('span', { className: 'visually-hidden' }, 'Host')) : null),
        props.chips !== undefined ? h(ChipStack, { balance: props.chips, delta: props.chipDelta, compact: true, owner: props.chipOwner !== undefined ? props.chipOwner : (props.seed || props.name) }) : null),
      h('div', { className: 'Seat_name' }, props.name, props.you ? h('span', { className: 'Seat_youTag pill' }, 'You') : null),
      h('div', { className: 'Seat_status' }, state === 'thinking' ? h('span', { className: 'Seat_dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')) : null, status));
  }

  function TicketPanel(props) {
    return h('section', { className: cx('TicketPanel_root', 'hard-shadow-sm', props.className), 'aria-label': props.ticketKey ? 'Ticket ' + props.ticketKey : 'Ticket' },
      h('div', { className: 'TicketPanel_head' },
        props.href ? h('a', { className: 'TicketPanel_key focus-ring', href: props.href }, props.ticketKey) : h('span', { className: 'TicketPanel_key' }, props.ticketKey),
        props.status ? h(Badge, { tone: props.statusTone || 'live' }, props.status) : null),
      h('h2', { className: 'TicketPanel_title' }, props.title),
      props.description ? h('p', { className: 'TicketPanel_desc' }, props.description) : null,
      props.children ? h('div', { className: 'TicketPanel_body' }, props.children) : null);
  }

  function ArgueItem(props) {
    return h('article', { className: cx('ArgueItem_root', props.outlier && 'ArgueItem_' + props.outlier, props.className), style: props.index !== undefined ? { '--i': props.index } : undefined },
      h(Avatar, { seed: props.seed || props.name, size: 'md' }),
      h('div', { className: 'ArgueItem_main' },
        h('div', { className: 'ArgueItem_head' },
          h('span', { className: 'ArgueItem_name' }, props.name),
          h('span', { className: 'ArgueItem_value' }, props.value),
          props.outlier ? h(Badge, { tone: props.outlier }) : null),
        h('p', { className: 'ArgueItem_reason' }, props.reason)));
  }

  function Timer(props) {
    var s = Math.max(0, Math.floor(props.seconds || 0));
    var text = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    var low = s <= (props.lowAt !== undefined ? props.lowAt : 30);
    return h('div', { className: cx('Timer_root', 'pill', low && 'Timer_low', props.className), role: 'timer', 'aria-label': (props.label || 'Time left') + ' ' + text },
      h(Icon, { name: low ? 'alert' : 'clock', size: 16 }),
      h('span', { className: 'Timer_value' }, text),
      low ? h('span', { className: 'Timer_note' }, 'Low') : null);
  }

  var TOAST_ICONS = { neutral: 'dot', success: 'check', warning: 'alert', danger: 'alert' };
  function Toast(props) {
    var tone = props.tone || 'neutral';
    return h('div', { className: cx('Toast_root', 'hard-shadow-sm', 'Toast_' + tone, props.className), role: tone === 'danger' ? 'alert' : 'status' },
      h('span', { className: 'Toast_icon' }, h(Icon, { name: TOAST_ICONS[tone], size: 18 })),
      h('div', { className: 'Toast_main' },
        props.title ? h('p', { className: 'Toast_title' }, props.title) : null,
        props.children ? h('p', { className: 'Toast_body' }, props.children) : null),
      props.onClose ? h('button', { type: 'button', className: 'Toast_close focus-ring', onClick: props.onClose, 'aria-label': 'Dismiss' }, h(Icon, { name: 'x', size: 16 })) : null);
  }

  function Modal(props) {
    var titleId = useId(), ref = useRef(null), headRef = useRef(null);
    var open = !!props.open, inline = !!props.inline, onClose = props.onClose;
    useEffect(function () {
      var d = ref.current;
      if (!d || inline) return;
      if (open && !d.open) {
        if (d.showModal) d.showModal(); else d.setAttribute('open', '');
        if (headRef.current) headRef.current.focus();
      } else if (!open && d.open) d.close();
    }, [open, inline]);
    useEffect(function () {
      var d = ref.current;
      return function () { if (d && d.open && d.close) d.close(); };
    }, []);
    var panel = open ? h('div', { className: cx('Modal_root', 'hard-shadow', props.className), role: inline ? 'dialog' : undefined, 'aria-labelledby': inline ? titleId : undefined },
      h('div', { className: 'Modal_head' },
        h('h2', { id: titleId, className: 'Modal_title', tabIndex: -1, ref: headRef }, props.title),
        onClose ? h('button', { type: 'button', className: 'Modal_close focus-ring', onClick: onClose, 'aria-label': 'Close' }, h(Icon, { name: 'x', size: 18 })) : null),
      h('div', { className: 'Modal_body' }, props.children),
      props.footer ? h('div', { className: 'Modal_foot' }, props.footer) : null) : null;
    if (inline) return open ? h('div', { className: 'Modal_backdrop Modal_inline' }, panel) : null;
    return h('dialog', {
      ref: ref, className: 'Modal_dialog', 'aria-labelledby': titleId,
      onCancel: function (e) { e.preventDefault(); if (onClose) onClose(); },
      onClick: function (e) { if (e.target === e.currentTarget && onClose) onClose(); }
    }, panel);
  }

  function NavBar(props) {
    var ctx = useArena(), themeName = useId(), accName = useId(), menuId = useId(), menu = useState(false);
    var links = props.links || [];
    return h('header', { className: cx('NavBar_root', props.className) },
      h('a', { className: 'NavBar_brand focus-ring', href: props.brandHref || '#' },
        h('span', { className: 'NavBar_mark hard-shadow-sm', 'aria-hidden': 'true' }, 'PA'), props.brand || 'Poker Arena'),
      links.length || props.controls !== false ? h('button', {
        type: 'button', className: 'NavBar_menu focus-ring', 'aria-expanded': menu[0] ? 'true' : 'false', 'aria-controls': menuId,
        onClick: function () { menu[1](!menu[0]); }
      }, h(Icon, { name: menu[0] ? 'x' : 'menu', size: 20 }), h('span', { className: 'visually-hidden' }, 'Menu')) : null,
      h('div', { id: menuId, className: cx('NavBar_panel', menu[0] && 'NavBar_panel-open') },
      links.length ? h('nav', { className: 'NavBar_links', 'aria-label': 'Main' }, links.map(function (l) {
        return h('a', { key: l.label, href: l.href || '#', className: cx('NavBar_link', 'focus-ring', l.current && 'NavBar_link-current'), 'aria-current': l.current ? 'page' : undefined }, l.label);
      })) : null,
      props.controls === false ? null : h('div', { className: 'NavBar_controls' },
        h('fieldset', { className: 'NavBar_themes' },
          h('legend', { className: 'visually-hidden' }, 'Theme'),
          THEMES.map(function (t) {
            return h('label', { key: t.id, className: 'NavBar_theme' },
              h('input', { type: 'radio', className: 'visually-hidden', name: themeName, value: t.id, checked: ctx.theme === t.id, onChange: function () { ctx.setTheme(t.id); } }),
              h('span', { className: 'NavBar_themeLabel' }, t.name));
          })),
        h('fieldset', { className: 'NavBar_accents' },
          h('legend', { className: 'visually-hidden' }, 'Accent colour'),
          h('label', { className: 'NavBar_swatch', title: 'Theme default' },
            h('input', { type: 'radio', className: 'visually-hidden', name: accName, value: '', checked: !ctx.accent, onChange: function () { ctx.setAccent(undefined); } }),
            h('span', { className: 'NavBar_swatchDot NavBar_swatchDot-default', 'aria-hidden': 'true' }),
            h('span', { className: 'visually-hidden' }, 'Theme default')),
          ACCENTS.map(function (a) {
            return h('label', { key: a.id, className: 'NavBar_swatch', title: a.name },
              h('input', { type: 'radio', className: 'visually-hidden', name: accName, value: a.id, checked: ctx.accent === a.id, onChange: function () { ctx.setAccent(a.id); } }),
              h('span', { className: 'NavBar_swatchDot', style: { background: a.swatch }, 'aria-hidden': 'true' }),
              h('span', { className: 'visually-hidden' }, a.name));
          })),
        h('button', {
          type: 'button', className: 'NavBar_mode focus-ring', 'aria-pressed': ctx.mode === 'dark' ? 'true' : 'false',
          onClick: function () { ctx.setMode(ctx.mode === 'dark' ? 'light' : 'dark'); }
        }, h(Icon, { name: ctx.mode === 'dark' ? 'moon' : 'sun', size: 18 }), h('span', { className: 'visually-hidden' }, 'Dark mode')))),
      props.user ? h('span', { className: 'NavBar_user' }, h(Avatar, { seed: props.user.seed || props.user.name, name: props.user.name, size: 'sm' })) : null);
  }

  var SHOWCASE_SEATS = [
    { name: 'Mia', state: 'revealed', value: '3', result: 'consensus' },
    { name: 'Theo', state: 'revealed', value: '3', result: 'consensus' },
    { name: 'Ari', state: 'revealed', value: '3', result: 'consensus' },
    { name: 'Jun', state: 'voted' }
  ];
  function ThemeShowcase(props) {
    var theme = props.theme || 'arena', mode = props.mode || 'light';
    var name = (THEMES.filter(function (t) { return t.id === theme; })[0] || THEMES[0]).name;
    return h('div', { className: cx('arena', 'ThemeShowcase_root', props.className), 'data-theme': theme, 'data-mode': mode, 'data-accent': props.accent || undefined },
      h('div', { className: 'ThemeShowcase_head' },
        h('span', { className: 'ThemeShowcase_name' }, name),
        h('span', { className: 'ThemeShowcase_mode' }, mode === 'dark' ? 'Dark' : 'Light')),
      h('div', { className: 'ThemeShowcase_table' },
        SHOWCASE_SEATS.map(function (s, i) {
          return h('div', { key: s.name, className: 'ThemeShowcase_seat' },
            s.state === 'voted' ? h(PlayingCard, { state: 'voted', value: '?', size: 'xs' }) : h(PlayingCard, { state: s.result, value: s.value, size: 'xs', index: i }),
            h(Avatar, { seed: s.name, size: 'sm' }),
            h('span', { className: 'ThemeShowcase_seatName' }, s.name));
        })),
      h('div', { className: 'ThemeShowcase_foot' },
        h(Badge, { tone: 'success' }, 'Consensus'),
        h(Button, { size: 'sm' }, 'Next ticket')));
  }

  var CHIP_DENOMS = [100, 25, 5, 1];
  var CHIP_MAX_DISCS = 7;
  var CHIP_HUES = [0, 24, 46, 84, 142, 172, 198, 222, 256, 284, 312, 338];
  function chipHash(id) {
    var n = 0;
    for (var i = 0; i < id.length; i++) n = (Math.imul(31, n) + id.charCodeAt(i)) | 0;
    return Math.abs(n);
  }
  function chipVars(owner) {
    if (owner === undefined) return { '--face': 'hsl(40 10% 56%)', '--edge': 'hsl(40 10% 34%)', '--rim': 'hsl(40 30% 90%)' };
    var hue = CHIP_HUES[chipHash(String(owner)) % CHIP_HUES.length];
    return { '--face': 'hsl(' + hue + ' 62% 46%)', '--edge': 'hsl(' + hue + ' 62% 28%)', '--rim': 'hsl(' + hue + ' 80% 86%)' };
  }
  function chipOwners(owners, max) {
    if (owners.length <= max) return owners;
    var out = [];
    for (var i = 0; i < max; i++) out.push(owners[Math.floor(i * owners.length / max)]);
    return out;
  }
  function ChipStack(props) {
    var rem = Math.max(0, Math.floor(props.balance || 0)), discs = [], owners = props.owners && props.owners.length ? props.owners : null;
    if (owners) {
      var each = Math.max(1, Math.round(props.balance / owners.length));
      discs = owners.map(function (o) { return { owner: o, value: each }; });
    } else {
      CHIP_DENOMS.forEach(function (d) {
        var n = Math.floor(rem / d);
        for (var i = 0; i < n; i++) discs.push({ owner: props.owner, value: d });
        rem %= d;
      });
    }
    var shown = owners ? chipOwners(owners, CHIP_MAX_DISCS).map(function (o) { return { owner: o, value: discs[0].value }; }) : discs.slice(0, CHIP_MAX_DISCS);
    var more = discs.length - shown.length;
    var jitter = [0, 1, -1, 0.5, -0.5, 1, -1];
    var delta = props.delta;
    return h('span', { className: cx('ChipStack_root', props.compact && 'ChipStack_compact', props.className) },
      delta ? h('span', { className: cx('ChipStack_delta', delta > 0 ? 'ChipStack_win' : 'ChipStack_loss') }, (delta > 0 ? '+' : '') + delta) : null,
      h('span', { className: 'ChipStack_stack', 'aria-hidden': 'true' },
        shown.map(function (d, i) {
          var style = chipVars(d.owner);
          style['--jx'] = jitter[i % 7] + 'px';
          return h('span', { key: i, className: 'ChipStack_disc', style: style },
            h('span', { className: 'ChipStack_value' }, !props.compact && i === shown.length - 1 ? d.value : null));
        }),
        more > 0 ? h('span', { className: 'ChipStack_more' }, '+' + more) : null),
      h('span', { className: 'ChipStack_label' }, props.balance));
  }

  function ChipPot(props) {
    return h('div', { className: cx('ChipPot_root', props.className), 'data-chip-pot': '', role: 'img', 'aria-label': 'Pot: ' + (props.pot || 0) + ' chips' },
      props.pot > 0 ? h(ChipStack, { balance: props.pot, owners: props.owners }) : null);
  }

  function WinnerWindow(props) {
    var winners = props.winners || [], me = winners.filter(function (w) { return w.userId === props.currentUserId; })[0];
    if (!winners.length) return null;
    var others = winners.filter(function (w) { return w.userId !== props.currentUserId; }).map(function (w) { return w.name; }).join(', ');
    return h('div', { className: cx('WinnerWindow_backdrop', props.inline && 'WinnerWindow_inline'), role: 'dialog', 'aria-modal': props.inline ? undefined : 'true', 'aria-label': 'Winner', onClick: props.onDismiss },
      h('div', { className: 'WinnerWindow_card hard-shadow' },
        me
          ? [h('p', { key: 'h', className: 'WinnerWindow_headline' }, 'You won ' + me.chips + ' chips!'), winners.length > 1 ? h('p', { key: 'a', className: 'WinnerWindow_note' }, 'Also: ' + others) : null]
          : [h('p', { key: 'h', className: 'WinnerWindow_headline' }, winners.map(function (w) { return w.name; }).join(' & ') + ' won!'), h('p', { key: 'c', className: 'WinnerWindow_note' }, winners[0].chips + ' chips')],
        h('button', { type: 'button', className: 'WinnerWindow_dismiss focus-ring', onClick: props.onDismiss }, 'Dismiss')));
  }

  function Confetti(props) {
    var ref = useRef(null);
    useEffect(function () {
      var canvas = ref.current;
      if (!canvas || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      var w = canvas.clientWidth, ht = canvas.clientHeight, ctx = canvas.getContext('2d'), raf, start = performance.now(), duration = 2500;
      canvas.width = w; canvas.height = ht;
      var colours = ['#c0392b', '#2d7a2d', '#1a1a1a', '#e8e8e8', '#f39c12', '#2980b9'];
      var ps = [];
      for (var i = 0; i < 100; i++) ps.push({ x: Math.random() * w, y: Math.random() * ht * 0.3 - ht * 0.1, vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 3, w: 6 + Math.random() * 8, h: 4 + Math.random() * 4, c: colours[i % colours.length] });
      function draw(now) {
        var t = now - start;
        ctx.clearRect(0, 0, w, ht);
        ctx.globalAlpha = Math.max(0, 1 - t / duration);
        ps.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += 0.07; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.w, p.h); });
        ctx.globalAlpha = 1;
        if (t < duration) raf = requestAnimationFrame(draw);
      }
      raf = requestAnimationFrame(draw);
      return function () { cancelAnimationFrame(raf); };
    }, []);
    return h('canvas', { ref: ref, className: cx('Confetti_root', props.inline && 'Confetti_inline'), 'aria-hidden': 'true' });
  }

  function ResultsPopup(props) {
    var s = props.summary || {}, argues = props.argues || {}, bonuses = props.bonuses || [], nameOf = props.nameOf || function (id) { return id; };
    function stat(label, value) { return h('div', { key: label }, h('dt', null, label), h('dd', null, value === undefined || value === null ? '—' : value)); }
    return h('div', { className: cx('ResultsPopup_root', props.className), role: 'complementary', 'aria-label': 'Round results' },
      h('dl', { className: 'ResultsPopup_stats' }, stat('Mean', s.mean), stat('Median', s.median), stat('Spread', s.spread),
        h('div', { key: 'a' }, h('dt', null, 'Agreement'), h('dd', { className: s.consensus ? 'ResultsPopup_agreed' : 'ResultsPopup_conflict' }, s.consensus ? 'Agreed' : 'Conflict'))),
      (props.roleStats || []).map(function (r) {
        return h('dl', { key: r.role, className: 'ResultsPopup_stats' }, stat(r.role.toUpperCase() + ' max', r.max), stat(r.role.toUpperCase() + ' min', r.min));
      }),
      s.high && s.high.length ? h('p', { className: 'ResultsPopup_outliers' }, h('strong', null, 'High:'), ' ' + s.high.map(nameOf).join(', ')) : null,
      s.low && s.low.length ? h('p', { className: 'ResultsPopup_outliers' }, h('strong', null, 'Low:'), ' ' + s.low.map(nameOf).join(', ')) : null,
      Object.keys(argues).length ? h('section', { className: 'ResultsPopup_section' }, h('h3', { className: 'ResultsPopup_heading' }, 'Argued points'),
        h('ul', { className: 'ResultsPopup_list' }, Object.keys(argues).map(function (id) { return h('li', { key: id }, nameOf(id) + ' → ' + argues[id]); }))) : null,
      props.finalised && bonuses.length ? h('section', { className: 'ResultsPopup_section' }, h('h3', { className: 'ResultsPopup_heading' }, 'Chip bonuses'),
        h('ul', { className: 'ResultsPopup_list' }, bonuses.map(function (b) { return h('li', { key: b.userId }, nameOf(b.userId) + ' +' + b.bonus + ' — ' + b.reason.join(', ')); }))) : null);
  }

  function ArguePopup(props) {
    var deck = props.deck || [], pending = !!props.pending, selected = props.myArgue || props.currentValue;
    var numeric = deck.filter(function (v) { return isFinite(Number(v)) && Number(v) > 0; });
    var other = deck.filter(function (v) { return !(isFinite(Number(v)) && Number(v) > 0); });
    var customState = useState(''), custom = customState[0], setCustom = customState[1];
    if (props.argueClosed) {
      return h('div', { className: cx('ArguePopup_root', props.className), role: 'dialog', 'aria-label': 'Argue' },
        h('p', { className: 'ArguePopup_note' }, 'Argue phase closed.'),
        props.isDealer ? h(Button, { size: 'sm', variant: 'secondary', onClick: props.onClose, disabled: pending }, 'Done') : null);
    }
    function pick(v) { return h('button', { key: v, type: 'button', className: 'ArguePopup_card focus-ring', 'aria-pressed': selected === v, disabled: pending, onClick: function () { if (props.onSubmit) props.onSubmit(v); } }, v); }
    return h('div', { className: cx('ArguePopup_root', props.className), role: 'dialog', 'aria-label': 'Argue' },
      h('p', { className: 'ArguePopup_note' }, 'Re-vote or stay with your card.'),
      h('div', { className: 'ArguePopup_grid', role: 'group', 'aria-label': 'Pick a card' }, numeric.map(pick), other.map(pick)),
      props.unit === 'hours' ? h('form', { className: 'ArguePopup_custom', onSubmit: function (e) { e.preventDefault(); var n = Number(custom); if (n > 0 && n <= 999 && props.onSubmit) props.onSubmit(String(n)); } },
        h(Input, { label: 'Custom hours', type: 'number', min: '0.5', max: '999', step: '0.5', value: custom, onChange: function (e) { setCustom(e.target.value); } }),
        h(Button, { type: 'submit', size: 'sm', variant: 'secondary', disabled: pending || !custom }, 'Use')) : null,
      h('div', { className: 'ArguePopup_actions' },
        h(Button, { variant: 'secondary', disabled: pending, onClick: function () { if (props.onSubmit) props.onSubmit('stay'); } }, 'Stay'),
        props.isDealer ? h(Button, { variant: 'ghost', disabled: pending, onClick: props.onClose }, 'Close argue') : null));
  }

  window.PokerArena = {
    ArenaRoot: ArenaRoot, NavBar: NavBar, Button: Button, Input: Input, Badge: Badge, Chip: Chip, Avatar: Avatar,
    PlayingCard: PlayingCard, Deck: Deck, Seat: Seat, TicketPanel: TicketPanel, ArgueItem: ArgueItem, Timer: Timer,
    Toast: Toast, Modal: Modal, ThemeShowcase: ThemeShowcase, ChipStack: ChipStack, ChipPot: ChipPot,
    WinnerWindow: WinnerWindow, Confetti: Confetti, ResultsPopup: ResultsPopup, ArguePopup: ArguePopup, Icon: Icon, useArena: useArena,
    THEMES: THEMES, ACCENTS: ACCENTS, DECKS: DECKS
  };
})();
