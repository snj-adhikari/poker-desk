(function () {
  var COMPONENTS = ['Cover', 'ArenaRoot', 'ThemeShowcase', 'NavBar', 'Button', 'Input', 'Badge', 'Chip', 'Avatar', 'PlayingCard', 'Deck', 'Seat', 'TicketPanel', 'ArgueItem', 'Timer', 'Toast', 'Modal'];
  var REACT = [
    ['https://unpkg.com/react@18.3.1/umd/react.production.min.js', 'sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z'],
    ['https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js', 'sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1']
  ];
  var form = document.querySelector('.switchers');
  var gallery = document.getElementById('gallery');
  var tokensEl = document.getElementById('tokens');
  var previews = [];
  var tokens = null;

  function abs(path) { return new URL(path, location.href).href; }

  function settings() {
    return { theme: form.theme.value, mode: form.mode.value, accent: form.accent.value };
  }

  function rootAttrs(s) {
    return ' data-theme="' + s.theme + '" data-mode="' + s.mode + '"' + (s.accent ? ' data-accent="' + s.accent + '"' : '');
  }

  function srcdoc(html, s) {
    var head = '<link rel="stylesheet" href="' + abs('design-tokens.css') + '">' +
      '<link rel="stylesheet" href="' + abs('components/bundle.css') + '">' +
      REACT.map(function (r) { return '<script src="' + r[0] + '" integrity="' + r[1] + '" crossorigin="anonymous"></script>'; }).join('') +
      '<script src="' + abs('components/bundle.js') + '"></script>' +
      '<script>(function(){var PA=window.PokerArena,Root=PA.ArenaRoot,s=' + JSON.stringify(s) + ';' +
      'PA.ArenaRoot=function(p){return React.createElement(Root,Object.assign({theme:s.theme,mode:s.mode,accent:s.accent||undefined},p));};})();</script>';
    return html
      .replace(/<html([^>]*)>/, '<html$1' + rootAttrs(s) + '>')
      .replace(/<head>/, '<head>' + head);
  }

  function attr(header, name) {
    var m = header.match(new RegExp(name + '=(?:"([^"]*)"|(\\d+))'));
    return m ? m[1] || m[2] : null;
  }

  function renderPreviews() {
    var s = settings();
    previews.forEach(function (p) { p.frame.srcdoc = srcdoc(p.html, s); });
  }

  function renderTokens() {
    if (!tokens) return;
    var s = settings(), key = s.theme + '-' + s.mode;
    tokensEl.replaceChildren();
    var h3 = document.createElement('h3');
    h3.textContent = 'Colour, ' + key + (s.accent ? ' (accent presets are not in tokens.json)' : '');
    var list = document.createElement('ul');
    list.className = 'swatches';
    tokens.color.tokens.forEach(function (t) {
      var li = document.createElement('li'), chip = document.createElement('span'), name = document.createElement('strong'), meta = document.createElement('span');
      chip.className = 'chip';
      chip.style.background = t.value[key];
      name.textContent = t.name;
      meta.textContent = t.value[key] + (t.usage ? ', ' + t.usage : '');
      li.append(chip, name, meta);
      list.append(li);
    });
    tokensEl.append(h3, list);
    [['Spacing', tokens.spacing.tokens, 'bar', 'width'], ['Radius', tokens.radius.tokens, 'box', 'borderRadius']].forEach(function (g) {
      var title = document.createElement('h3'), ul = document.createElement('ul');
      title.textContent = g[0];
      ul.className = 'scale';
      g[1].forEach(function (t) {
        var li = document.createElement('li'), vis = document.createElement('span'), label = document.createElement('span');
        vis.className = g[2];
        vis.style[g[3]] = t.value;
        label.textContent = t.name + ' ' + t.value + (t.usage ? ', ' + t.usage : '');
        li.append(vis, label);
        ul.append(li);
      });
      tokensEl.append(title, ul);
    });
  }

  function apply() {
    var s = settings(), root = document.documentElement;
    root.dataset.theme = s.theme;
    root.dataset.mode = s.mode;
    if (s.accent) root.dataset.accent = s.accent; else delete root.dataset.accent;
    renderPreviews();
    renderTokens();
  }

  Promise.all(COMPONENTS.map(function (name) {
    return fetch('components/' + name + '/preview.html').then(function (r) {
      if (!r.ok) throw new Error(name + ': ' + r.status);
      return r.text();
    }).then(function (html) { return { name: name, html: html }; });
  })).then(function (items) {
    var groups = {};
    items.forEach(function (item) {
      var match = item.html.match(/@dsCard([^>]*)-->/), header = match ? match[1] : '';
      var group = attr(header, 'group') || item.name;
      var fig = document.createElement('figure'), cap = document.createElement('figcaption'), frame = document.createElement('iframe');
      var width = attr(header, 'width');
      fig.className = 'card' + (width ? ' wide' : '');
      cap.textContent = item.name;
      frame.title = item.name + ' preview';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.height = attr(header, 'height') || 200;
      if (width) frame.style.minWidth = width + 'px';
      fig.append(cap, frame);
      if (!groups[group]) {
        var section = document.createElement('section'), h2 = document.createElement('h2');
        section.className = 'group';
        h2.textContent = group;
        section.append(h2);
        gallery.append(section);
        groups[group] = section;
      }
      groups[group].append(fig);
      previews.push({ html: item.html, frame: frame });
    });
    renderPreviews();
  }).catch(function (err) { gallery.textContent = 'Could not load previews: ' + err.message; });

  fetch('tokens.json').then(function (r) { return r.json(); }).then(function (json) { tokens = json; renderTokens(); });

  form.addEventListener('change', apply);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
})();
