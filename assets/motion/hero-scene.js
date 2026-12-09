/* Hero scene: the video autoplays muted and loops. Copy and beats play once in order.
   Reduced motion or data-motion="off" keeps the poster frame and skips the timeline.
   Without GSAP, the copy and beats show in their final state. */
(function () {
  var root = document.querySelector('[data-hero-scene]');
  if (!root) return;
  var video = root.querySelector('.hero-scene__img');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
               document.documentElement.getAttribute('data-motion') === 'off';

  if (video) {
    if (reduce) {
      video.removeAttribute('autoplay');
      video.pause();
    } else {
      var played = video.play();
      if (played && typeof played.catch === 'function') played.catch(function () {});
    }
  }

  if (typeof window.gsap === 'undefined' || reduce) return;

  var gsap = window.gsap;
  var copy = root.querySelector('.hero-scene__copy');
  var beats = root.querySelectorAll('.hero-scene__beat');
  var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from(copy.children, { y: 26, opacity: 0, duration: 0.9, stagger: 0.14 }, 0.3)
    .from(beats, { y: 14, opacity: 0, duration: 0.6, stagger: 0.3 }, 1.8);

  window.addEventListener('pagehide', function () { tl.kill(); }, { once: true });
})();
