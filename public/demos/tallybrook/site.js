/* Tallybrook Tax · Hous Sites demo. Nothing here sends or stores anything. */
(function(){
  document.documentElement.classList.add('js');

  // Folder tabs. Arrow keys move between them. ?for= opens a matching tab.
  document.querySelectorAll('[role=tablist]').forEach(function(list){
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role=tab]'));
    function open(tab, animate){
      tabs.forEach(function(t){
        var on = t === tab, page = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        page.hidden = !on;
        page.classList.toggle('pull', on && animate);
      });
    }
    tabs.forEach(function(t, i){
      t.addEventListener('click', function(){ open(t, true); });
      t.addEventListener('keydown', function(e){
        var to = {ArrowRight:i+1, ArrowLeft:i-1, Home:0, End:tabs.length-1}[e.key];
        if (to === undefined) return;
        e.preventDefault();
        var next = tabs[(to + tabs.length) % tabs.length];
        open(next, true); next.focus();
      });
    });
    var want = new URLSearchParams(location.search).get('for');
    open(tabs.filter(function(t){ return t.dataset.for === want; })[0] || tabs[0], false);
  });

  // Running count beside each checklist.
  document.querySelectorAll('.bring').forEach(function(page){
    var boxes = page.querySelectorAll('input'), out = page.querySelector('.tally');
    function count(){
      var n = page.querySelectorAll('input:checked').length;
      out.textContent = n === boxes.length ? 'That’s everything. See you soon.' : n + ' of ' + boxes.length + ' found';
    }
    page.addEventListener('change', count);
    count();
  });

  var print = document.getElementById('print');
  if (print) print.addEventListener('click', function(){ window.print(); });

  // Booking form. Fields have no name attributes, so even a native submit carries nothing.
  var form = document.getElementById('booking');
  if (!form) return;
  var SSN = /(^|\D)(\d{3}([-.\s])\d{2}\3\d{4}|\d{9})(?!\d)/;
  var SSN_MSG = 'That looks like a Social Security number. Please take it out. We only ask for it in person.';
  var $ = function(id){ return document.getElementById(id); };
  function check(id){
    var v = $(id).value.trim(), msg = '';
    if (id === 'name') msg = !v ? 'Enter your name.' : SSN.test(v) ? SSN_MSG : '';
    if (id === 'phone') {
      var n = v.replace(/\D/g, '').length;
      msg = n === 9 ? SSN_MSG : n < 10 ? 'Enter a 10-digit phone number so we can call you back.' : '';
    }
    if (id === 'note') msg = SSN.test(v) ? SSN_MSG : '';
    $(id + '-err').textContent = msg;
    $(id).setAttribute('aria-invalid', !!msg);
    return !msg;
  }
  $('note').addEventListener('input', function(){ check('note'); });
  ['name','phone'].forEach(function(id){
    $(id).addEventListener('input', function(){ if ($(id).getAttribute('aria-invalid') === 'true') check(id); });
  });
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var bad = ['name','phone','note'].filter(function(id){ return !check(id); });
    if (bad.length) { $(bad[0]).focus(); return; }
    form.reset();
    form.hidden = true;
    $('sent').hidden = false;
    $('sent').focus({preventScroll:true});
    $('sent').scrollIntoView({block:'center'});
  });
  $('again').addEventListener('click', function(){
    $('sent').hidden = true; form.hidden = false; $('name').focus();
  });
})();
