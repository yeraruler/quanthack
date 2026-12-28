// Библиотеки интерфейса одним файлом: берём только то, что нужно. Сборка: npm run ui
import { animate } from 'motion/mini';
import { inView, stagger } from 'motion';
import EmblaCarousel from 'embla-carousel';
import Fuse from 'fuse.js/basic';
import PhotoSwipe from 'photoswipe';
import Lenis from 'lenis';
window.lib = { animate, stagger, Embla: EmblaCarousel, Fuse, PhotoSwipe, Lenis, inView };
