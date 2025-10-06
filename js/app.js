/* js/app.js — lógica, storage, demonstração completa */
const STORAGE_KEY = 'chamafio:site:v1';

const sampleData = {
  appRevenue: { subscriptions: 0, paymentFees: 0, impulsions: 0 },
  barbers: [
    {
      id: 'b1',
      name: 'Lucas Silva',
      plan: 'Prata',
      highlight: false,
      acceptsPremium: true,
      location: 'Centro',
      bio: 'Especialista em cortes clássicos e modernos. Ambiente acolhedor.',
      services: [{name:'Corte', price:45},{name:'Barba',price:25}],
      extras: [{name:'Cerveja',price:8},{name:'Massagem',price:30}],
      gallery: [],
      earnings: 0,
      bookings: []
    },
    {
      id: 'b2',
      name: 'Diego Rocha',
      plan: 'Gold',
      highlight: true,
      acceptsPremium: false,
      location: 'Jardins',
      bio: 'Cortes com acabamento premium e atendimento personalizado.',
      services: [{name:'Corte', price:70},{name:'Barba',price:30}],
      extras: [{name:'Energético',price:10}],
      gallery: [],
      earnings: 0,
      bookings: []
    }
  ],
  contacts: []
};

function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw){ localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData)); return deepClone(sampleData); }
  try { return JSON.parse(raw); } catch(e){ localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleData)); return deepClone(sampleData); }
}
function saveState(s){ localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }

function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }

let state = loadState();

function uid(prefix='id'){ return prefix + Math.random().toString(36).slice(2,9); }
function money(v){ return Number(v||0).toFixed(2); }

/* Quick demo helpers on index */
document.addEventListener('DOMContentLoaded', ()=>{
  renderQuickRevenue();
  const demoBtn = document.getElementById('demoFillBtn');
  if(demoBtn) demoBtn.onclick = ()=>{ state = deepClone(sampleData); // add some simulated numbers
    state.appRevenue.subscriptions = 3000;
    state.appRevenue.paymentFees = 200;
    state.appRevenue.impulsions = 120;
    saveState(state); renderQuickRevenue(); alert('Dados de exemplo carregados.'); };
  const resetBtn = document.getElementById('resetBtn');
  if(resetBtn) resetBtn.onclick = ()=>{ if(confirm('Resetar dados para o estado inicial?')){ localStorage.removeItem(STORAGE_KEY); state = loadState(); renderQuickRevenue(); alert('Dados resetados.'); } };

  // Page-specific inits
  if(document.getElementById('barberList')) renderBarberList();
  if(document.getElementById('newBarberForm')) initNewBarberForm();
  if(document.getElementById('bpName')) renderBarberProfile();
  if(document.getElementById('contactForm')) initContactForm();
});

function renderQuickRevenue(){
  const el = document.getElementById('quickRevenue');
  if(!el) return;
  const r = state.appRevenue;
  el.innerHTML = `Assinaturas: R$ ${money(r.subscriptions)}<br>Taxas de pagamento: R$ ${money(r.paymentFees)}<br>Impulsionamentos: R$ ${money(r.impulsions)}<br><strong>Total: R$ ${money(r.subscriptions + r.paymentFees + r.impulsions)}</strong>`;
}

/* Barber list page */
function renderBarberList(){
  const el = document.getElementById('barberList');
  el.innerHTML = '';
  state.barbers.forEach(b=>{
    const div = document.createElement('div');
    div.className = 'barber-card card';
    div.innerHTML = `
      <div style="display:flex;gap:12px;align-items:center">
        <div class="avatar">${(b.name.split(' ')[0]||'B').slice(0,2).toUpperCase()}</div>
        <div style="flex:1">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <div style="font-weight:700">${b.name} ${b.highlight?'<span class="pill">DESTAQUE</span>':''}</div>
              <div class="small-muted">${b.location} • Plano: ${b.plan} • ${b.acceptsPremium? '✅ Aceita premium' : '🚫 Não aceita'}</div>
            </div>
            <div style="text-align:right">
              <div class="small-muted">Média R$ ${avgPrice(b)}</div>
              <div style="margin-top:8px"><button class="btn" onclick="openProfile('${b.id}')">Ver perfil</button></div>
            </div>
          </div>
        </div>
      </div>
    `;
    el.appendChild(div);
  });
}

function filterBarbers(q){
  const list = document.getElementById('barberList');
  if(!list) return;
  const items = Array.from(list.querySelectorAll('.barber-card'));
  items.forEach(it=>{
    it.style.display = it.innerText.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
  });
}

/* New barber form (upload images/videos) */
function initNewBarberForm(){
  const form = document.getElementById('newBarberForm');
  form.onsubmit = async (ev)=>{
    ev.preventDefault();
    const fd = new FormData(form);
    const newBarber = {
      id: uid('b'),
      name: fd.get('name'),
      plan: fd.get('plan') || 'Prata',
      highlight: fd.get('highlight') === 'on' || fd.get('highlight') === 'true',
      acceptsPremium: fd.get('acceptsPremium') === 'on' || fd.get('acceptsPremium') === 'true',
      location: fd.get('location') || '',
      bio: fd.get('bio') || '',
      services: [{name: fd.get('service1')||'Corte', price: Number(fd.get('price1')||45)}],
      extras: [],
      gallery: [],
      earnings: 0,
      bookings: []
    };
    if(fd.get('service2')) newBarber.services.push({name:fd.get('service2'), price: Number(fd.get('price2')||30)});
    // files
    const files = document.getElementById('mediaFiles').files;
    for(const f of files){
      const base = await fileToBase64(f);
      newBarber.gallery.push({type: f.type.startsWith('video') ? 'video' : 'image', data: base, name: f.name});
    }
    state.barbers.push(newBarber);
    saveState(state);
    form.reset();
    renderBarberList();
    alert('Perfil salvo localmente — abra o perfil para demonstrar.');
  };
}

function fileToBase64(file){
  return new Promise((res, rej)=>{
    const reader = new FileReader();
    reader.onload = ()=>res(reader.result);
    reader.onerror = rej;
    reader.readAsDataURL(file);
  });
}

function avgPrice(b){
  if(!b.services || b.services.length===0) return '0.00';
  const s = b.services.reduce((acc,x)=>acc + Number(x.price||0),0)/b.services.length;
  return money(s);
}

function openProfile(id){
  window.open(`barber.html?id=${id}`, '_blank');
}

/* Barber profile page */
function renderBarberProfile(){
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  const b = state.barbers.find(x=>x.id === id);
  if(!b){ document.body.innerHTML = '<div class="container"><h2>Barbeiro não encontrado</h2></div>'; return; }
  document.getElementById('bpName').innerText = b.name;
  document.getElementById('bpLocation').innerText = b.location;
  document.getElementById('bpPlan').innerText = b.plan;
  document.getElementById('bpBio').innerText = b.bio || '';
  document.getElementById('bpPremium').innerText = b.acceptsPremium ? '✅ Aceita clientes premium' : '🚫 Não aceita clientes premium';
  // gallery
  const g = document.getElementById('bpGallery'); g.innerHTML = '';
  if(b.gallery && b.gallery.length){
    b.gallery.forEach(item=>{
      if(item.type === 'video'){ const vid = document.createElement('video'); vid.controls=true; vid.src=item.data; vid.style.maxWidth='100%'; vid.style.borderRadius='8px'; vid.style.marginBottom='8px'; g.appendChild(vid); }
      else { const img = document.createElement('img'); img.src = item.data; img.style.maxWidth='100%'; img.style.borderRadius='8px'; img.style.marginBottom='8px'; g.appendChild(img); }
    });
  } else { g.innerHTML = '<div class="small-muted">Nenhuma imagem ou vídeo cadastrado.</div>'; }
  // services
  const sel = document.getElementById('bpService'); sel.innerHTML = '';
  b.services.forEach((s,i)=> sel.innerHTML += `<option value="${i}">${s.name} — R$ ${s.price}</option>`);
  // extras
  const ex = document.getElementById('bpExtras'); ex.innerHTML = '';
  if(b.extras && b.extras.length) b.extras.forEach((e,i)=> ex.innerHTML += `<div class="form-check"><input class="form-check-input" type="checkbox" value="${i}" id="ex${i}"><label class="form-check-label" for="ex${i}">${e.name} — R$ ${e.price}</label></div>`);
  else ex.innerHTML = `<div class="small-muted">Nenhum extra configurado</div>`;
  // history
  renderBookingHistory(b);
  // form
  document.getElementById('bpForm').onsubmit = (ev)=>{
    ev.preventDefault();
    const serviceIndex = Number(document.getElementById('bpService').value);
    const service = b.services[serviceIndex];
    const extrasIndex = Array.from(document.querySelectorAll('#bpExtras input:checked')).map(i=>Number(i.value));
    const extras = extrasIndex.map(i=>b.extras[i]).filter(Boolean);
    const pay = document.querySelector('input[name="bpPay"]:checked').value;
    const total = service.price + extras.reduce((acc,x)=>acc + (x?.price||0),0);
    let fee = 0;
    if(pay === 'pix'){ fee = 1; state.appRevenue.paymentFees += 1; }
    else { fee = +(total * 0.03).toFixed(2); state.appRevenue.paymentFees += fee; }
    b.bookings.push({ id: uid('bk'), date: new Date().toISOString(), service: service.name, extras, amount: total, pay });
    b.earnings += total;
    saveState(state);
    renderBookingHistory(b);
    alert(`Agendado: ${service.name} — R$ ${money(total)} (Taxa: R$ ${money(fee)})\nBarbeiro recebe R$ ${money(total)}.`);
  };
  // tools
  const imp48 = document.getElementById('impulse48');
  if(imp48) imp48.onclick = ()=>{ state.appRevenue.impulsions += 10; saveState(state); alert('Impulsionamento R$10 aplicado (48h simulado).'); renderQuickRevenue(); };
  const imp7 = document.getElementById('impulse7');
  if(imp7) imp7.onclick = ()=>{ state.appRevenue.impulsions += 20; saveState(state); alert('Impulsionamento R$20 aplicado (7 dias simulado).'); renderQuickRevenue(); };
  const shareBtn = document.getElementById('shareProfile');
  if(shareBtn) shareBtn.onclick = ()=>{ navigator.clipboard && navigator.clipboard.writeText(location.href); alert('Link do perfil copiado (ou compartilhe a URL).'); };
}

function renderBookingHistory(b){
  const ul = document.getElementById('bpHistory'); ul.innerHTML = '';
  if(!b.bookings || b.bookings.length === 0) ul.innerHTML = '<li>Nenhum agendamento ainda</li>';
  else b.bookings.slice().reverse().forEach(bk=>{ const li = document.createElement('li'); li.innerHTML = `${new Date(bk.date).toLocaleString()} — ${bk.service} — R$ ${money(bk.amount)} (${bk.pay})`; ul.appendChild(li); });
  const earnEl = document.getElementById('bpEarnings'); if(earnEl) earnEl.innerText = money(b.earnings);
}

/* Contact page */
function initContactForm(){
  const form = document.getElementById('contactForm');
  form.onsubmit = (ev)=>{ ev.preventDefault(); const fd = new FormData(form); const msg = { id: uid('c'), name: fd.get('name'), email: fd.get('email'), type: fd.get('type'), message: fd.get('message'), date: new Date().toISOString() }; state.contacts.push(msg); saveState(state); form.reset(); renderContactList(); alert('Mensagem enviada (salva localmente).'); };
  renderContactList();
}
function renderContactList(){
  const list = document.getElementById('contactList');
  if(!list) return;
  list.innerHTML = '';
  (state.contacts.slice().reverse()).forEach(c=>{ const d = document.createElement('div'); d.className = 'card'; d.innerHTML = `<strong>[${c.type}]</strong> ${c.name} — ${new Date(c.date).toLocaleString()}<div class="small-muted">${c.message}</div>`; list.appendChild(d); });
}
