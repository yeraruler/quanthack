// Библиотеки интерфейса одним файлом: берём только то, что нужно. Сборка: npm run ui
import { animate } from 'motion/mini';
import { stagger } from 'motion';
import EmblaCarousel from 'embla-carousel';
import Fuse from 'fuse.js/basic';
import PhotoSwipe from 'photoswipe';
window.lib = { animate, stagger, Embla: EmblaCarousel, Fuse, PhotoSwipe };
