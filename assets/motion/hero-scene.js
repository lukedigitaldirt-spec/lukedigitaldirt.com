/* Hero scene timeline: slow push-in on the image, then copy and beats in order.
   Plays once. With no GSAP, reduced motion, or data-motion="off", the markup shows its final state. */
(function () {
  var root = document.querySelector('[data-hero-scene]');
  if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
               document.documentElement.getAttribute('data-motion') === 'off';
  if (typeof window.gsap === 'undefined' || reduce) return;

  var gsap = window.gsap;
  var img = root.querySelector('.hero-scene__img');
  var copy = root.querySelector('.hero-scene__copy');
  var beats = root.querySelectorAll('.hero-scene__beat');

  var push = gsap.fromTo(img, { scale: 1.08 }, { scale: 1, duration: 18, ease: 'none' });
  var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from(copy.children, { y: 26, opacity: 0, duration: 0.9, stagger: 0.14 }, 0.3)
    .from(beats, { y: 14, opacity: 0, duration: 0.6, stagger: 0.3 }, 1.8);

  window.addEventListener('pagehide', function () { push.kill(); tl.kill(); }, { once: true });
})();
