/* Utilities */
const $ = (sel, ctx=document)=>ctx.querySelector(sel);
const $$ = (sel, ctx=document)=>Array.from(ctx.querySelectorAll(sel));

function getCart(){ try{ return JSON.parse(localStorage.getItem('cart')||'[]'); }catch{ return []; } }
function setCart(items){ localStorage.setItem('cart', JSON.stringify(items)); updateCartBubble(); }
function addToCart(id){ const cart=getCart(); cart.push(id); setCart(cart); }
function updateCartBubble(){
  const el = $('#cartCount');
  if(!el) return;
  const n = getCart().length;
  if(n>0){ el.textContent = n; el.hidden = false; } else { el.hidden = true; }
}

/* Init common */
document.addEventListener('DOMContentLoaded', () => {
  /* Navbar cart buttons on all pages */
  updateCartBubble();

  /* Add-to-cart buttons (index) */
  $$('#index [data-add], [data-add]').forEach(btn => {
    btn.addEventListener('click', ()=> addToCart(btn.dataset.add));
  });

  /* Catalog page logic */
  if(location.pathname.endsWith('catalogo.html') || document.title.includes('Catálogo')){
    const productos = [
      {id:'prox', nombre:'Celus Pro X', gama:'alta', precio:18999, spec:'6.7” OLED · 256 GB · 5G'},
      {id:'ultra', nombre:'Celus Ultra', gama:'alta', precio:22499, spec:'6.8” OLED · 512 GB · 5G'},
      {id:'one', nombre:'Celus One', gama:'media', precio:9499, spec:'6.4” AMOLED · 128 GB · 5G'},
      {id:'onep', nombre:'Celus One+', gama:'media', precio:10299, spec:'6.4” AMOLED · 256 GB · 5G'},
      {id:'lite', nombre:'Celus Lite', gama:'entrada', precio:4299, spec:'6.1” IPS · 64 GB · 4G'},
      {id:'mini', nombre:'Celus Mini', gama:'entrada', precio:3999, spec:'5.8” IPS · 64 GB · 4G'}
    ];
    const grid = $('#gridProductos');
    const q = $('#q');
    const filtroGama = $('#filtroGama');
    const limpiar = $('#limpiar');

    function render(){
      const term = (q.value||'').toLowerCase().trim();
      const gama = filtroGama.value;
      const list = productos.filter(p => {
        const okGama = (gama==='todas') || p.gama===gama;
        const okTerm = !term || p.nombre.toLowerCase().includes(term);
        return okGama && okTerm;
      });
      grid.innerHTML = list.map(p => `
        <div class="card" data-id="${p.id}" data-gama="${p.gama}">
          <span class="badge">Gama ${p.gama}</span>
          <h3>${p.nombre}</h3>
          <p class="small">${p.spec}</p>
          <p class="price">$${p.precio.toLocaleString('es-MX')}</p>
          <button class="btn" data-add="${p.id}">Agregar</button>
        </div>
      `).join('');
      $$('#gridProductos [data-add]').forEach(b=> b.addEventListener('click', ()=> addToCart(b.dataset.add)));
      if(list.length===0){
        grid.innerHTML = '<p class="small">No hay resultados con los filtros actuales.</p>';
      }
    }
    q.addEventListener('input', render);
    filtroGama.addEventListener('change', render);
    limpiar.addEventListener('click', ()=>{ q.value=''; filtroGama.value='todas'; render(); });
    render();
  }

  /* Contact form validation + simulated submit */
  if($('#formContacto')){
    const f = $('#formContacto');
    const estado = $('#estadoContacto');
    const showErr = (id, ok)=>{
      const el = $('#'+id);
      if(!el) return;
      el.style.display = ok ? 'none':'block';
      const inputId = id.replace('e-','');
      const inp = $('#'+inputId);
      if(inp) inp.setAttribute('aria-invalid', (!ok).toString());
    };
    const validators = {
      'cNombre': v => v.trim().length>=3,
      'cEmail': v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      'cAsunto': v => v.trim()!=='',
      'cMensaje': v => v.trim().length>=10
    };
    ['cNombre','cEmail','cAsunto','cMensaje'].forEach(id=>{
      const inp = $('#'+id);
      inp.addEventListener('input', ()=> showErr('e-'+id, validators[id](inp.value)));
    });
    f.addEventListener('submit', async (e)=>{
      e.preventDefault();
      let ok = true;
      Object.entries(validators).forEach(([id,fn])=>{
        const val = $('#'+id).value;
        const pass = fn(val);
        showErr('e-'+id, pass);
        if(!pass) ok=false;
      });
      if(!ok){ estado.textContent='Corrige los campos marcados.'; return; }

      estado.textContent='Enviando…';
      // If action has placeholder 'xxxxxx', simulate send
      const action = f.getAttribute('action')||'';
      if(action.includes('xxxxxx')){
        await new Promise(r=>setTimeout(r,600));
        location.href = 'gracias.html';
        return;
      }
      // Real submit to Formspree (fetch) to stay on same origin and handle redirect
      try{
        const data = new FormData(f);
        const resp = await fetch(action, { method:'POST', body:data, headers: { 'Accept': 'application/json' } });
        if(resp.ok){ location.href = 'gracias.html'; }
        else{ estado.textContent='Ocurrió un problema. Intenta de nuevo.'; }
      }catch(err){
        estado.textContent='Error de red. Intenta más tarde.';
      }
    });
  }

  /* Register form validation + strength meter */
  if($('#formRegistro')){
    const f = $('#formRegistro');
    const nombre = $('#rNombre'), email=$('#rEmail'), tel=$('#rTelefono'), pass=$('#rPassword'), conf=$('#rConfirm'), terms=$('#rTerminos');
    const bar = $('#bar'), barLabel = $('#barLabel'), estado=$('#estadoRegistro');
    const showErr = (id, ok)=>{ const el=$('#'+id); if(!el) return; el.style.display=ok?'none':'block'; const targetId=id.replace('e-',''); const inp=$('#'+targetId); if(inp) inp.setAttribute('aria-invalid', (!ok).toString()); };

    function strength(p){
      let s=0;
      if(p.length>=8) s++;
      if(/[A-Z]/.test(p)) s++;
      if(/[a-z]/.test(p)) s++;
      if(/\d/.test(p)) s++;
      if(/[^A-Za-z0-9]/.test(p)) s++;
      return s; // 0..5
    }
    function paintStrength(s){
      const pct = [0,20,40,60,80,100][s];
      bar.style.width = pct+'%';
      bar.style.background = s<=2 ? '#ef4444' : (s<=3 ? '#f59e0b' : '#10b981');
      const labels = ['—','Muy débil','Débil','Media','Fuerte','Muy fuerte'];
      barLabel.textContent = 'Fuerza: ' + labels[s];
    }

    pass.addEventListener('input', ()=>{
      const s = strength(pass.value);
      paintStrength(s);
      showErr('e-rPassword', pass.value.length>=8);
      showErr('e-rConfirm', pass.value===conf.value && conf.value.length>=8);
    });
    conf.addEventListener('input', ()=> showErr('e-rConfirm', pass.value===conf.value && conf.value.length>=8));
    nombre.addEventListener('input', ()=> showErr('e-rNombre', nombre.value.trim().length>=3));
    email.addEventListener('input', ()=> showErr('e-rEmail', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)));
    tel.addEventListener('input', ()=> showErr('e-rTelefono', /^\d{10}$/.test(tel.value)));

    $('#togglePass').addEventListener('click', ()=>{
      const type = pass.type==='password' ? 'text':'password';
      pass.type = type; conf.type=type;
    });

    f.addEventListener('submit', (e)=>{
      e.preventDefault();
      // Final validation
      const okNombre = nombre.value.trim().length>=3;
      const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);
      const okTel = /^\d{10}$/.test(tel.value);
      const okPass = pass.value.length>=8;
      const okMatch = pass.value===conf.value && conf.value.length>=8;
      const okTerms = terms.checked;
      showErr('e-rNombre', okNombre);
      showErr('e-rEmail', okEmail);
      showErr('e-rTelefono', okTel);
      showErr('e-rPassword', okPass);
      showErr('e-rConfirm', okMatch);
      showErr('e-rTerminos', okTerms);

      const all = okNombre && okEmail && okTel && okPass && okMatch && okTerms;
      if(!all){ estado.textContent='Corrige los campos marcados.'; return; }
      // Simulate user creation
      const users = JSON.parse(localStorage.getItem('users')||'[]');
      users.push({nombre:nombre.value,email:email.value,telefono:tel.value});
      localStorage.setItem('users', JSON.stringify(users));
      estado.textContent='Cuenta creada.';
      setTimeout(()=> location.href='gracias.html', 600);
    });
  }
});