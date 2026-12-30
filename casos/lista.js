// Lista de casos para la pantalla general y la de bodega.
// Muestra los más nuevos; al buscar mira primero esos y, si no aparece, pide los antiguos.
const casosAromaker = {
  plano: t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
  resumen(p, x, titulo) {
    const linea = (t, c) => { if (!t) return; const s = document.createElement('span'); s.textContent = t; if (c) s.className = c; p.append(s); };
    const h = document.createElement(titulo); h.textContent = 'Caso N° ' + x.numero + ' · ' + (x.pedido ? x.canal + ' ' + x.pedido : 'Sin venta asociada'); p.append(h);
    linea([x.tipo, x.donde, x.que].filter(Boolean).join(' · ')); linea(x.detalle);
    linea([x.fecha, x.resp, x.vend && 'Vendedor ' + x.vend].filter(Boolean).join(' · '), 'g');
    linea(x.listos >= x.pasos ? 'Completo' : 'Pasos listos: ' + x.listos + ' de ' + x.pasos, 'g');
    linea(x.obs, 'obs');
  },
  // o: { lista, buscar, dice, pide, filtro(x), vacio(), abre(x) }
  crea(o) {
    let casos = [], viejos = [], mas = false, turno = 0, reloj;
    const palabras = () => this.plano(o.buscar.value).split(/\s+/).filter(Boolean);
    const boton = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; o.lista.append(b); return b; };
    const pinta = () => {
      const q = palabras(); o.lista.replaceChildren();
      const cumple = x => q.every(p => this.plano([x.numero, x.fecha, x.resp, x.canal, x.pedido, x.vend, x.tipo, x.donde, x.que, x.detalle, x.obs].join(' ')).includes(p));
      const v = q.length ? [...casos.filter(cumple), ...viejos.filter(x => !casos.some(y => y.numero === x.numero))] : casos.filter(o.filtro);
      v.forEach(x => { const b = boton('', () => o.abre(x)); this.resumen(b, x, 'b'); });
      if (q.length && mas && !viejos.length && v.length) boton('Buscar también en los más antiguos', antiguos).className = 'ok';
      return v.length;
    };
    const antiguos = async () => {
      const t = ++turno; o.dice('Buscando en los casos más antiguos…');
      try { const d = await o.pide('lista=1&antiguos=1&q=' + encodeURIComponent(o.buscar.value)); if (t !== turno) return;
        viejos = d.lista || []; o.dice(pinta() ? '' : 'No encontré ningún caso con esos datos.'); if (!viejos.length && o.lista.lastChild?.className === 'ok') { o.lista.lastChild.remove(); o.dice('No hay más casos con esos datos.'); }
      } catch (e) { if (t === turno) o.dice('No pude buscar en los casos antiguos. Revisa la conexión e intenta de nuevo.'); }
    };
    const muestra = () => {
      clearTimeout(reloj); turno++; viejos = [];
      const n = pinta(), q = palabras();
      if (!n && q.length && mas) { o.dice('Buscando en los casos más antiguos…'); reloj = setTimeout(antiguos, 700); }
      else o.dice(n ? '' : q.length ? 'No encontré ningún caso con esos datos.' : casos.length ? o.vacio() : 'Todavía no hay casos.');
    };
    o.buscar.oninput = muestra;
    return { muestra, async carga() {
      o.dice('Cargando los casos…');
      try { const d = await o.pide('lista=1'); if (!d.lista || !('mas' in d)) throw Error('version'); casos = d.lista; mas = d.mas; muestra(); }
      catch (e) { o.dice(e.message === 'codigo' ? 'Escribe el código del equipo.' : e.message === 'version' ? 'Falta actualizar el script para ver los casos.' : 'No pude cargar los casos. Revisa la conexión y toca Actualizar.'); }
    } };
  }
};
