document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============ TRATAMENTOS: abrir/fechar descrição ============ */
  const cards = document.querySelectorAll('.tmt-card');
  let active = null;

  function setActive(next) {
    active = next;
    cards.forEach((card, i) => card.classList.toggle('is-open', i === active));
  }

  cards.forEach((card, i) => {
    card.addEventListener('mouseenter', () => setActive(i));
    card.addEventListener('mouseleave', () => setActive(null));
    card.addEventListener('click', () => setActive(active === i ? null : i));
  });

  /* ============ TILT 3D (apenas mouse fino / desktop) ============ */
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover && !reduceMotion) {
    cards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rx = (0.5 - py) * 7;   // inclinação vertical
        const ry = (px - 0.5) * 7;   // inclinação horizontal
        card.style.transform =
          'perspective(800px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' +
          ry.toFixed(2) + 'deg) scale(1.015)';
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ============ FAQ (acordeão — um aberto por vez) ============ */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const q = item.querySelector('.faq-q');
    const wrap = item.querySelector('.faq-a-wrap');
    q.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-a-wrap').style.maxHeight = null;
      });
      if (willOpen) {
        item.classList.add('is-open');
        q.setAttribute('aria-expanded', 'true');
        wrap.style.maxHeight = wrap.scrollHeight + 'px';
      }
    });
  });
  window.addEventListener('resize', () => {
    const openWrap = document.querySelector('.faq-item.is-open .faq-a-wrap');
    if (openWrap) openWrap.style.maxHeight = openWrap.scrollHeight + 'px';
  });

  /* ============ FAIXA DE SELOS (marquee infinito + arrastável) ============ */
  const marquee = document.getElementById('badgesMarquee');
  const track = document.getElementById('badgesTrack');
  if (marquee && track) {
    // Duplica o conjunto uma vez para o loop ficar sem salto visível.
    Array.from(track.children).forEach((node) => {
      track.appendChild(node.cloneNode(true));
    });

    let half = 0;
    const measure = () => { half = track.scrollWidth / 2; };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);

    let offset = 0;
    const speed = 0.5; // px por frame (~30px/s)
    let paused = false;
    let dragging = false;
    let startX = 0;
    let startOffset = 0;

    const wrap = () => {
      if (half <= 0) return;
      while (offset <= -half) offset += half;
      while (offset > 0) offset -= half;
    };
    const apply = () => {
      track.style.transform = 'translateX(' + offset + 'px)';
    };

    const frame = () => {
      if (!dragging && !paused && !reduceMotion) offset -= speed;
      wrap();
      apply();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    // Pausa no hover (desktop).
    marquee.addEventListener('mouseenter', () => { paused = true; });
    marquee.addEventListener('mouseleave', () => { if (!dragging) paused = false; });

    // Arrasto (mouse + touch via pointer events). Pausa enquanto toca (mobile).
    marquee.addEventListener('pointerdown', (e) => {
      dragging = true;
      paused = true;
      marquee.classList.add('is-grabbing');
      startX = e.clientX;
      startOffset = offset;
      try { marquee.setPointerCapture(e.pointerId); } catch (err) {}
    });
    marquee.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      offset = startOffset + (e.clientX - startX);
      wrap();
      apply();
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      marquee.classList.remove('is-grabbing');
      try { marquee.releasePointerCapture(e.pointerId); } catch (err) {}
      paused = marquee.matches(':hover'); // retoma se o mouse já saiu
    };
    marquee.addEventListener('pointerup', endDrag);
    marquee.addEventListener('pointercancel', endDrag);
  }

  /* ============ REVEAL ON SCROLL ============ */
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window && !reduceMotion) {
    document.documentElement.classList.add('reveal-ready');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* ============ PARALLAX (hero + fundadoras) ============ */
  const parallaxEls = [];
  const heroImg = document.querySelector('.hero-photo img');
  const aboutImg = document.querySelector('.about-photo img');
  if (heroImg) parallaxEls.push({ el: heroImg, factor: 0.06 });
  if (aboutImg) parallaxEls.push({ el: aboutImg, factor: 0.08 });

  if (parallaxEls.length && !reduceMotion) {
    parallaxEls.forEach((p) => { p.el.style.willChange = 'transform'; });
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      parallaxEls.forEach((p) => {
        const r = p.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) { ticking = false; return; }
        const delta = (r.top + r.height / 2) - vh / 2;
        let ty = -delta * p.factor;
        ty = Math.max(-30, Math.min(30, ty));
        // scale > 1 dá folga para mover sem revelar bordas.
        p.el.style.transform = 'translateY(' + ty.toFixed(1) + 'px) scale(1.12)';
      });
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }
});
