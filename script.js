document.addEventListener('DOMContentLoaded', () => {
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
});
