/* Madder Hall · Hous Sites Flagship demo. Fictional venue.
   Nothing here talks to a server. Bookings, requests and edits live in this
   browser's localStorage so the public pages and the owner's side can share them. */
(function(){
  'use strict';
  var KEY = 'madder-demo-v1';
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function(s){ return String(s).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; }); };
  var money = function(n){ return '$' + Math.round(n).toLocaleString('en-US'); };
  var plural = function(n, one, many){ return n + ' ' + (n === 1 ? one : many || one + 's'); };

  /* ---- events. dow 0 = Sunday, wk = weeks after the first one. Dates always roll forward. ---- */
  var EVENTS = {
    trio:{ name:'Low Water Trio', dye:'indigo', dow:5, wk:0, start:[19,30], end:[22,0], doors:'6:45 pm', cap:140, sold:74, unit:'seat',
      kinds:[['Seat','In rows, choose when you arrive',24],['Seat and supper','Soup, bread and a glass of something from 6:45',42]],
      photo:'trio', alt:'A jazz trio on a low stage in front of a wall of indigo cloth',
      text:'Bass, drums and tenor saxophone, played close and mostly quiet. Two sets with a break long enough to finish a conversation. The indigo behind the stage was dyed in this room.' },
    dye:{ name:'First Dye Class', dye:'weld', dow:0, wk:0, start:[13,0], end:[16,0], doors:'12:45 pm', cap:16, sold:11, unit:'place',
      kinds:[['One place','Cloth, apron and lunch included',68],['Adult and child','Two people, one vat. Ages 8 and up',95,2]],
      photo:'vat', alt:'Two people lifting half-dyed yellow cotton out of a steel vat',
      text:'Three hours at the vats with weld, the plant that has made yellow for as long as anyone has written it down. You leave with a yard of cotton you dyed and hands that wash clean by Tuesday.' },
    supper:{ name:'The Long Supper', dye:'madder', dow:4, wk:1, start:[18,30], end:[21,30], doors:'6 pm', cap:96, sold:71, unit:'seat',
      kinds:[['Seat at the table','Four courses, drinks extra',58],['Seat, meat free','Same table, same number of courses',58]],
      photo:'supper', alt:'Guests along one very long table with a red runner',
      text:'One table, end to end, and whoever sits down next to you. Four courses passed by hand. Tell us about allergies when you book and the kitchen will plan around them.' },
    swap:{ name:'Swap and Mend', dye:'green', dow:6, wk:1, start:[10,0], end:[14,0], doors:'10 am', cap:180, sold:64, unit:'spot', free:true,
      kinds:[['Free entry','Tell us you’re coming so we set out enough tables',0]],
      photo:'hall', alt:'The empty hall with lengths of dyed cloth hanging from the rail',
      text:'Bring clothes you’re done with and take home some you aren’t. Six menders at the long bench will fix a seam, a zip or a button while you look around.' },
    floor:{ name:'Open Floor Friday', dye:'walnut', dow:5, wk:2, start:[20,0], end:[23,30], doors:'7:30 pm', cap:220, sold:52, unit:'ticket',
      kinds:[['Lesson and dance','Lesson starts at 8, floor opens at 9',18],['Dance only','Come any time after 9',12]],
      photo:'hall', alt:'The hall’s worn maple floor in window light',
      text:'The chairs go away and the maple floor gets used. An hour of teaching for people who have never done this, then two and a half hours for everyone.' },
    film:{ name:'Mill Film Night', dye:'logwood', dow:3, wk:2, start:[19,0], end:[21,15], doors:'6:30 pm', cap:110, sold:110, unit:'seat',
      kinds:[['Seat','Unreserved',10]],
      photo:'works', alt:'The brick dye works lit up at dusk with people walking in',
      text:'Home movies shot by mill workers, projected on a bedsheet-white length of cotton, with some of the families in the room to say who’s who.' }
  };
  var KEYS = Object.keys(EVENTS);

  function dateOf(e){
    var d = new Date(); d.setHours(0,0,0,0);
    var gap = (e.dow - d.getDay() + 7) % 7 || 7;
    d.setDate(d.getDate() + gap + e.wk * 7);
    return d;
  }
  KEYS.forEach(function(k){ EVENTS[k].id = k; EVENTS[k].date = dateOf(EVENTS[k]); });
  var byDate = KEYS.map(function(k){ return EVENTS[k]; }).sort(function(a, b){ return a.date - b.date; });
  function fmt(d, o){ return d.toLocaleDateString('en-US', o); }
  function clock(t){ var h = t[0] % 12 || 12; return h + (t[1] ? ':' + ('0' + t[1]).slice(-2) : '') + (t[0] < 12 ? ' am' : ' pm'); }
  function iso(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  /* ---- shared state ---- */
  function blank(){ return { orders:[], wait:{}, enq:[], notice:{ on:false, text:'' }, ev:{}, inn:{}, seen:{}, run:{}, stage:{} }; }
  var memory = null;
  function load(){
    var s = memory;
    try { s = JSON.parse(localStorage.getItem(KEY)) || s; } catch (e) {}
    return Object.assign(blank(), s || {});
  }
  function save(fn){
    var s = load(); fn(s); memory = s;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    render();
    return s;
  }
  function info(e, s){
    var o = s.ev[e.id] || {};
    var sold = e.sold + s.orders.reduce(function(n, x){ return n + (x.ev === e.id ? x.qty : 0); }, 0);
    var cap = o.cap || e.cap;
    return { sold:sold, cap:cap, left:Math.max(0, cap - sold), add:o.add || 0 };
  }
  function price(kind, i){ return kind[2] ? kind[2] + i.add : 0; }
  function leftText(e, i){
    if (!i.left) return 'Sold out. Join the waitlist';
    return plural(i.left, e.unit) + ' left' + (e.free ? ', free' : '');
  }
  function code(){ return 'MH' + Math.floor(1000 + Math.random() * 9000); }

  /* ---- the dyeline: a wandering edge, the same for a given cloth every time ---- */
  function edge(seed, level, rough){
    var x = 0, pts = [], n = 64, h = 0;
    for (var c = 0; c < seed.length; c++) h = (h * 31 + seed.charCodeAt(c)) % 997;
    for (var i = 0; i <= n; i++) {
      x = i / n * 100;
      var w = Math.sin(x * .09 + h) * .9 + Math.sin(x * .23 + h * 2) * .45 + Math.sin(x * .61 + h * 3) * .16;
      var y = level >= 100 ? 0 : Math.max(0, 100 - level - w * rough);
      pts.push(x.toFixed(1) + '% ' + y.toFixed(2) + '%');
    }
    return 'polygon(' + pts.join(',') + ',100% 100%,0 100%)';
  }
  function soak(el, e, i){
    var lv = i.left ? Math.min(95, Math.max(6, i.sold / i.cap * 100)) : 100;
    $('.dye', el).style.clipPath = edge(e.id, lv, 1);
    $('.halo', el).style.clipPath = edge(e.id + 'h', lv >= 100 ? 100 : lv + 3.2, 1.5);
  }
  function face(e, i){
    return '<span class="day">' + fmt(e.date, { weekday:'long' }) + ', ' + fmt(e.date, { month:'short' }) + '</span>' +
      '<span class="num">' + e.date.getDate() + '</span>' +
      '<span class="name">' + e.name + '</span>' +
      '<span class="left">' + leftText(e, i) + '</span>';
  }
  function hang(el, e, i){
    $$('.face', el).forEach(function(f){ f.innerHTML = face(e, i); });
    soak(el, e, i);
  }

  var views = [];
  function render(){ var s = load(); views.forEach(function(v){ v(s); }); }
  window.addEventListener('storage', function(ev){ if (ev.key === KEY || ev.key === null) { memory = null; render(); } });

  /* the owner's notice, on every public page */
  var bar = $('.bar');
  if (bar) views.push(function(s){ bar.hidden = !(s.notice.on && s.notice.text); bar.textContent = s.notice.text; });

  /* ================= home ================= */
  var rail = $('#rail');
  if (rail) {
    // put the cloths in date order, then fill them
    byDate.forEach(function(e){ rail.appendChild($('[data-ev=' + e.id + ']', rail)); });
    rail.scrollLeft = 0;
    var first = true;
    views.push(function(s){
      byDate.forEach(function(e){
        var li = $('[data-ev=' + e.id + ']', rail), i = info(e, s);
        $('a', li).setAttribute('aria-label', e.name + ', ' + fmt(e.date, { weekday:'long', month:'long', day:'numeric' }) + '. ' + leftText(e, i));
        if (first) { // one entrance: undyed cloth, then the dye climbs
          $('.dye', li).style.clipPath = edge(e.id, 0, 0); $('.halo', li).style.clipPath = edge(e.id + 'h', 0, 0);
          $$('.face', li).forEach(function(f){ f.innerHTML = face(e, i); });
          void li.offsetWidth;
          setTimeout(function(){ render(); }, 120);
        } else hang(li, e, i);
      });
      first = false;
    });
  }

  /* ================= one event ================= */
  var night = $('#night');
  if (night) (function(){
    var e = EVENTS[new URLSearchParams(location.search).get('e')] || EVENTS.trio;
    var form = $('#book'), qty = 2, kind = 0, mine = null;
    document.body.dataset.dye = e.dye;
    document.title = e.name + ' at Madder Hall (demo site)';
    $('h1', night).textContent = e.name;
    $('#about').textContent = e.text;
    $('#facts').innerHTML = [fmt(e.date, { weekday:'long', month:'long', day:'numeric' }), clock(e.start) + ' to ' + clock(e.end), 'Doors ' + e.doors]
      .map(function(t){ return '<li>' + t + '</li>'; }).join('');
    var img = $('#shot'); img.src = 'madder/img/' + e.photo + '.webp'; img.alt = e.alt; img.hidden = false;

    function max(i){ return Math.max(1, Math.min(8, Math.floor(i.left / (e.kinds[kind][3] || 1)))); }
    function kinds(i){
      $('#kinds').innerHTML = e.kinds.map(function(k, n){
        return '<label><input type="radio" name="kind" value="' + n + '"' + (n === kind ? ' checked' : '') + '><b>' + k[0] + '</b><span class="amt">' +
          (k[2] ? money(price(k, i)) : 'Free') + '</span><small>' + k[1] + '</small></label>';
      }).join('');
    }
    var drawn = '';
    views.push(function(s){
      var i = info(e, s), sig = i.add + '|' + kind;
      hang($('.poster'), e, i);
      if (sig !== drawn) { kinds(i); drawn = sig; }
      // a waitlist sign-up must not turn into a purchase, or back, while the ticket is showing
      var out = !i.left;
      $('#kindset').hidden = out;
      $('#box-h').textContent = out ? 'This one is full' : e.free ? 'Save a spot' : 'Get tickets';
      $('#box-p').textContent = out ? 'Join the waitlist. If someone can’t come, the first person in line is offered the spot.' : leftText(e, i) + '.';
      if (!out) qty = Math.min(qty, max(i));
      $('#qty').textContent = qty;
      $('#total').textContent = out ? '' : e.free ? 'Free' : money(price(e.kinds[kind], i) * qty);
      $('#go').textContent = out ? 'Join the waitlist' : e.free ? 'Save my spot' : 'Book ' + (e.unit === 'ticket' ? 'tickets' : e.unit + 's');
    });
    $('#kinds').addEventListener('change', function(ev){ kind = +ev.target.value; drawn = info(e, load()).add + '|' + kind; render(); });
    $('#less').addEventListener('click', function(){ qty = Math.max(1, qty - 1); render(); });
    $('#more').addEventListener('click', function(){ var i = info(e, load()); qty = Math.min(i.left ? max(i) : 8, qty + 1); render(); });
    function valid(){
      var n = $('#who').value.trim(), m = $('#mail').value.trim();
      var a = n ? '' : 'Enter the name for the door list.';
      var b = /^\S+@\S+\.\S+$/.test(m) ? '' : 'Enter an email like name@example.com.';
      $('#who-err').textContent = a; $('#who').setAttribute('aria-invalid', !!a);
      $('#mail-err').textContent = b; $('#mail').setAttribute('aria-invalid', !!b);
      if (a) $('#who').focus(); else if (b) $('#mail').focus();
      return !a && !b;
    }
    form.addEventListener('submit', function(ev){
      ev.preventDefault();
      if (!valid()) return;
      var n = $('#who').value.trim().slice(0, 40), i = info(e, load()), heads = qty * (e.kinds[kind][3] || 1);
      if (!i.left) {
        var s = save(function(s){ (s.wait[e.id] = s.wait[e.id] || []).push({ name:n, qty:qty }); });
        $('#stub-h').textContent = 'You’re on the waitlist';
        $('#stub-code').textContent = 'No. ' + (s.wait[e.id].length + 2);
        $('#stub-p').textContent = n + ', ' + plural(qty, e.unit) + ' for ' + e.name + '. We’d email you if one opens up.';
        $('#ics').hidden = true;
        $('#see').href = 'madder-owner.html#nights';
      } else {
        mine = { id:code(), ev:e.id, name:n, qty:heads, kind:e.kinds[kind][0], paid:price(e.kinds[kind], i) * qty };
        save(function(s){ s.orders.push(mine); });
        $('#stub-h').textContent = e.free ? 'Your spot is saved' : 'You’re booked';
        $('#stub-code').textContent = mine.id;
        $('#stub-p').textContent = n + ', ' + (heads === 1 ? '1 person' : heads + ' people') + '. ' + e.kinds[kind][0] + '. ' + fmt(e.date, { weekday:'long', month:'long', day:'numeric' }) + ', doors ' + e.doors + '.';
        $('#ics').hidden = false;
        $('#see').href = 'madder-owner.html?e=' + e.id + '#door';
      }
      form.hidden = true; $('#done').hidden = false; $('#stub-h').focus({ preventScroll:true });
      $('#done').scrollIntoView({ block:'center' });
    });
    $('#again').addEventListener('click', function(){ form.reset(); kind = 0; qty = 1; drawn = ''; form.hidden = false; $('#done').hidden = true; render(); $('#who').focus(); });
    $('#ics').addEventListener('click', function(){
      var stamp = function(t){ return iso(e.date).replace(/-/g, '') + 'T' + ('0' + t[0]).slice(-2) + ('0' + t[1]).slice(-2) + '00'; };
      var txt = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Madder Hall demo//EN','BEGIN:VEVENT','UID:' + mine.id + '@madderhall.example',
        'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + stamp(e.start), 'DTEND:' + stamp(e.end),
        'SUMMARY:' + e.name + ' at Madder Hall (demo)', 'DESCRIPTION:Demo booking ' + mine.id + '. Madder Hall is a made-up venue.', 'END:VEVENT','END:VCALENDAR'].join('\r\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type:'text/calendar' })); a.download = 'madder-hall.ics'; a.click();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
    });
  })();

  /* ================= private events ================= */
  var LAY = {
    rounds:{ label:'Round tables', max:96 }, long:{ label:'Long tables', max:110 },
    rows:{ label:'Rows and a stage', max:140 }, stand:{ label:'Standing', max:220 }
  };
  function floor(lay, g){
    var o = '', p = function(x, y){ o += '<circle class="p" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.4"/>'; }, i, n = 0;
    o += '<rect class="wall" x="6" y="6" width="708" height="448"/>';
    for (i = 0; i < 6; i++) o += '<line class="glass" x1="' + (62 + i * 108) + '" x2="' + (118 + i * 108) + '" y1="6" y2="6"/>';
    o += '<line class="gap" x1="40" x2="120" y1="454" y2="454"/><text x="44" y="440">Doors</text>';
    o += '<rect class="fix" x="560" y="414" width="142" height="28"/><text x="617" y="433">Bar</text>';
    if (lay !== 'stand') o += '<rect class="fix" x="642" y="110" width="60" height="230"/><text x="652" y="230">' + (lay === 'rows' ? 'Stage' : 'Band') + '</text>';
    if (lay === 'rounds') {
      var tables = Math.ceil(g / 8);
      for (i = 0; i < tables; i++) {
        var cx = 92 + (i % 4) * 146, cy = 96 + Math.floor(i / 4) * 128, here = Math.min(8, g - n);
        o += '<circle class="tb" cx="' + cx + '" cy="' + cy + '" r="29"/>';
        for (var a = 0; a < here; a++, n++) p(cx + Math.cos(a / here * 6.283) * 40, cy + Math.sin(a / here * 6.283) * 40);
      }
    } else if (lay === 'long') {
      var t = Math.ceil(g / 22);
      for (i = 0; i < t; i++) {
        var y = 78 + i * 76, h2 = Math.min(22, g - n), top = Math.ceil(h2 / 2);
        o += '<rect class="tb" x="52" y="' + (y - 13) + '" width="556" height="26"/>';
        for (var c = 0; c < h2; c++, n++) p(74 + (c < top ? c : c - top) * 51, y + (c < top ? -23 : 23));
      }
    } else if (lay === 'rows') {
      for (i = 0; i < g; i++) { var col = Math.floor(i / 14), r = i % 14; p(596 - col * 52, 54 + r * 24 + (r > 6 ? 30 : 0)); }
    } else {
      // sunflower spread: even, never overlapping, fills outward from the middle of the floor
      for (i = 0; i < g; i++) { var rad = Math.sqrt((i + .5) / 220), th = i * 2.39996; p(360 + rad * 325 * Math.cos(th), 222 + rad * 172 * Math.sin(th)); }
    }
    return o;
  }
  var hire = $('#hire');
  if (hire) (function(){
    var lay = 'rounds', g = 72, day = null, days = [];
    var now = new Date(); now.setHours(0,0,0,0);
    var pub = {}; byDate.forEach(function(e){ pub[iso(e.date)] = e.name; });
    var from = new Date(now); from.setDate(from.getDate() - from.getDay() + 14); // start two weeks out, on a Sunday
    function rate(d){ return d.getDay() === 6 ? 2400 : d.getDay() === 5 || d.getDay() === 0 ? 1600 : 900; }
    for (var i = 0; i < 42; i++) {
      var d = new Date(from); d.setDate(d.getDate() + i);
      days.push({ d:d, k:iso(d), why: pub[iso(d)] ? 'Public event' : [3, 6, 13, 19, 20, 27, 34, 40].indexOf(i) > -1 ? 'Taken' : '' });
    }
    $('#cal').innerHTML = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function(x){ return '<span aria-hidden="true">' + x + '</span>'; }).join('') +
      days.map(function(x, n){
        var lab = x.d.getDate() === 1 || n === 0 ? '<small>' + fmt(x.d, { month:'short' }) + '</small>' : '';
        return '<button type="button" data-n="' + n + '" aria-pressed="false" aria-label="' + fmt(x.d, { weekday:'long', month:'long', day:'numeric' }) + (x.why ? ', ' + x.why.toLowerCase() : ', open') + '"' + (x.why ? ' disabled' : '') + '>' + lab + x.d.getDate() + '</button>';
      }).join('');
    function draw(){
      var L = LAY[lay], over = g > L.max;
      $('#gout').textContent = g;
      $('#floor').innerHTML = floor(lay, Math.min(g, L.max));
      $('#floor').setAttribute('aria-label', 'Floor plan: ' + Math.min(g, L.max) + ' guests, ' + L.label.toLowerCase());
      var alt = ['rounds','long','rows','stand'].filter(function(k){ return LAY[k].max >= g; })[0];
      $('#fit').innerHTML = over
        ? '<span class="err">' + L.label + (L.label.slice(-1) === 's' || lay === 'rows' ? ' hold ' : ' holds ') + L.max + ' at most.</span> <button type="button" class="btn line" data-to="' + alt + '">Switch to ' + LAY[alt].label.toLowerCase() + '</button>'
        : 'Fits, with room for ' + (L.max - g) + ' more.';
      $$('#cal button').forEach(function(b){ b.setAttribute('aria-pressed', day !== null && +b.dataset.n === day); });
      var x = day !== null && days[day];
      $('#quote').textContent = x ? money(rate(x.d) + ($('#sound').checked ? 250 : 0)) : 'Pick a date';
      $('#quote-p').textContent = x ? fmt(x.d, { weekday:'long', month:'long', day:'numeric' }) + '. Hall, tables, chairs and a person from our side all evening.' : 'The hall is $900 Monday to Thursday, $1,600 Friday or Sunday, and $2,400 on Saturday.';
      return over;
    }
    $('#g').addEventListener('input', function(){ g = +this.value; draw(); });
    $('#lay').addEventListener('change', function(ev){ lay = ev.target.value; draw(); });
    $('#fit').addEventListener('click', function(ev){ var to = ev.target.dataset.to; if (!to) return; lay = to; $('#lay input[value=' + to + ']').checked = true; draw(); });
    $('#cal').addEventListener('click', function(ev){ var b = ev.target.closest('button'); if (b) { day = +b.dataset.n; $('#cal-err').textContent = ''; draw(); } });
    $('#sound').addEventListener('change', draw);
    hire.addEventListener('submit', function(ev){
      ev.preventDefault();
      var over = draw(), nm = $('#hn').value.trim(), em = $('#he').value.trim();
      $('#cal-err').textContent = day === null ? 'Pick a date first.' : '';
      $('#hn-err').textContent = nm ? '' : 'Enter your name.'; $('#hn').setAttribute('aria-invalid', !nm);
      var ok = /^\S+@\S+\.\S+$/.test(em);
      $('#he-err').textContent = ok ? '' : 'Enter an email like name@example.com.'; $('#he').setAttribute('aria-invalid', !ok);
      if (over) { $('#fit button').focus(); return; }
      if (day === null) { $('#cal button:not(:disabled)').focus(); return; }
      if (!nm) { $('#hn').focus(); return; }
      if (!ok) { $('#he').focus(); return; }
      var x = days[day];
      save(function(s){ s.enq.unshift({ id:code(), name:nm.slice(0, 40), what:$('#hw').value, when:iso(x.d), guests:g, lay:LAY[lay].label, est:rate(x.d) + ($('#sound').checked ? 250 : 0) }); });
      $('#hdone-p').textContent = LAY[lay].label + ' for ' + g + ' on ' + fmt(x.d, { weekday:'long', month:'long', day:'numeric' }) + '. The date isn’t held until we’ve talked and you’ve paid a deposit.';
      $('#ask').hidden = true; $('#hdone').hidden = false; $('#hdone h2').focus({ preventScroll:true }); $('#hdone').scrollIntoView({ block:'center' });
    });
    draw();
  })();

  /* ================= owner's side ================= */
  var panel = $('#panel');
  if (panel) (function(){
    var FIRST = 'Ada Marcus Renee Tobias Imani Walt Priya Desmond Lucia Owen Nadia Clyde Fern Hector June Malik Rosa Stefan Tamika Vernon'.split(' ');
    var LAST = 'Alston Brevard Coble Dinh Easterling Foust Garza Haith Isley Joyner Kimrey Loy Moser Newlin Overby Pruitt Quick Rudd Sharpe Teague'.split(' ');
    var tabs = $$('[role=tab]'), cur = EVENTS[new URLSearchParams(location.search).get('e')] || byDate[0];
    var STEPS = ['Request in', 'Quote sent', 'Deposit link sent', 'Confirmed'], NEXT = ['Send the quote', 'Send a deposit link', 'Mark deposit paid'];
    function when(n){ var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
    var SEED = [
      { id:'seed-a', name:'Joyner family', what:'Wedding', when:when(47), guests:92, lay:'Round tables', est:2650, st:2 },
      { id:'seed-b', name:'Piedmont Loom Guild', what:'Meeting or talk', when:when(33), guests:60, lay:'Rows and a stage', est:900, st:1 }
    ];
    function parties(e){ // made-up guests that always add up to the seats sold
      var out = [], left = e.sold, n = 0, h = e.id.length * 7 + e.dow;
      while (left > 0) {
        var q = Math.min(left, [2, 1, 2, 4, 2, 3, 1, 2][(n + h) % 8]);
        out.push({ id:e.id + n, name:FIRST[(n * 7 + h) % 20] + ' ' + LAST[(n * 3 + h + Math.floor(n / 20)) % 20], qty:q, kind:e.kinds[(n * 5 + h) % e.kinds.length][3] && q % 2 ? e.kinds[0][0] : e.kinds[(n * 5 + h) % e.kinds.length][0] });
        left -= q; n++;
      }
      return out;
    }
    function open(id, focus){
      if (!$('#t-' + id)) id = 'door';
      tabs.forEach(function(t){ var on = t.id === 't-' + id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; if (on && focus) t.focus(); if (on) t.scrollIntoView({ block:'nearest', inline:'nearest' }); });
      if (id === 'enquiries') setTimeout(function(){ save(function(s){ s.enq.forEach(function(q){ s.seen[q.id] = 1; }); }); }, 0);
    }
    tabs.forEach(function(t, n){
      t.addEventListener('click', function(){ open(t.id.slice(2)); history.replaceState(null, '', '#' + t.id.slice(2)); });
      t.addEventListener('keydown', function(ev){
        var to = { ArrowRight:n + 1, ArrowLeft:n - 1, Home:0, End:tabs.length - 1 }[ev.key];
        if (to === undefined) return; ev.preventDefault(); open(tabs[(to + tabs.length) % tabs.length].id.slice(2), true);
      });
    });

    var pick = $('#pick'), pick2 = $('#pick2');
    pick.innerHTML = pick2.innerHTML = byDate.map(function(e){ return '<option value="' + e.id + '">' + fmt(e.date, { weekday:'short', month:'short', day:'numeric' }) + ', ' + e.name + '</option>'; }).join('');
    [pick, pick2].forEach(function(p){ p.value = cur.id; p.addEventListener('change', function(){ cur = EVENTS[p.value]; pick.value = pick2.value = cur.id; render(); }); });
    $('#find').addEventListener('input', render);

    /* Door */
    views.push(function(s){
      var mine = s.orders.filter(function(o){ return o.ev === cur.id; }).slice().reverse().map(function(o){ return Object.assign({ isNew:!o.walk }, o); });
      var all = mine.concat(parties(cur)), q = $('#find').value.trim().toLowerCase();
      var tot = all.reduce(function(n, p){ return n + p.qty; }, 0), here = all.reduce(function(n, p){ return n + (s.inn[p.id] ? p.qty : 0); }, 0);
      $('#in').textContent = here; $('#of').textContent = 'of ' + tot + ' are in';
      $('#in-m').style.width = here / tot * 100 + '%';
      var show = all.filter(function(p){ return !q || (p.name + ' ' + p.id).toLowerCase().indexOf(q) > -1; });
      var keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.id : null;
      $('#guests').innerHTML = show.map(function(p){
        var on = !!s.inn[p.id];
        return '<li><button type="button" data-id="' + p.id + '" aria-pressed="' + on + '"><span><b>' + esc(p.name) + '</b>' + (p.isNew ? '<span class="new">Booked on the site</span>' : '') +
          '<small>' + esc(p.kind) + (p.isNew ? ', ' + p.id : '') + '</small></span><b>' + p.qty + '</b><span class="st">' + (on ? 'In' : 'Check in') + '</span></button></li>';
      }).join('');
      $('#none').hidden = !!show.length;
      if (keep) { var b = $('#guests [data-id="' + keep + '"]'); if (b) b.focus({ preventScroll:true }); }
      $('#walk').disabled = !info(cur, s).left;
      $('#walk').textContent = info(cur, s).left ? 'Add a walk-in' : 'Full';
    });
    $('#guests').addEventListener('click', function(ev){ var b = ev.target.closest('button'); if (b) save(function(s){ if (s.inn[b.dataset.id]) delete s.inn[b.dataset.id]; else s.inn[b.dataset.id] = 1; }); });
    $('#walk').addEventListener('click', function(){ save(function(s){ var id = code(); s.orders.push({ id:id, ev:cur.id, name:'Walk-in', qty:1, kind:'Paid at the door', walk:1 }); s.inn[id] = 1; }); });

    /* Events */
    $('#evs').innerHTML = byDate.map(function(e){
      return '<li class="ev" data-dye="' + e.dye + '" data-id="' + e.id + '"><div class="hd"><h3>' + e.name + '</h3><span>' + fmt(e.date, { weekday:'long', month:'long', day:'numeric' }) + '</span></div>' +
        '<p class="line"></p><div class="meter"><i></i></div><form class="ed" novalidate><label>Room for<input type="number" inputmode="numeric" min="1" max="220" data-f="cap"></label>' +
        (e.free ? '<span class="soft">Free entry</span>' : '<label>Price from<input type="number" inputmode="numeric" min="0" max="999" data-f="price"></label>') +
        '<button class="btn">Save</button></form><p class="msg" role="status"></p></li>';
    }).join('');
    views.push(function(s){
      byDate.forEach(function(e){
        var li = $('#evs [data-id=' + e.id + ']'), i = info(e, s), w = (s.wait[e.id] || []).length + (e.id === 'film' ? 2 : 0);
        $('.line', li).textContent = i.sold + ' of ' + i.cap + (e.free ? ' spots saved' : ' sold') + (w ? '. ' + w + ' on the waitlist' : '');
        $('.meter i', li).style.width = Math.min(100, i.sold / i.cap * 100) + '%';
        var c = $('[data-f=cap]', li), p = $('[data-f=price]', li), lo = Math.min.apply(0, e.kinds.map(function(k){ return k[2]; }));
        if (document.activeElement !== c) c.value = i.cap;
        if (p && document.activeElement !== p) p.value = lo + i.add;
      });
    });
    $('#evs').addEventListener('submit', function(ev){
      ev.preventDefault();
      var li = ev.target.closest('li'), e = EVENTS[li.dataset.id], i = info(e, load()), m = $('.msg', li);
      var cap = parseInt($('[data-f=cap]', li).value, 10), pf = $('[data-f=price]', li), pr = pf ? parseInt(pf.value, 10) : 0;
      var bad = !(cap >= i.sold && cap <= 220) ? (i.sold >= 220 ? 'The hall holds 220.' : 'Room for must be between ' + i.sold + ', the number already sold, and 220.') : pf && !(pr >= 1 && pr <= 999) ? 'Price must be between $1 and $999.' : '';
      m.className = bad ? 'msg err' : 'msg'; 
      if (bad) { m.textContent = bad; return; }
      var lo = Math.min.apply(0, e.kinds.map(function(k){ return k[2]; }));
      if (document.activeElement) document.activeElement.blur();
      save(function(s){ s.ev[e.id] = { cap:cap, add:pf ? pr - lo : 0 }; });
      m.innerHTML = 'Saved. <a href="madder-event.html?e=' + e.id + '">See it on the site</a>';
    });

    /* Enquiries */
    views.push(function(s){
      var list = s.enq.concat(SEED), fresh = s.enq.filter(function(q){ return !s.seen[q.id]; }).length;
      $('#fresh').hidden = !fresh; $('#fresh').textContent = fresh + ' new';
      $('#enqs').innerHTML = list.map(function(q){
        var st = s.stage[q.id] === undefined ? q.st || 0 : s.stage[q.id], p = q.when.split('-');
        return '<li class="enq"><div class="hd"><h3>' + esc(q.name) + '</h3><b>' + money(q.est) + '</b></div><p>' + esc(q.what) + ', ' + q.guests + ' guests, ' + q.lay.toLowerCase() + '. Wants ' +
          fmt(new Date(+p[0], p[1] - 1, +p[2]), { weekday:'long', month:'long', day:'numeric' }) + '.</p><ol class="path">' +
          STEPS.map(function(t, n){ return '<li class="' + (n <= st ? 'on' : '') + '"' + (n === st ? ' aria-current="step"' : '') + '>' + t + '</li>'; }).join('') + '</ol>' +
          (NEXT[st] ? '<button type="button" class="btn" data-id="' + q.id + '" data-st="' + (st + 1) + '">' + NEXT[st] + '</button>' : '<p><b>The date is theirs.</b></p>') + '</li>';
      }).join('');
    });
    $('#enqs').addEventListener('click', function(ev){
      var b = ev.target.closest('button'); if (!b) return;
      var id = b.dataset.id; save(function(s){ s.stage[id] = +b.dataset.st; });
      var again = $('#enqs [data-id="' + id + '"]'); if (again) again.focus();
    });

    /* Notice */
    var nt = $('#nt'), non = $('#non');
    views.push(function(s){ if (document.activeElement !== nt) nt.value = s.notice.text; non.textContent = s.notice.on ? 'Take it down' : 'Put it on the site'; $('#nstate').textContent = s.notice.on ? 'Showing on every page of the site.' : 'Not showing.'; });
    nt.addEventListener('input', function(){ $('#nt-err').textContent = ''; if (load().notice.on) save(function(s){ s.notice.text = nt.value; if (!nt.value.trim()) s.notice.on = false; }); });
    non.addEventListener('click', function(){
      var t = nt.value.trim();
      if (!load().notice.on && !t) { $('#nt-err').textContent = 'Write the notice first.'; nt.focus(); return; }
      save(function(s){ s.notice = { on:!s.notice.on, text:t }; });
    });

    /* Run sheet: worked back from the start time */
    var JOBS = [[-240,'Unlock, lights on, heat to 68'],[-180,'Set the floor and check the aisles'],[-120,'Sound check, or lay the tables'],[-60,'Door list open on the tablet'],[-45,'Doors'],[0,'Start'],[60,'Count the till, restock the bar']];
    views.push(function(s){
      var keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.run : null;
      $('#runs').innerHTML = JOBS.concat([[null,'House lights up, floor swept, lock up']]).map(function(j, n){
        var m = j[0] === null ? cur.end[0] * 60 + cur.end[1] : cur.start[0] * 60 + cur.start[1] + j[0], id = cur.id + n;
        return '<li><label><input type="checkbox" data-run="' + id + '"' + (s.run[id] ? ' checked' : '') + '><time>' + clock([Math.floor(m / 60), m % 60]) + '</time><span>' + j[1] + '</span></label></li>';
      }).join('');
      if (keep) { var b = $('[data-run="' + keep + '"]'); if (b) b.focus({ preventScroll:true }); }
    });
    $('#runs').addEventListener('change', function(ev){ var id = ev.target.dataset.run, on = ev.target.checked; save(function(s){ if (on) s.run[id] = 1; else delete s.run[id]; }); });

    $('#reset').addEventListener('click', function(){ memory = null; try { localStorage.removeItem(KEY); } catch (e) {} $('#find').value = ''; $$('.msg').forEach(function(m){ m.textContent = ''; }); render(); $('#reset-p').textContent = 'Back to the start.'; });
    render();
    open(location.hash.slice(1) || 'door');
    window.addEventListener('hashchange', function(){ open(location.hash.slice(1) || 'door'); });
  })();

  render();
})();
