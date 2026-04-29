/* ============================================
   Main JavaScript
   UX/UI Portfolio
   ============================================ */

document.addEventListener('DOMContentLoaded', function() {
  // Initialize all components
  initNavigation();
  initScrollAnimations();
  initSmoothScroll();
  initMobileMenu();
  initFilters();
  initProcessCards();

  // Handle window resize to maintain perfect circular positioning
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      initProcessCards();
    }, 250); // Debounce resize events
  });

  // Trigger initial animations
  setTimeout(triggerAnimations, 100);
});

/* ============================================
   Navigation - Sticky Header Effect
   ============================================ */

function initNavigation() {
  const navbar = document.querySelector('.navbar-wrapper');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;

    // Add background on scroll
    if (currentScroll > 50) {
      navbar.style.backgroundColor = 'rgba(240, 196, 255, 0.5)';
      navbar.style.backdropFilter = 'blur(40px)';
      navbar.style.transition = 'background-color 0.3s ease, backdrop-filter 0.3s ease';
    } else {
      navbar.style.backgroundColor = 'transparent';
      navbar.style.backdropFilter = 'none';
    }

    lastScroll = currentScroll;
  });

  // Update active nav link based on scroll position
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 150;
      const sectionHeight = section.clientHeight;
      if (pageYOffset >= sectionTop && pageYOffset < sectionTop + sectionHeight) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  });
}

/* ============================================
   Scroll Animations
   ============================================ */

function initScrollAnimations() {
  // Handle scroll-based animation for skill cards 2 & 3
  initSkillCardScrollAnimation();

  // Standard intersection observer for other elements
  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // Skip skill cards - they're handled by scroll animation
        if (entry.target.classList.contains('skills-card')) return;

        entry.target.classList.add('animate-in');
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  // Observe elements with data-animate attribute (excluding skill cards)
  const animatedElements = document.querySelectorAll('[data-animate]');
  animatedElements.forEach(el => {
    if (!el.classList.contains('skills-card')) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
      observer.observe(el);
    }
  });
}

/* ============================================
   Skill Card Scroll Animation
   Cards 2 & 3 slide up based on scroll position
   ============================================ */

function initSkillCardScrollAnimation() {
  const skillsSection = document.querySelector('#skills');
  if (!skillsSection) return;

  const skillCards = document.querySelectorAll('.skills-card');
  if (skillCards.length < 3) return;

  // Get card 2 and 3
  const card2 = skillCards[1];
  const card3 = skillCards[2];

  // IMPORTANT: Add class to disable transitions completely
  [card2, card3].forEach(card => {
    card.classList.add('no-transition');
  });

  // Set initial state - cards visible from start, just positioned low
  [card2, card3].forEach((card, index) => {
    card.style.opacity = '1'; // Fully visible from start
    card.style.transform = `translateY(${1000 + (index * 500)}px)`;
  });

  // Simple scroll handler without RAF for more direct response
  window.addEventListener('scroll', updateCardPositions, { passive: true });

  function updateCardPositions() {
    const sectionRect = skillsSection.getBoundingClientRect();
    const sectionTop = sectionRect.top;
    const windowHeight = window.innerHeight;

    // Calculate progress - 0 to 1 as section enters viewport
    let progress = 0;

    // Animate over LARGER scroll range - 3x viewport height for smooth multi-scroll
    const startPosition = windowHeight * 2.0;  // Start when section is 2x viewport above
    const endPosition = -windowHeight * 1.0;  // End when section is 1x viewport below
    const totalRange = startPosition - endPosition;  // = 3x viewport height

    if (sectionTop < startPosition && sectionTop > endPosition) {
      const currentScroll = startPosition - sectionTop;
      progress = Math.max(0, Math.min(1, currentScroll / totalRange));
    } else if (sectionTop <= endPosition) {
      progress = 1; // Fully scrolled past section
    }

    // Card 2 - moves from 1000px to 0 based on progress
    const card2Y = 1000 * (1 - progress);
    card2.style.transform = `translateY(${card2Y}px)`;

    // Card 3 - moves from 1500px to 0 based on progress
    const card3Y = 1500 * (1 - progress);
    card3.style.transform = `translateY(${card3Y}px)`;
  }

  // Initial update
  updateCardPositions();
}

function triggerAnimations() {
  // Trigger initial animations for elements in viewport
  const animatedElements = document.querySelectorAll('[data-animate]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-in');
      }
    });
  }, { threshold: 0.1 });

  animatedElements.forEach(el => observer.observe(el));
}

/* ============================================
   Smooth Scroll
   ============================================ */

function initSmoothScroll() {
  const links = document.querySelectorAll('a[href^="#"]');
  links.forEach(link => {
    link.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (href === '#') return;

      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const headerOffset = 80;
        const elementPosition = target.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });

        // Close mobile menu if open
        const mobileMenu = document.querySelector('.nav-menu-wrapper');
        if (mobileMenu) {
          mobileMenu.classList.remove('active');
        }
      }
    });
  });
}

/* ============================================
   Mobile Menu Toggle
   ============================================ */

function initMobileMenu() {
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const menuWrapper = document.querySelector('.nav-menu-wrapper');

  if (!menuBtn || !menuWrapper) return;

  menuBtn.addEventListener('click', () => {
    menuWrapper.classList.toggle('active');
    menuBtn.classList.toggle('active');

    // Animate hamburger to X
    const spans = menuBtn.querySelectorAll('span');
    if (menuWrapper.classList.contains('active')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans[0].style.transform = 'none';
      spans[1].style.opacity = '1';
      spans[2].style.transform = 'none';
    }
  });

  // Close menu when clicking outside
  document.addEventListener('click', (e) => {
    if (!menuWrapper.contains(e.target) && !menuBtn.contains(e.target)) {
      menuWrapper.classList.remove('active');
      menuBtn.classList.remove('active');
      const spans = menuBtn.querySelectorAll('span');
      spans[0].style.transform = 'none';
      spans[1].style.opacity = '1';
      spans[2].style.transform = 'none';
    }
  });
}

/* ============================================
   Works Page Filter
   ============================================ */

function initFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const workItems = document.querySelectorAll('.work-item');

  if (filterBtns.length === 0 || workItems.length === 0) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Remove active class from all buttons
      filterBtns.forEach(b => b.classList.remove('active'));
      // Add active class to clicked button
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      workItems.forEach(item => {
        const category = item.getAttribute('data-category');

        if (filter === 'all' || category === filter) {
          item.classList.remove('hidden');
          item.style.opacity = '0';
          item.style.transform = 'scale(0.9)';
          setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'scale(1)';
          }, 50);
        } else {
          item.classList.add('hidden');
        }
      });
    });
  });
}

/* ============================================
   Process Cards Positioning
   ============================================ */

function initProcessCards() {
  const container = document.getElementById('processCircular');
  const items = document.querySelectorAll('.process-item');

  if (!container || items.length === 0) return;

  // Fixed dimensions as specified
  const centerX = 300;  // Half of 600
  const centerY = 300;  // Half of 600
  const radius = 210;    // Radius for circular positioning
  const cardWidth = 150;  // Width of each card

  // Update SVG circle to match specifications
  const svgElement = container.querySelector('#processCircleSvg');
  if (svgElement) {
    const svgCircle = svgElement.querySelector('circle');
    if (svgCircle) {
      svgCircle.setAttribute('cx', centerX);
      svgCircle.setAttribute('cy', centerY);
      svgCircle.setAttribute('r', radius);
    }
  }

  // Position each card using exact mathematical formula
  items.forEach((item, index) => {
    // Calculate angle starting from top (-90 degrees)
    const angle = (index / items.length) * 2 * Math.PI - Math.PI / 2;

    // Calculate position using circular coordinates
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);

    // Apply positioning - no hardcoded values
    item.style.position = 'absolute';
    item.style.width = `${cardWidth}px`;
    item.style.left = `${x}px`;
    item.style.top = `${y}px`;
    item.style.transform = 'translate(-50%, -50%)';
  });
}

/* ============================================
   Skill Card Hover Effect Enhancement
   ============================================ */

const skillCards = document.querySelectorAll('.skill-card');
skillCards.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  });
});

/* ============================================
   Project Card Parallax Effect
   ============================================ */

const projectCards = document.querySelectorAll('.project-card');
projectCards.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    card.style.transform = `perspective(1000px) rotateX(${y * 5}deg) rotateY(${x * -5}deg) translateY(-8px)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = 'translateY(0)';
  });
});

/* ============================================
   Typing Effect for Hero (Optional)
   ============================================ */

function typeWriter(element, text, speed = 100) {
  let i = 0;
  element.innerHTML = '';

  function type() {
    if (i < text.length) {
      element.innerHTML += text.charAt(i);
      i++;
      setTimeout(type, speed);
    }
  }

  type();
}

/* ============================================
   Scroll Progress Indicator
   ============================================ */

function initScrollProgress() {
  // Create progress bar
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress-bar';
  progressBar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 3px;
    background: var(--blue);
    z-index: 10001;
    transition: width 0.1s ease;
  `;
  document.body.appendChild(progressBar);

  window.addEventListener('scroll', () => {
    const scrollTop = document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = (scrollTop / scrollHeight) * 100;
    progressBar.style.width = `${progress}%`;
  });
}

// Initialize scroll progress
initScrollProgress();

/* ============================================
   Console Welcome Message
   ============================================ */

console.log('%c🎨 UX/UI Portfolio', 'font-size: 24px; font-weight: bold; color: #2932ff;');
console.log('%cDesign inspired by betteropenbaarbestuur.nl', 'font-size: 14px; color: #070c77;');
