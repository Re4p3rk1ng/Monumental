const SUPABASE_URL = 'https://zvwjpxtdzqfcsnkgjzkl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2d2pweHRkenFmY3Nua2dqemtsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA4MTk5MzgsImV4cCI6MjA5NjM5NTkzOH0.oJqQ3n0YCtBMK7jLE7VxMfpX2p02tR5UaD25L62aDa0';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let usuarioActual = null;
let favoritosIds = new Set();
let visitadosIds = new Set();

async function verificarSesion() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    usuarioActual = session?.user || null;
    actualizarUI();
    if (usuarioActual) {
        await cargarFavoritosYVisitados();
    }
}

async function iniciarSesion(email, password) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
        alert('Error: ' + error.message);
        return false;
    }
    usuarioActual = data.user;
    actualizarUI();
    await cargarFavoritosYVisitados();
    alert('Bienvenido ' + usuarioActual.email);
    return true;
}

async function registrarse(email, password) {
    const { data, error } = await supabaseClient.auth.signUp({ 
        email: email, 
        password: password,
        options: { emailRedirectTo: window.location.origin }
    });
    
    if (error) {
        alert('Error: ' + error.message);
        return false;
    }
    
    if (data.user) {
        alert('Registro exitoso. Ahora inicia sesion.');
        return true;
    } else {
        alert('Revisa tu correo para confirmar el registro');
        return true;
    }
}

async function cerrarSesion() {
    await supabaseClient.auth.signOut();
    usuarioActual = null;
    favoritosIds.clear();
    visitadosIds.clear();
    actualizarUI();
    alert('Sesion cerrada');
}

function actualizarUI() {
    const abrirBtn = document.getElementById('abrirLoginBtn');
    const cerrarBtn = document.getElementById('cerrarSesionBtn');
    const usuarioSpan = document.getElementById('usuarioEmail');
    
    if (usuarioActual) {
        if (abrirBtn) abrirBtn.style.display = 'none';
        if (cerrarBtn) cerrarBtn.style.display = 'inline-block';
        if (usuarioSpan) {
            usuarioSpan.style.display = 'inline-block';
            usuarioSpan.textContent = (usuarioActual.email?.split('@')[0] || 'Usuario');
        }
    } else {
        if (abrirBtn) abrirBtn.style.display = 'inline-block';
        if (cerrarBtn) cerrarBtn.style.display = 'none';
        if (usuarioSpan) usuarioSpan.style.display = 'none';
    }
}

async function cargarFavoritosYVisitados() {
    if (!usuarioActual) return;
    
    const { data: favs } = await supabaseClient
        .from('favoritos')
        .select('monumento_id')
        .eq('usuario_id', usuarioActual.id);
    
    favoritosIds.clear();
    if (favs) favs.forEach(f => favoritosIds.add(f.monumento_id));
    
    const { data: visits } = await supabaseClient
        .from('visitados')
        .select('monumento_id')
        .eq('usuario_id', usuarioActual.id);
    
    visitadosIds.clear();
    if (visits) visits.forEach(v => visitadosIds.add(v.monumento_id));
}

async function toggleFavorito(monumentoId) {
    if (!usuarioActual) {
        alert('Inicia sesion para guardar favoritos');
        return false;
    }
    
    const esFavorito = favoritosIds.has(monumentoId);
    
    if (esFavorito) {
        const { error } = await supabaseClient
            .from('favoritos')
            .delete()
            .eq('usuario_id', usuarioActual.id)
            .eq('monumento_id', monumentoId);
        
        if (error) {
            alert('Error al quitar favorito');
            return false;
        }
        favoritosIds.delete(monumentoId);
        alert('Quitado de favoritos');
    } else {
        const { error } = await supabaseClient
            .from('favoritos')
            .insert({ usuario_id: usuarioActual.id, monumento_id: monumentoId });
        
        if (error) {
            alert('Error al agregar favorito');
            return false;
        }
        favoritosIds.add(monumentoId);
        alert('Agregado a favoritos');
    }
    
    return true;
}

async function toggleVisitado(monumentoId) {
    if (!usuarioActual) {
        alert('Inicia sesion para marcar visitados');
        return false;
    }
    
    const esVisitado = visitadosIds.has(monumentoId);
    
    if (esVisitado) {
        const { error } = await supabaseClient
            .from('visitados')
            .delete()
            .eq('usuario_id', usuarioActual.id)
            .eq('monumento_id', monumentoId);
        
        if (error) {
            alert('Error al quitar visitado');
            return false;
        }
        visitadosIds.delete(monumentoId);
        alert('Quitado de visitados');
    } else {
        const { error } = await supabaseClient
            .from('visitados')
            .insert({ usuario_id: usuarioActual.id, monumento_id: monumentoId });
        
        if (error) {
            alert('Error al marcar visitado');
            return false;
        }
        visitadosIds.add(monumentoId);
        alert('Marcado como visitado');
    }
    
    return true;
}

function configurarModalMonumentos() {
    const modal = document.getElementById('modalEmergente');
    const modalImg = document.getElementById('modalImg');
    const modalTitle = document.getElementById('modalTitle');
    const modalDesc = document.getElementById('modalDesc');
    const cerrarBtn = document.getElementById('cerrarModalBtn');
    
    if (!modal) return;
    
    const oldFav = document.getElementById('btnFavoritoModal');
    const oldVis = document.getElementById('btnVisitadoModal');
    if (oldFav) oldFav.remove();
    if (oldVis) oldVis.remove();
    
    const modalContenido = document.querySelector('.modal-contenido');
    if (modalContenido) {
        const botonesExtras = modalContenido.querySelectorAll('button:not(.cerrar-modal)');
        botonesExtras.forEach(btn => btn.remove());
    }
    
    const botonesDiv = document.createElement('div');
    botonesDiv.id = 'botonesModalContainer';
    botonesDiv.style.display = 'flex';
    botonesDiv.style.gap = '1rem';
    botonesDiv.style.justifyContent = 'center';
    botonesDiv.style.marginTop = '1rem';
    botonesDiv.style.flexWrap = 'wrap';
    botonesDiv.innerHTML = `
        <button id="btnFavoritoModal" style="background:#f5c542; border:none; padding:0.6rem 1.2rem; border-radius:2rem; cursor:pointer; font-weight:bold;">Agregar a favoritos</button>
        <button id="btnVisitadoModal" style="background:#f5c542; border:none; padding:0.6rem 1.2rem; border-radius:2rem; cursor:pointer; font-weight:bold;">Marcar como visitado</button>
    `;
    modalContenido.appendChild(botonesDiv);
    
    const btnFav = document.getElementById('btnFavoritoModal');
    const btnVis = document.getElementById('btnVisitadoModal');
    
    function actualizarTextoBotones() {
        const monumentoId = window.monumentoIdActual;
        if (btnFav && monumentoId) {
            btnFav.textContent = favoritosIds.has(monumentoId) ? 'Quitar de favoritos' : 'Agregar a favoritos';
        }
        if (btnVis && monumentoId) {
            btnVis.textContent = visitadosIds.has(monumentoId) ? 'Quitar de visitados' : 'Marcar como visitado';
        }
    }
    
    if (btnFav) {
        btnFav.onclick = async () => {
            await toggleFavorito(window.monumentoIdActual);
            actualizarTextoBotones();
        };
    }
    
    if (btnVis) {
        btnVis.onclick = async () => {
            await toggleVisitado(window.monumentoIdActual);
            actualizarTextoBotones();
        };
    }
    
    const botonesMonumentos = document.querySelectorAll('.item-boton');
    
    botonesMonumentos.forEach((boton, index) => {
        const monumentoId = index + 1;
        
        const nuevoBoton = boton.cloneNode(true);
        boton.parentNode.replaceChild(nuevoBoton, boton);
        
        nuevoBoton.addEventListener('click', async (e) => {
            e.stopPropagation();
            
            const { data: monumento } = await supabaseClient
                .from('monumentos')
                .select('*')
                .eq('id', monumentoId)
                .single();
            
            if (monumento) {
                if (modalImg) modalImg.src = monumento.imagen_grande || '';
                if (modalTitle) modalTitle.textContent = monumento.nombre;
                if (modalDesc) modalDesc.textContent = monumento.descripcion || 'Sin descripcion';
            } else {
                if (modalImg) modalImg.src = nuevoBoton.getAttribute('data-img') || '';
                if (modalTitle) modalTitle.textContent = nuevoBoton.getAttribute('data-title') || 'Monumento';
                if (modalDesc) modalDesc.textContent = nuevoBoton.getAttribute('data-desc') || 'Sin descripcion';
            }
            
            window.monumentoIdActual = monumentoId;
            actualizarTextoBotones();
            modal.style.display = 'flex';
        });
    });
    
    if (cerrarBtn) {
        cerrarBtn.onclick = () => {
            modal.style.display = 'none';
            window.monumentoIdActual = null;
        };
    }
    
    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            window.monumentoIdActual = null;
        }
    };
}

function configurarLoginModal() {
    const modal = document.getElementById('loginModal');
    const abrirBtn = document.getElementById('abrirLoginBtn');
    const cerrarModalBtn = document.getElementById('cerrarModalLogin');
    const cerrarSesionBtn = document.getElementById('cerrarSesionBtn');
    const mostrarRegistro = document.getElementById('mostrarRegistro');
    const mostrarLogin = document.getElementById('mostrarLogin');
    const formLogin = document.getElementById('formLogin');
    const formRegistro = document.getElementById('formRegistro');
    
    if (abrirBtn) {
        abrirBtn.onclick = () => {
            modal.style.display = 'flex';
            formLogin.style.display = 'block';
            formRegistro.style.display = 'none';
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginPassword').value = '';
        };
    }
    
    if (cerrarModalBtn) cerrarModalBtn.onclick = () => modal.style.display = 'none';
    if (modal) modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    if (cerrarSesionBtn) cerrarSesionBtn.onclick = () => cerrarSesion();
    
    if (mostrarRegistro) {
        mostrarRegistro.onclick = (e) => {
            e.preventDefault();
            formLogin.style.display = 'none';
            formRegistro.style.display = 'block';
        };
    }
    
    if (mostrarLogin) {
        mostrarLogin.onclick = (e) => {
            e.preventDefault();
            formRegistro.style.display = 'none';
            formLogin.style.display = 'block';
        };
    }
    
    const btnIniciar = document.getElementById('btnIniciarSesion');
    if (btnIniciar) {
        btnIniciar.onclick = async () => {
            const email = document.getElementById('loginEmail')?.value.trim();
            const pass = document.getElementById('loginPassword')?.value;
            if (!email || !pass) return alert('Llena todos los campos');
            if (await iniciarSesion(email, pass)) {
                modal.style.display = 'none';
            }
        };
    }
    
    const btnRegistrar = document.getElementById('btnRegistrarse');
    if (btnRegistrar) {
        btnRegistrar.onclick = async () => {
            const email = document.getElementById('registroEmail')?.value.trim();
            const pass = document.getElementById('registroPassword')?.value;
            const pass2 = document.getElementById('registroPassword2')?.value;
            if (!email || !pass || !pass2) return alert('Llena todos los campos');
            if (pass !== pass2) return alert('Las contrasenas no coinciden');
            if (pass.length < 6) return alert('Minimo 6 caracteres');
            if (await registrarse(email, pass)) {
                formRegistro.style.display = 'none';
                formLogin.style.display = 'block';
            }
        };
    }
}

async function cargarPaginaFavoritosYVisitados() {
    const favContainer = document.getElementById('favoritosContainer');
    if (!favContainer) return;
    
    if (!usuarioActual) {
        favContainer.innerHTML = '<div class="no-favoritos"><p>Inicia sesion para ver tus monumentos favoritos y visitados.</p></div>';
        return;
    }
    
    const { data: favoritos } = await supabaseClient
        .from('favoritos')
        .select('monumento_id')
        .eq('usuario_id', usuarioActual.id);
    
    if (!favoritos || favoritos.length === 0) {
        const noFavMsg = document.getElementById('noFavoritosMsg');
        if (noFavMsg) noFavMsg.style.display = 'block';
        favContainer.style.display = 'none';
    } else {
        const noFavMsg = document.getElementById('noFavoritosMsg');
        if (noFavMsg) noFavMsg.style.display = 'none';
        favContainer.style.display = 'flex';
        await cargarMonumentosEnContainer(favoritos.map(f => f.monumento_id), favContainer, 'favorito');
    }
    
    const visitContainer = document.getElementById('visitadosContainer');
    if (visitContainer) {
        const { data: visitados } = await supabaseClient
            .from('visitados')
            .select('monumento_id')
            .eq('usuario_id', usuarioActual.id);
        
        if (!visitados || visitados.length === 0) {
            const noVisitMsg = document.getElementById('noVisitadosMsg');
            if (noVisitMsg) noVisitMsg.style.display = 'block';
            visitContainer.style.display = 'none';
        } else {
            const noVisitMsg = document.getElementById('noVisitadosMsg');
            if (noVisitMsg) noVisitMsg.style.display = 'none';
            visitContainer.style.display = 'flex';
            await cargarMonumentosEnContainer(visitados.map(v => v.monumento_id), visitContainer, 'visitado');
        }
    }
}

async function cargarMonumentosEnContainer(monumentosIds, container, tipo) {
    if (!monumentosIds.length) {
        container.innerHTML = '<div class="no-favoritos">No hay elementos</div>';
        return;
    }
    
    const { data: monumentos } = await supabaseClient
        .from('monumentos')
        .select('*')
        .in('id', monumentosIds);
    
    if (!monumentos) return;
    
    container.innerHTML = '';
    
    for (const monumento of monumentos) {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'favorito-card';
        tarjeta.setAttribute('data-id', monumento.id);
        
        const btnText = tipo === 'favorito' ? 'Quitar de favoritos' : 'Quitar de visitados';
        const btnClass = tipo === 'favorito' ? 'btn-quitar-fav' : 'btn-quitar-vis';
        
        tarjeta.innerHTML = `
            <img class="item-imagen" src="${monumento.imagen_mini || 'imagenes/placeholder.jpg'}" alt="${monumento.nombre}">
            <div class="item-texto">${monumento.nombre}</div>
            <button class="${btnClass}" data-id="${monumento.id}" data-tipo="${tipo}">${btnText}</button>
        `;
        
        tarjeta.addEventListener('click', (e) => {
            if (e.target.tagName === 'BUTTON') return;
            abrirModalDesdeLista(monumento);
        });
        
        const btnQuitar = tarjeta.querySelector('button');
        btnQuitar.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (tipo === 'favorito') {
                await toggleFavorito(monumento.id);
            } else {
                await toggleVisitado(monumento.id);
            }
            await cargarPaginaFavoritosYVisitados();
        });
        
        container.appendChild(tarjeta);
    }
}

function abrirModalDesdeLista(monumento) {
    const modal = document.getElementById('modalEmergente');
    const modalImg = document.getElementById('modalImg');
    const modalTitle = document.getElementById('modalTitle');
    const modalDesc = document.getElementById('modalDesc');
    const btnFav = document.getElementById('btnFavoritoModal');
    const btnVis = document.getElementById('btnVisitadoModal');
    
    if (modal && modalImg && modalTitle && modalDesc) {
        modalImg.src = monumento.imagen_grande || monumento.imagen_mini || '';
        modalTitle.textContent = monumento.nombre;
        modalDesc.textContent = monumento.descripcion || 'Sin descripcion disponible';
        window.monumentoIdActual = monumento.id;
        
        if (btnFav) {
            btnFav.textContent = favoritosIds.has(monumento.id) ? 'Quitar de favoritos' : 'Agregar a favoritos';
        }
        if (btnVis) {
            btnVis.textContent = visitadosIds.has(monumento.id) ? 'Quitar de visitados' : 'Marcar como visitado';
        }
        
        modal.style.display = 'flex';
    }
}

function configurarFavoritosPage() {
    const backToIndice = document.getElementById('backToIndiceBtn');
    const backToHome = document.getElementById('backToHomeFavBtn');
    
    if (backToIndice) backToIndice.onclick = () => window.location.href = 'indice.html';
    if (backToHome) backToHome.onclick = () => window.location.href = 'index.html';
    
    if (document.getElementById('favoritosContainer')) {
        setTimeout(() => {
            cargarPaginaFavoritosYVisitados();
        }, 100);
    }
}

function configurarNavegacion() {
    const btnIndice = document.getElementById('irIndiceBtn');
    if (btnIndice) {
        btnIndice.onclick = () => window.location.href = 'indice.html';
    }
    
    const backBtn = document.getElementById('backToHomeBtn');
    if (backBtn) {
        backBtn.onclick = () => window.location.href = 'index.html';
    }
    
    const verFavoritosBtn = document.getElementById('verFavoritosBtn');
    if (verFavoritosBtn) {
        verFavoritosBtn.onclick = () => {
            if (!usuarioActual) {
                alert('Inicia sesion para ver tus monumentos favoritos');
                const loginModal = document.getElementById('loginModal');
                if (loginModal) loginModal.style.display = 'flex';
                return;
            }
            window.location.href = 'favoritos.html';
        };
    }
}

document.addEventListener('DOMContentLoaded', () => {
    verificarSesion();
    configurarLoginModal();
    configurarModalMonumentos();
    configurarNavegacion();
    configurarFavoritosPage();
});