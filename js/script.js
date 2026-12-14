document.addEventListener('DOMContentLoaded', () => {
  // Quien pide menos movimiento en los ajustes del sistema no recibe
  // ninguna animación gobernada por JS. El CSS hace su parte por separado.
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  const overlay = document.querySelector('.nav-overlay');

  const heroMedia = document.querySelector('.hero, .page-hero');

  let threshold = 80;
  const measure = () => {
    threshold = heroMedia
      ? Math.max(heroMedia.offsetHeight - header.offsetHeight, 0)
      : 80;
  };

  const onScroll = () => {
    if (window.scrollY > threshold) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  };

  measure();
  onScroll();
  window.addEventListener('scroll', onScroll);
  window.addEventListener('resize', () => { measure(); onScroll(); });
  window.addEventListener('load', () => { measure(); onScroll(); });

  // El botón debe anunciar su estado a los lectores de pantalla: sin esto
  // se leía siempre "Abrir menú", incluso con el menú ya desplegado.
  const sincronizarBoton = (abierto) => {
    toggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  };

  const closeMenu = () => {
    toggle.classList.remove('is-open');
    navLinks.classList.remove('is-open');
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
    sincronizarBoton(false);
  };

  if (toggle) {
    toggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('is-open');
      toggle.classList.toggle('is-open', isOpen);
      overlay.classList.toggle('is-open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
      sincronizarBoton(isOpen);
    });
  }

  // Escape cierra el menú y devuelve el foco al botón, como espera
  // cualquiera que navegue con teclado.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
      closeMenu();
      toggle.focus();
    }
  });
  if (overlay) overlay.addEventListener('click', closeMenu);
  // «Tratamientos» no cierra el menú móvil: ahí despliega sus categorías.
  document.querySelectorAll('.nav-links a').forEach(a => {
    if (a.parentElement.classList.contains('has-mega')) return;
    a.addEventListener('click', closeMenu);
  });

  // Megamenú de Tratamientos: se abre solo con CSS (hover y foco). Aquí
  // solo se cierra al elegir un enlace (en la propia página de
  // Tratamientos el ratón seguiría encima y el panel taparía la sección)
  // y con Escape. Vuelve a poder abrirse al sacar el ratón.
  const megaItem = document.querySelector('.has-mega');
  if (megaItem) {
    const cerrarMega = () => megaItem.classList.add('is-closed');
    megaItem.querySelectorAll('.mega a').forEach(a => a.addEventListener('click', () => {
      cerrarMega();
      a.blur();
    }));
    megaItem.addEventListener('mouseleave', () => megaItem.classList.remove('is-closed'));
    megaItem.addEventListener('focusin', (e) => {
      if (e.target === megaItem.firstElementChild) megaItem.classList.remove('is-closed');
    });
    // Menú móvil (mismo corte que el CSS, 1100px): tocar «Tratamientos»
    // abre y cierra el desplegable de categorías en lugar de navegar.
    const enlaceTratamientos = megaItem.firstElementChild;
    const menuMovil = window.matchMedia('(max-width: 1100px)');
    const plegar = (abierto) => {
      megaItem.classList.toggle('is-expanded', abierto);
      megaItem.classList.remove('is-closed');
      if (menuMovil.matches) enlaceTratamientos.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      else enlaceTratamientos.removeAttribute('aria-expanded');
    };
    enlaceTratamientos.addEventListener('click', (e) => {
      if (!menuMovil.matches) return;
      e.preventDefault();
      plegar(!megaItem.classList.contains('is-expanded'));
    });
    menuMovil.addEventListener('change', () => plegar(false));
    plegar(false);
    toggle && toggle.addEventListener('click', () => {
      if (!navLinks.classList.contains('is-open')) plegar(false);
    });
    if (overlay) overlay.addEventListener('click', () => plegar(false));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && megaItem.matches(':hover, :focus-within')) {
        megaItem.firstElementChild.focus();
        cerrarMega();
      }
    });
  }

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length && !sinMovimiento) {
    // Escalonado: dentro de una misma rejilla cada elemento entra un poco
    // después que el anterior, para que la mirada los recorra en cascada.
    // Solo en rejillas de varias columnas: en elementos apilados uno debajo
    // de otro el retardo se notaría como un simple retraso al aparecer.
    const escalonar = () => {
      const enColumnas = window.innerWidth > 720;
      revealEls.forEach(el => {
        const padre = el.parentElement;
        if (!enColumnas || !padre.classList.contains('grid')) {
          el.style.transitionDelay = '';
          return;
        }
        const hermanos = [...padre.children].filter(c => c.classList.contains('reveal'));
        if (hermanos.length < 2) return;
        // Se limita el retardo para que el último no se haga esperar
        const posicion = Math.min(hermanos.indexOf(el), 5);
        el.style.transitionDelay = `${posicion * 80}ms`;
      });
    };
    escalonar();
    window.addEventListener('resize', escalonar);

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  // Filete divisorio: se dibuja de dentro hacia fuera al llegar al bloque.
  const bloquesConFilete = document.querySelectorAll('.treat-content > .section[id]');
  if (bloquesConFilete.length && 'IntersectionObserver' in window && !sinMovimiento) {
    const ioFilete = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('divider-in');
          ioFilete.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -20% 0px' });
    bloquesConFilete.forEach(el => ioFilete.observe(el));
  } else {
    bloquesConFilete.forEach(el => el.classList.add('divider-in'));
  }

  // Parallax de cabeceras: el fondo avanza más despacio que el scroll.
  // Solo en pantallas anchas; en móvil no aporta y cuesta rendimiento.
  const capasParallax = [...document.querySelectorAll('.hero-bg, .page-hero-bg')];
  if (capasParallax.length && !sinMovimiento && !document.body.classList.contains('sin-animaciones')) {
    const FACTOR = 0.15;
    let parallaxActivo = false;
    let pendiente = false;

    const pintarParallax = () => {
      pendiente = false;
      capasParallax.forEach(capa => {
        const alto = capa.parentElement.offsetHeight;
        // Se congela al salir la cabecera de pantalla: más allá no se ve
        const recorrido = Math.min(window.scrollY, alto);
        capa.style.transform = `translate3d(0, ${recorrido * FACTOR}px, 0)`;
      });
    };

    const alHacerScroll = () => {
      if (!parallaxActivo || pendiente) return;
      pendiente = true;
      window.requestAnimationFrame(pintarParallax);
    };

    const revisarParallax = () => {
      const procede = window.innerWidth > 720;
      if (procede === parallaxActivo) return;
      parallaxActivo = procede;
      capasParallax.forEach(capa => {
        capa.classList.toggle('is-parallax', procede);
        if (!procede) capa.style.transform = '';
      });
      if (procede) pintarParallax();
    };

    revisarParallax();
    window.addEventListener('scroll', alHacerScroll, { passive: true });
    window.addEventListener('resize', () => { revisarParallax(); alHacerScroll(); });
  }

  // Contadores de las cifras: cuentan desde cero al entrar en pantalla.
  const cifras = document.querySelectorAll('[data-count]');
  if (cifras.length) {
    // El texto escrito en el HTML manda: se guarda y se restituye tal cual al
    // terminar, de modo que la animación nunca altera lo que se lee al final.
    cifras.forEach(el => { el.dataset.countFinal = el.textContent; });

    const formatear = (el, valor) => {
      const decimales = Number(el.dataset.countDecimals || 0);
      let texto;
      if (decimales > 0) {
        // Se respeta el separador decimal del texto original
        const separador = el.dataset.countFinal.includes(',') ? ',' : '.';
        texto = valor.toFixed(decimales).replace('.', separador);
      } else {
        texto = String(Math.round(valor));
        // Millares con punto, salvo en los años ("2013", no "2.013")
        if (!el.dataset.countPlain) texto = texto.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      }
      el.textContent = `${el.dataset.countPrefix || ''}${texto}${el.dataset.countSuffix || ''}`;
    };

    const contar = (el) => {
      const destino = Number(el.dataset.count);
      const DURACION = 1600;
      const inicio = performance.now();
      const paso = (ahora) => {
        const avance = Math.min((ahora - inicio) / DURACION, 1);
        // Desaceleración al final, para que el número "aterrice"
        if (avance < 1) {
          formatear(el, destino * (1 - Math.pow(1 - avance, 3)));
          window.requestAnimationFrame(paso);
        } else {
          el.textContent = el.dataset.countFinal;
        }
      };
      window.requestAnimationFrame(paso);
    };

    if ('IntersectionObserver' in window && !sinMovimiento) {
      const ioCifras = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            contar(entry.target);
            ioCifras.unobserve(entry.target);
          }
        });
      }, { threshold: 0.6 });
      cifras.forEach(el => ioCifras.observe(el));
    }
  }

  // Barra de categorías de tratamientos: subraya la sección que se está viendo.
  const catNav = document.querySelector('.cat-nav');
  if (catNav) {
    const targets = [...catNav.querySelectorAll('a[href^="#"]')]
      .map(link => ({ link, section: document.querySelector(link.getAttribute('href')) }))
      .filter(t => t.section);

    const filaCat = catNav.querySelector('.cat-nav-inner');
    // La barra se pega justo debajo de la cabecera (cuyo alto cambia
    // entre móvil y escritorio), y los saltos a cada categoría dejan
    // el título a la vista, por debajo de las dos barras.
    const colocarBarra = () => {
      const alto = header.offsetHeight;
      // Se pega un píxel por debajo del borde real de la cabecera (que puede
      // medir decimales) para que no quede una rendija entre las dos barras
      const pegada = Math.max(0, Math.floor(header.getBoundingClientRect().height) - 1);
      document.documentElement.style.setProperty('--cat-nav-top', pegada + 'px');
      document.documentElement.style.setProperty('--cat-offset', (alto + catNav.offsetHeight + (catNav.offsetHeight ? 16 : 32)) + 'px');
    };
    colocarBarra();
    window.addEventListener('resize', colocarBarra);
    // La cabecera cambia de alto al hacer scroll: se sigue su tamaño real.
    if ('ResizeObserver' in window) new ResizeObserver(colocarBarra).observe(header);
    let centrarPendiente = 0;
    // Píldora que se desliza de una categoría a otra al cambiar
    const indicador = document.createElement('span');
    indicador.className = 'cat-nav-indicator';
    indicador.setAttribute('aria-hidden', 'true');
    filaCat.prepend(indicador);
    const moverIndicador = (link) => {
      if (!link || !link.offsetWidth) return;
      indicador.style.width = link.offsetWidth + 'px';
      indicador.style.height = link.offsetHeight + 'px';
      indicador.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
      if (!indicador.classList.contains('is-ready')) {
        // La primera vez se coloca sin animación
        requestAnimationFrame(() => indicador.classList.add('is-ready'));
      }
    };
    if (targets.length) {
      const spy = () => {
        // Línea de referencia justo por debajo de la cabecera y de la propia barra
        const line = header.offsetHeight + catNav.offsetHeight + 24;
        let current = targets[0];
        targets.forEach(t => {
          if (t.section.getBoundingClientRect().top <= line) current = t;
        });
        // Al final de la página la última sección puede no llegar a cruzar la línea
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
          current = targets[targets.length - 1];
        }
        targets.forEach(t => t.link.classList.toggle('is-active', t === current));
        moverIndicador(current.link);
        // La categoría activa se desliza a la vista dentro de la barra
        // (solo en horizontal). Se espera a que la página deje de moverse:
        // desplazar la barra en mitad de un salto a una categoría lo cortaría.
        clearTimeout(centrarPendiente);
        centrarPendiente = setTimeout(() => {
          if (filaCat.scrollWidth <= filaCat.clientWidth) return;
          const l = current.link;
          filaCat.scrollTo({
            left: l.offsetLeft - parseFloat(getComputedStyle(filaCat).paddingLeft),
            behavior: sinMovimiento ? 'auto' : 'smooth'
          });
        }, 160);
      };

      // Degradados en los bordes cuando quedan categorías fuera de la vista.
      const bordes = () => {
        const max = filaCat.scrollWidth - filaCat.clientWidth;
        catNav.classList.toggle('has-more-left', filaCat.scrollLeft > 4);
        catNav.classList.toggle('has-more-right', filaCat.scrollLeft < max - 4);
      };
      filaCat.addEventListener('scroll', bordes, { passive: true });
      window.addEventListener('resize', bordes);
      bordes();

      spy();
      window.addEventListener('scroll', spy, { passive: true });
      // Al saltar desde la barra, se marca la categoría sin esperar al scroll
      window.addEventListener('hashchange', spy);
      window.addEventListener('resize', spy);
    }
  }


  // Slider de opiniones. El desplazamiento lo hace el propio navegador
  // (scroll-snap), así que aquí solo se sincronizan botones y puntos.
  document.querySelectorAll('[data-slider]').forEach(slider => {
    const viewport = slider.querySelector('[data-slider-viewport]');
    const prev = slider.querySelector('[data-slider-prev]');
    const next = slider.querySelector('[data-slider-next]');
    const dotsWrap = slider.querySelector('[data-slider-dots]');
    if (!viewport) return;

    let pages = 1;

    const pageCount = () => Math.max(1, Math.round(viewport.scrollWidth / viewport.clientWidth));
    const currentPage = () => Math.round(viewport.scrollLeft / viewport.clientWidth);

    const goTo = (page) => {
      viewport.scrollTo({ left: page * viewport.clientWidth, behavior: 'smooth' });
    };

    const buildDots = () => {
      if (!dotsWrap) return;
      dotsWrap.textContent = '';
      for (let i = 0; i < pages; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider-dot';
        dot.setAttribute('aria-label', `Ir a la página ${i + 1} de ${pages}`);
        dot.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(dot);
      }
    };

    const sync = () => {
      const page = currentPage();
      if (dotsWrap) {
        [...dotsWrap.children].forEach((dot, i) => {
          dot.classList.toggle('is-active', i === page);
          dot.setAttribute('aria-current', i === page ? 'true' : 'false');
        });
      }
      // Un margen de 1px absorbe los redondeos del scroll fraccionario
      if (prev) prev.disabled = viewport.scrollLeft <= 1;
      if (next) next.disabled = viewport.scrollLeft >= viewport.scrollWidth - viewport.clientWidth - 1;
    };

    const rebuild = () => {
      const count = pageCount();
      if (count !== pages) {
        pages = count;
        buildDots();
      }
      sync();
    };

    if (prev) prev.addEventListener('click', () => goTo(Math.max(currentPage() - 1, 0)));
    if (next) next.addEventListener('click', () => goTo(Math.min(currentPage() + 1, pages - 1)));

    viewport.addEventListener('scroll', () => {
      window.requestAnimationFrame(sync);
    }, { passive: true });

    viewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(Math.min(currentPage() + 1, pages - 1)); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.max(currentPage() - 1, 0)); }
    });

    window.addEventListener('resize', rebuild);
    pages = pageCount();
    buildDots();
    sync();

    // Avance automático. Se detiene con el ratón encima, con el foco dentro
    // o mientras se arrastra, y vuelve al principio al llegar al final.
    if (!sinMovimiento) {
      const PAUSA = 6000;
      let temporizador = null;

      const avanzar = () => {
        const ultima = currentPage() >= pages - 1;
        goTo(ultima ? 0 : currentPage() + 1);
      };
      const arrancar = () => {
        if (temporizador || pages < 2) return;
        temporizador = window.setInterval(avanzar, PAUSA);
      };
      const parar = () => {
        window.clearInterval(temporizador);
        temporizador = null;
      };
      // Tras tocar los controles, se reinicia la cuenta para no cortar la lectura
      const reiniciar = () => { parar(); arrancar(); };

      slider.addEventListener('mouseenter', parar);
      slider.addEventListener('mouseleave', arrancar);
      slider.addEventListener('focusin', parar);
      slider.addEventListener('focusout', arrancar);
      slider.addEventListener('pointerdown', parar);
      slider.addEventListener('click', reiniciar);
      // No corre en segundo plano ni con la pestaña oculta
      document.addEventListener('visibilitychange', () => {
        document.hidden ? parar() : arrancar();
      });

      arrancar();
    }
  });

  // Envío del formulario de contacto sin recargar la página.
  // Si el JS fallara, el formulario tiene action y method propios y
  // enviaría igualmente contra enviar.php, que responde en HTML.
  const form = document.querySelector('.contact-form');
  if (form && form.getAttribute('action')) {
    const aviso = form.querySelector('.form-feedback');
    const btn = form.querySelector('button[type="submit"]');

    const mostrar = (texto, esError) => {
      if (!aviso) return;
      aviso.textContent = texto;
      aviso.classList.toggle('is-error', esError);
      aviso.hidden = false;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      const original = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Enviando…';
      if (aviso) aviso.hidden = true;

      try {
        const respuesta = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });
        const datos = await respuesta.json();

        mostrar(datos.mensaje, !datos.ok);
        if (datos.ok) form.reset();
      } catch (error) {
        mostrar('No hemos podido conectar. Escríbenos por WhatsApp al 616 25 18 30 o inténtalo de nuevo en unos minutos.', true);
      } finally {
        btn.disabled = false;
        btn.textContent = original;
      }
    });
  }
  // Galería "Nuestro trabajo": ampliar cada foto de antes/después.
  const visor = document.querySelector('.work-lightbox');
  if (visor && typeof visor.showModal === 'function') {
    const visorImg = visor.querySelector('img');
    const visorTxt = visor.querySelector('.work-lightbox-caption');
    document.querySelectorAll('.work-item').forEach(item => {
      item.addEventListener('click', () => {
        const img = item.querySelector('img');
        visorImg.src = img.currentSrc || img.src;
        visorImg.alt = img.alt;
        visorTxt.textContent = item.dataset.caption || '';
        visor.showModal();
      });
    });
    visor.querySelector('.work-lightbox-close').addEventListener('click', () => visor.close());
    // Un clic fuera de la foto (sobre el fondo oscuro) también cierra.
    visor.addEventListener('click', (e) => { if (e.target === visor) visor.close(); });
  }
  // Página de productos: filtro por necesidad de la piel.
  const filtros = document.querySelectorAll('.product-filter');
  if (filtros.length) {
    const tarjetas = document.querySelectorAll('.product-card');
    filtros.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filter;
        filtros.forEach(b => {
          const activo = b === btn;
          b.classList.toggle('is-active', activo);
          b.setAttribute('aria-pressed', activo ? 'true' : 'false');
        });
        tarjetas.forEach(t => {
          const cats = (t.dataset.cat || '').split(' ');
          t.hidden = !(cat === 'todos' || cats.includes(cat));
          if (!t.hidden) t.classList.add('is-visible');
        });
      });
    });
  }

  // WhatsApp flotante: se retira mientras hay un formulario en pantalla,
  // para no tapar el botón de enviar ni competir con él.
  const waFloat = document.querySelector('.wa-float');
  const formularios = document.querySelectorAll('.contact-form');
  if (waFloat && formularios.length && 'IntersectionObserver' in window) {
    const visibles = new Set();
    const ioWa = new IntersectionObserver((entries) => {
      entries.forEach(e => e.isIntersecting ? visibles.add(e.target) : visibles.delete(e.target));
      waFloat.classList.toggle('is-hidden', visibles.size > 0);
    }, { threshold: 0.15 });
    formularios.forEach(f => ioWa.observe(f));
  }

  // Móvil: los textos largos se recortan a 4 líneas con un «Leer más».
  // Los párrafos seguidos de un mismo bloque cuentan como un solo texto:
  // se ve el principio del primero y el botón despliega todos juntos.
  // Se miden en la pantalla real, así que solo aparece donde hace falta;
  // en escritorio el texto se ve siempre entero. Quedan fuera los textos
  // legales, los formularios y las portadas.
  const movil = window.matchMedia('(max-width: 720px)');
  const LINEAS_VISIBLES = 4;
  const LINEAS_MAXIMAS = 5;
  const EXCLUIDOS = '.legal, form, .hero, .page-hero, .booking-option, .media-badge, .pillar-accordion, .product-card, .treatment';
  const valido = p => p && p.tagName === 'P' && !p.closest(EXCLUIDOS);

  // Grupos de párrafos hermanos consecutivos.
  const grupos = [];
  document.querySelectorAll('main p').forEach(p => {
    if (!valido(p) || valido(p.previousElementSibling)) return;
    const grupo = [p];
    let sig = p.nextElementSibling;
    while (valido(sig)) { grupo.push(sig); sig = sig.nextElementSibling; }
    if (grupo.reduce((n, x) => n + x.textContent.trim().length, 0) > 140) grupos.push(grupo);
  });

  const quitarRecortes = () => {
    grupos.forEach(grupo => {
      grupo.forEach(p => { p.classList.remove('is-clamped'); p.classList.remove('is-collapsed'); });
      if (grupo._leerMas) { grupo._leerMas.remove(); grupo._leerMas = null; }
    });
  };

  const aplicarRecortes = () => {
    quitarRecortes();
    if (!movil.matches) return;
    grupos.forEach(grupo => {
      if (!grupo[0].offsetParent) return;
      const lineas = grupo.reduce((n, p) =>
        n + p.scrollHeight / (parseFloat(getComputedStyle(p).lineHeight) || 24), 0);
      if (lineas <= LINEAS_MAXIMAS + 0.2) return;
      const [primero, ...resto] = grupo;
      const cerrar = (cerrado) => {
        primero.classList.toggle('is-clamped', cerrado);
        resto.forEach(p => p.classList.toggle('is-collapsed', cerrado));
      };
      cerrar(true);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'read-more';
      btn.textContent = 'Leer más';
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', () => {
        const abierto = btn.getAttribute('aria-expanded') !== 'true';
        cerrar(!abierto);
        btn.textContent = abierto ? 'Leer menos' : 'Leer más';
        btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      });
      grupo[grupo.length - 1].after(btn);
      grupo._leerMas = btn;
    });
  };

  if (grupos.length) {
    document.documentElement.style.setProperty('--read-more-lines', LINEAS_VISIBLES);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(aplicarRecortes);
    movil.addEventListener('change', aplicarRecortes);
  }

  // Carruseles que se pasan con el scroll (Nuestros servicios y, en
  // móvil, Nuestro trabajo). El bloque .hscroll se alarga lo que mide el
  // recorrido horizontal y su .hscroll-pin se queda fijo mientras tanto.
  // Si las fotos ya caben a lo ancho, o con «reducir movimiento», se
  // deja como está.
  const cabecera = document.querySelector('.site-header');
  const dos = n => String(n).padStart(2, '0');
  document.querySelectorAll('.hscroll').forEach(bloque => {
    const viewport = bloque.querySelector('.hscroll-viewport');
    const pista = bloque.querySelector('.hscroll-track');
    if (!viewport || !pista) return;
    const slides = [...pista.children];
    const actual = bloque.querySelector('.hscroll-current');
    const total = bloque.querySelector('.hscroll-total');
    if (total) total.textContent = dos(slides.length);
    let recorrido = 0;

    const pintar = (progreso) => {
      progreso = Math.min(1, Math.max(0, progreso));
      const i = Math.min(slides.length - 1, Math.round(progreso * (slides.length - 1)));
      if (actual) actual.textContent = dos(i + 1);
      bloque.style.setProperty('--hscroll-progress', ((i + 1) / slides.length).toFixed(4));
      return progreso;
    };

    const mover = () => {
      if (!bloque.classList.contains('is-scroll-driven')) return;
      const largo = bloque.offsetHeight - window.innerHeight;
      const p = pintar(largo > 0 ? -bloque.getBoundingClientRect().top / largo : 0);
      pista.style.transform = `translate3d(${-p * recorrido}px, 0, 0)`;
    };

    const medir = () => {
      bloque.classList.remove('is-scroll-driven');
      bloque.style.height = '';
      pista.style.transform = '';
      bloque.classList.remove('is-swipe');
      // Primero, en su forma normal: si todo cabe a lo ancho, nada que hacer.
      const desborda = pista.scrollWidth > pista.clientWidth + 8 ||
                       viewport.scrollWidth > viewport.clientWidth + 8;
      if (!desborda) return;
      // Con «reducir movimiento», o en los carruseles marcados con
      // data-hscroll-swipe (Nuestros servicios), se pasa solo deslizando.
      if (sinMovimiento || bloque.hasAttribute('data-hscroll-swipe')) {
        bloque.classList.add('is-swipe');
        pintar(0);
        return;
      }
      // Luego se mide ya en modo fijo, que es como se va a ver.
      bloque.classList.add('is-scroll-driven');
      bloque.style.setProperty('--hscroll-top', (cabecera ? cabecera.offsetHeight : 80) + 'px');
      const estilo = getComputedStyle(viewport);
      const visible = viewport.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      recorrido = Math.max(0, pista.scrollWidth - visible);
      if (recorrido < 8) { bloque.classList.remove('is-scroll-driven'); return; }
      bloque.style.height = (window.innerHeight + recorrido) + 'px';
      mover();
    };

    // Sin modo scroll: el contador sigue al deslizar con el dedo. Según la
    // anchura, lo que se desplaza es el visor o la propia pista.
    [viewport, pista].forEach(caja => caja.addEventListener('scroll', () => {
      if (bloque.classList.contains('is-scroll-driven')) return;
      const max = caja.scrollWidth - caja.clientWidth;
      if (max > 0) pintar(caja.scrollLeft / max);
    }, { passive: true }));

    // Con el teclado: al llegar con Tab a un elemento, la página se
    // desplaza hasta el punto en que queda a la vista.
    pista.addEventListener('focusin', (e) => {
      if (!bloque.classList.contains('is-scroll-driven')) return;
      const slide = slides.find(s => s.contains(e.target));
      if (!slide) return;
      const n = slides.indexOf(slide) / Math.max(1, slides.length - 1);
      const largo = bloque.offsetHeight - window.innerHeight;
      window.scrollTo({ top: bloque.offsetTop + n * largo, behavior: 'instant' });
    });

    let pendiente = false;
    window.addEventListener('scroll', () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; mover(); });
    }, { passive: true });
    // Solo se vuelve a medir si cambia el ancho: en el móvil la barra
    // del navegador cambia el alto al hacer scroll y no debe saltar.
    let ancho = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === ancho) return;
      ancho = window.innerWidth;
      medir();
    });
    window.addEventListener('load', medir);
    medir();
  });

  // Flechas del carrusel de Nuestros servicios (en ordenador, donde no
  // se desliza con el dedo). Avanzan una tarjeta y se desactivan en
  // los extremos.
  const servicios = document.querySelector('.services[data-hscroll-swipe]');
  if (servicios) {
    const visor = servicios.querySelector('.services-viewport');
    const pistaServ = servicios.querySelector('.services-track');
    const anterior = servicios.querySelector('[data-services-prev]');
    const siguiente = servicios.querySelector('[data-services-next]');
    // Según la anchura se desplaza el visor o la propia pista.
    const caja = () => (pistaServ.scrollWidth > pistaServ.clientWidth + 4 ? pistaServ : visor);
    const paso = () => {
      const t = servicios.querySelector('.service-slide');
      return t ? t.getBoundingClientRect().width + (parseFloat(getComputedStyle(pistaServ).columnGap) || 0) : 300;
    };
    const estado = () => {
      const c = caja();
      const max = c.scrollWidth - c.clientWidth;
      if (anterior) anterior.disabled = c.scrollLeft <= 4;
      if (siguiente) siguiente.disabled = c.scrollLeft >= max - 4;
    };
    if (anterior) anterior.addEventListener('click', () => caja().scrollBy({ left: -paso() }));
    if (siguiente) siguiente.addEventListener('click', () => caja().scrollBy({ left: paso() }));
    [visor, pistaServ].forEach(c => c.addEventListener('scroll', estado, { passive: true }));
    window.addEventListener('resize', estado);
    window.addEventListener('load', estado);
    estado();
  }


  // Portada, «Qué ofrecemos / Qué nos diferencia / Quién está detrás»:
  // en móvil cada bloque se queda cerrado y se abre al pulsar su título.
  // En escritorio se ven abiertos, como siempre.
  const acordeon = document.querySelector('.pillar-accordion');
  if (acordeon) {
    const movilAcordeon = window.matchMedia('(max-width: 720px)');
    const bloques = [...acordeon.querySelectorAll('.about-pillar')];
    bloques.forEach((bloque, n) => {
      const titulo = bloque.querySelector('h3');
      const texto = bloque.querySelector('p');
      texto.id = texto.id || `pilar-texto-${n + 1}`;
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'pillar-toggle';
      boton.setAttribute('aria-controls', texto.id);
      boton.innerHTML = `<span class="pillar-toggle-label"></span><span class="pillar-toggle-icon" aria-hidden="true"></span>`;
      boton.querySelector('.pillar-toggle-label').textContent = titulo.textContent;
      bloque._acordeon = { titulo, texto, boton, original: titulo.textContent };
      boton.addEventListener('click', () => {
        const abrir = boton.getAttribute('aria-expanded') !== 'true';
        boton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        texto.hidden = !abrir;
        bloque.classList.toggle('is-open', abrir);
      });
    });
    const preparar = () => {
      bloques.forEach(bloque => {
        const { titulo, texto, boton, original } = bloque._acordeon;
        if (movilAcordeon.matches) {
          if (!titulo.contains(boton)) { titulo.textContent = ''; titulo.appendChild(boton); }
          boton.setAttribute('aria-expanded', 'false');
          texto.hidden = true;
          bloque.classList.remove('is-open');
        } else {
          if (titulo.contains(boton)) titulo.textContent = original;
          texto.hidden = false;
          bloque.classList.remove('is-open');
        }
      });
    };
    preparar();
    movilAcordeon.addEventListener('change', preparar);
  }

  // Portada: carrusel de productos con flechas (también se desliza con
  // el dedo o el panel táctil). Cada flecha avanza una tarjeta.
  const carruselProd = document.querySelector('.home-products-carousel');
  if (carruselProd) {
    const lista = carruselProd.querySelector('.home-product-grid');
    const flechas = carruselProd.querySelectorAll('.carousel-arrow');
    const paso = () => {
      const tarjeta = lista.querySelector('.product-card');
      return tarjeta ? tarjeta.offsetWidth + parseFloat(getComputedStyle(lista).columnGap || 0) : lista.clientWidth;
    };
    const actualizar = () => {
      const max = lista.scrollWidth - lista.clientWidth - 2;
      flechas[0].disabled = lista.scrollLeft <= 2;
      flechas[1].disabled = lista.scrollLeft >= max;
    };
    flechas.forEach(f => f.addEventListener('click', () => {
      lista.scrollBy({ left: Number(f.dataset.dir) * paso(), behavior: sinMovimiento ? 'auto' : 'smooth' });
    }));
    lista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        lista.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * paso(), behavior: sinMovimiento ? 'auto' : 'smooth' });
      }
    });
    lista.addEventListener('scroll', () => requestAnimationFrame(actualizar), { passive: true });
    window.addEventListener('resize', actualizar);
    actualizar();
  }

  // Tratamientos en escritorio: barra lateral. Marca la categoría y el
  // tratamiento que se están viendo, y mantiene el enlace activo a la
  // vista dentro de la barra si esta tiene scroll propio.
  const lateral = document.querySelector('.treat-sidebar');
  if (lateral) {
    const cats = [...lateral.querySelectorAll('.treat-sidebar-list > li')].map(li => {
      const enlace = li.querySelector('.treat-sidebar-cat');
      return {
        enlace,
        seccion: document.querySelector(enlace.getAttribute('href')),
        subs: [...li.querySelectorAll(':scope > ul a')].map(a => ({ enlace: a, el: document.querySelector(a.getAttribute('href')) })).filter(x => x.el)
      };
    }).filter(c => c.seccion);

    let anterior = null;
    const marcar = () => {
      if (!lateral.offsetParent) return;
      const linea = header.offsetHeight + 40;
      let cat = cats[0];
      cats.forEach(c => { if (c.seccion.getBoundingClientRect().top <= linea) cat = c; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cat = cats[cats.length - 1];
      let sub = null;
      cat.subs.forEach(x => { if (x.el.getBoundingClientRect().top <= linea + 120) sub = x; });
      cats.forEach(c => {
        c.enlace.classList.toggle('is-active', c === cat);
        c.subs.forEach(x => x.enlace.classList.toggle('is-active', x === sub));
      });
      const activo = (sub || cat).enlace;
      if (activo !== anterior) {
        anterior = activo;
        const a = activo.getBoundingClientRect(), l = lateral.getBoundingClientRect();
        if (a.top < l.top || a.bottom > l.bottom) {
          lateral.scrollTop += a.top - l.top - lateral.clientHeight / 3;
        }
      }
    };
    marcar();
    window.addEventListener('scroll', () => requestAnimationFrame(marcar), { passive: true });
    window.addEventListener('resize', marcar);
    window.addEventListener('hashchange', marcar);
  }

  // Tratamientos en móvil: cerrada, cada ficha enseña la foto, el título
  // y sus beneficios (o las zonas, en una fila deslizable). Con «Leer más»,
  // o tocando la ficha, aparece la explicación entera. En escritorio se
  // ven completas, como siempre.
  const fichas = [...document.querySelectorAll('.treatment')];
  if (fichas.length) {
    const movilFichas = window.matchMedia('(max-width: 720px)');
    fichas.forEach((ficha, n) => {
      const cuerpo = ficha.querySelector('.treatment-body');
      const texto = cuerpo && cuerpo.querySelector(':scope > p');
      if (!texto) return;
      const beneficios = cuerpo.querySelector(':scope > .benefits');
      if (beneficios) beneficios.id = beneficios.id || `ficha-${n + 1}-mas`;
      texto.id = texto.id || `ficha-${n + 1}-texto`;
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'read-more treatment-more-btn';
      boton.setAttribute('aria-controls', [texto.id, beneficios && beneficios.id].filter(Boolean).join(' '));
      cuerpo.append(boton);
      const poner = (abierta) => {
        ficha.classList.toggle('is-open', abierta);
        boton.textContent = abierta ? 'Leer menos' : 'Leer más';
        boton.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      };
      ficha._poner = poner;
      // Toda la ficha es pulsable, salvo los enlaces y la fila de zonas
      ficha.addEventListener('click', (e) => {
        if (!ficha.classList.contains('is-collapsible')) return;
        if (e.target.closest('a, .zone-list')) return;
        poner(!ficha.classList.contains('is-open'));
      });
    });
    // Si se llega con un enlace directo a un tratamiento, se abre
    const abrirDesdeEnlace = () => {
      if (!movilFichas.matches || !location.hash) return;
      const destino = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (destino && destino._poner && destino.classList.contains('is-collapsible')) destino._poner(true);
    };
    const prepararFichas = () => {
      fichas.forEach(f => {
        if (!f._poner) return;
        f.classList.remove('is-collapsible');
        f._poner(false);
        if (movilFichas.matches) f.classList.add('is-collapsible');
      });
      abrirDesdeEnlace();
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(prepararFichas);
    movilFichas.addEventListener('change', prepararFichas);
    window.addEventListener('hashchange', abrirDesdeEnlace);
  }
  // Tratamientos: al pulsar una categoría (barra superior o lateral) la
  // página se desplaza con suavidad desde donde se esté hasta llegar.
  const enlacesSecciones = document.querySelectorAll('.cat-nav a[href^="#"], .treat-sidebar a[href^="#"]');
  if (enlacesSecciones.length) {
    let viaje = 0;
    const cancelar = () => { cancelAnimationFrame(viaje); viaje = 0; };
    // Si la persona mueve la página a mano, se deja de desplazar
    ['wheel', 'touchstart', 'keydown'].forEach(ev =>
      window.addEventListener(ev, () => { if (viaje) cancelar(); }, { passive: true }));
    const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const destinoDe = (el) =>
      el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    enlacesSecciones.forEach(enlace => enlace.addEventListener('click', (e) => {
      const id = decodeURIComponent(enlace.getAttribute('href').slice(1));
      const destino = document.getElementById(id);
      if (!destino) return;
      e.preventDefault();
      cancelar();
      const avisar = () => {
        if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      };
      const inicio = window.scrollY;
      const distancia = Math.abs(destinoDe(destino) - inicio);
      if (sinMovimiento || distancia < 2) {
        window.scrollTo(0, destinoDe(destino));
        avisar();
        return;
      }
      // Más recorrido, algo más de tiempo (entre 0,6 y 1,4 s)
      const duracion = Math.min(1400, Math.max(600, distancia * 0.35));
      const t0 = performance.now();
      const paso = (ahora) => {
        const t = Math.min(1, (ahora - t0) / duracion);
        // El destino se recalcula: la cabecera cambia de alto al bajar
        window.scrollTo(0, inicio + (destinoDe(destino) - inicio) * suave(t));
        if (t < 1) viaje = requestAnimationFrame(paso);
        else { viaje = 0; avisar(); }
      };
      viaje = requestAnimationFrame(paso);
    }));
  }

  // «Pedir cita»: en lugar de ir directamente al formulario, despliega
  // tres formas de contactar (WhatsApp, llamada y email). Un solo menú
  // para todos los botones; se coloca bajo el botón que se pulsa. Sin
  // JS, el botón sigue llevando a su enlace de siempre.
  const botonesCita = document.querySelectorAll('[data-cita]');
  if (botonesCita.length) {
    const icono = {
      wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z"/></svg>',
      tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M6.6 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.1 6.1l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z"/></svg>',
      mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m3.8 6.5 8.2 6.3 8.2-6.3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
    };
    const menuCita = document.createElement('div');
    menuCita.className = 'cita-menu';
    menuCita.id = 'menu-cita';
    menuCita.setAttribute('role', 'menu');
    menuCita.hidden = true;
    menuCita.innerHTML = `
      <a role="menuitem" href="https://wa.me/34616251830?text=Hola%2C%20me%20gustar%C3%ADa%20pedir%20cita%20en%20Luc%C3%ADa%20Parra%20Est%C3%A9tica%20y%20Salud." target="_blank" rel="noopener">${icono.wa}<span>WhatsApp<small>Escríbenos y te respondemos</small></span></a>
      <a role="menuitem" href="tel:+34616251830">${icono.tel}<span>Llamar<small>616 25 18 30</small></span></a>
      <a role="menuitem" href="mailto:info@luciaparraesteticaysalud.es?subject=Pedir%20cita">${icono.mail}<span>Email<small>info@luciaparraesteticaysalud.es</small></span></a>`;
    document.body.appendChild(menuCita);
    let botonActivo = null;

    const colocar = () => {
      if (!botonActivo) return;
      const r = botonActivo.getBoundingClientRect();
      const ancho = menuCita.offsetWidth;
      const margen = 12;
      let izq = r.right - ancho;
      izq = Math.max(margen, Math.min(izq, window.innerWidth - ancho - margen));
      // Si el botón está centrado en pantalla (hero en móvil), se centra el menú
      if (r.width > window.innerWidth * 0.4) izq = Math.max(margen, r.left + (r.width - ancho) / 2);
      let arriba = r.bottom + 10;
      if (arriba + menuCita.offsetHeight > window.innerHeight - margen) arriba = Math.max(margen, r.top - menuCita.offsetHeight - 10);
      menuCita.style.left = izq + 'px';
      menuCita.style.top = arriba + 'px';
    };
    const cerrarCita = (devolverFoco) => {
      if (!botonActivo) return;
      menuCita.classList.remove('is-open');
      menuCita.hidden = true;
      botonActivo.setAttribute('aria-expanded', 'false');
      if (devolverFoco) botonActivo.focus();
      botonActivo = null;
    };
    const abrirCita = (boton) => {
      botonActivo = boton;
      boton.setAttribute('aria-expanded', 'true');
      boton.setAttribute('aria-controls', 'menu-cita');
      menuCita.hidden = false;
      colocar();
      requestAnimationFrame(() => menuCita.classList.add('is-open'));
      menuCita.classList.add('is-open');
    };
    botonesCita.forEach(boton => boton.addEventListener('click', (e) => {
      e.preventDefault();
      if (botonActivo === boton) { cerrarCita(false); return; }
      cerrarCita(false);
      abrirCita(boton);
      if (e.detail === 0) menuCita.querySelector('a').focus();
    }));
    document.addEventListener('click', (e) => {
      if (botonActivo && !menuCita.contains(e.target) && !e.target.closest('[data-cita]')) cerrarCita(false);
    });
    menuCita.addEventListener('click', (e) => { if (e.target.closest('a')) cerrarCita(false); });
    document.addEventListener('keydown', (e) => {
      if (!botonActivo) return;
      if (e.key === 'Escape') { cerrarCita(true); return; }
      const items = [...menuCita.querySelectorAll('a')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    window.addEventListener('resize', colocar);
    window.addEventListener('scroll', colocar, { passive: true });
  }

});
