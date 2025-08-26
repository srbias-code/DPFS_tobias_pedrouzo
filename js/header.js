// Header functionality
document.addEventListener('DOMContentLoaded', function() {
    // Cache DOM elements
    const header = document.querySelector('.site-header');
    const menuToggle = document.querySelector('[data-menu-toggle]');
    const mainNav = document.querySelector('.main-nav');
    const menuOverlay = document.querySelector('.menu-overlay');
    const dropdowns = document.querySelectorAll('.dropdown');
    const navLinks = document.querySelectorAll('.nav-link');
    const dropdownIcons = document.querySelectorAll('.dropdown-icon');
    
    // State variables
    let lastScrollTop = 0;
    let isScrolling = false;
    let resizeTimer;
    let scrollTimeout;
    
    // Mobile menu toggle
    if (menuToggle && mainNav) {
        menuToggle.addEventListener('click', function() {
            const isExpanded = this.getAttribute('aria-expanded') === 'true';
            this.setAttribute('aria-expanded', !isExpanded);
            mainNav.classList.toggle('active');
            if (menuOverlay) menuOverlay.classList.toggle('active');
            document.body.style.overflow = isExpanded ? '' : 'hidden';
        });
    }
    
    // Close menu when clicking overlay
    if (menuOverlay) {
        menuOverlay.addEventListener('click', function() {
            mainNav.classList.remove('active');
            if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
            this.classList.remove('active');
            document.body.style.overflow = '';
        });
    }
    
    // Dropdown functionality
    dropdowns.forEach(dropdown => {
        const link = dropdown.querySelector('.nav-link');
        const menu = dropdown.querySelector('.dropdown-menu');
        
        if (link && menu) {
            // Toggle dropdown on click (mobile)
            link.addEventListener('click', function(e) {
                if (window.innerWidth < 1024) {
                    e.preventDefault();
                    this.parentElement.classList.toggle('open');
                }
            });
            
            // Show dropdown on hover (desktop)
            if (window.innerWidth >= 1024) {
                dropdown.addEventListener('mouseenter', function() {
                    this.classList.add('open');
                });
                
                dropdown.addEventListener('mouseleave', function() {
                    this.classList.remove('open');
                });
            }
        }
    });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.dropdown')) {
            document.querySelectorAll('.dropdown').forEach(dropdown => {
                dropdown.classList.remove('open');
            });
        }
    });
    
    // Header scroll effect
    window.addEventListener('scroll', function() {
        const currentScroll = window.pageYOffset;
        
        if (currentScroll <= 0) {
            header.classList.remove('scroll-up');
            return;
        }
        
        if (currentScroll > lastScrollTop && !header.classList.contains('scroll-down')) {
            // Scrolling down
            header.classList.remove('scroll-up');
            header.classList.add('scroll-down');
        } else if (currentScroll < lastScrollTop && header.classList.contains('scroll-down')) {
            // Scrolling up
            header.classList.remove('scroll-down');
            header.classList.add('scroll-up');
        }
        
        // Add/remove scrolled class for styling
        if (currentScroll > 10) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        lastScrollTop = currentScroll;
    });
    
    // Update active link on scroll
    function updateActiveLink() {
        const scrollPosition = window.scrollY + 100;
        
        document.querySelectorAll('section').forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');
            
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                document.querySelectorAll('.nav-link').forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#' || href === '') return;
            
            e.preventDefault();
            
            const targetElement = document.querySelector(href);
            if (targetElement) {
                const headerHeight = header.offsetHeight;
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
                
                // Close mobile menu if open
                if (mainNav && mainNav.classList.contains('active')) {
                    mainNav.classList.remove('active');
                    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
                    if (menuOverlay) menuOverlay.classList.remove('active');
                    document.body.style.overflow = '';
                }
            }
        });
    });
    
    // Handle window resize
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            // Close mobile menu when resizing to desktop
            if (window.innerWidth >= 1024 && mainNav && mainNav.classList.contains('active')) {
                mainNav.classList.remove('active');
                if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
                if (menuOverlay) menuOverlay.classList.remove('active');
                document.body.style.overflow = '';
            }
        }, 250);
    });
    
    // Add loaded class when everything is ready
    document.body.classList.add('header-loaded');
    
    // Initial scroll check
    window.dispatchEvent(new Event('scroll'));
    updateActiveLink();
});

// Check if mobile view
const isMobile = () => window.innerWidth <= 1024;

// Toggle mobile menu
function toggleMobileMenu() {
    const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
    
    // Toggle menu state
    menuToggle.classList.toggle('active');
    mainNav.classList.toggle('active');
    if (menuOverlay) menuOverlay.classList.toggle('active');
    document.body.classList.toggle('menu-open');
    menuToggle.setAttribute('aria-expanded', !isExpanded);
    
    // Lock body scroll when menu is open
    if (!isExpanded) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

// Close mobile menu
function closeMobileMenu() {
    menuToggle.classList.remove('active');
    mainNav.classList.remove('active');
    if (menuOverlay) menuOverlay.classList.remove('active');
    document.body.classList.remove('menu-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
}

// Toggle dropdown menu
function toggleDropdown(trigger, show = null) {
    const dropdown = trigger.nextElementSibling;
    const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
    
    // If show is not specified, toggle the current state
    const shouldShow = show !== null ? show : !isExpanded;
    
    // Close all other dropdowns first
    if (shouldShow) {
        document.querySelectorAll('[data-dropdown-trigger]').forEach(t => {
            if (t !== trigger) {
                t.setAttribute('aria-expanded', 'false');
                t.nextElementSibling.classList.remove('active');
            }
        });
    }
    
    // Toggle current dropdown
    trigger.setAttribute('aria-expanded', shouldShow);
    dropdown.classList.toggle('active', shouldShow);
}

// Close all dropdowns
function closeAllDropdowns() {
    document.querySelectorAll('[data-dropdown-trigger]').forEach(trigger => {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.nextElementSibling.classList.remove('active');
    });
}

// Handle scroll events
function handleScroll() {
    if (isScrolling) return;
    
    isScrolling = true;
    const st = window.pageYOffset || document.documentElement.scrollTop;
    
    // Add/remove scrolled class based on scroll position
    if (st > 20) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
    
    // Hide/show header on scroll (desktop only)
    if (!isMobile()) {
        if (st > lastScrollTop && st > 100) {
            // Scroll down - hide header
            header.style.transform = 'translateY(-100%)';
        } else {
            // Scroll up - show header
            header.style.transform = 'translateY(0)';
        }
    }
    
    lastScrollTop = st <= 0 ? 0 : st;
    
    // Reset scrolling flag
    requestAnimationFrame(() => {
        isScrolling = false;
    });
}

// Update active navigation link based on scroll position
function updateActiveLink() {
    const scrollPosition = window.scrollY + 100;
    let activeSection = null;
    
    // Find the section in view
    document.querySelectorAll('section[id]').forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;
        
        if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
            activeSection = section.id;
        }
    });
    
    // Update active state of navigation links
    navLinks.forEach(link => {
        const href = link.getAttribute('href').replace(/^\//, '');
        link.classList.toggle('active', 
            (activeSection && `#${activeSection}` === href) || 
            (!activeSection && href === '')
        );
    });
}

// Smooth scroll to target element
function smoothScroll(target) {
    if (!target) return;
    
    const headerHeight = header.offsetHeight;
    const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;
    const startPosition = window.pageYOffset;
    const distance = targetPosition - startPosition;
    const duration = 800;
    let start = null;
    
    function step(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        const percentage = Math.min(progress / duration, 1);
        
        // Easing function (easeInOutQuad)
        const easeInOutQuad = t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        
        window.scrollTo(0, startPosition + distance * easeInOutQuad(percentage));
        
        if (progress < duration) {
            window.requestAnimationFrame(step);
        }
    }
    
    window.requestAnimationFrame(step);
}

// Event Listeners

// Mobile menu toggle
if (menuToggle) {
    menuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMobileMenu();
    });
}

// Close menu when clicking on overlay
if (menuOverlay) {
    menuOverlay.addEventListener('click', closeMobileMenu);
}

// Dropdown menus
const dropdownTriggers = document.querySelectorAll('[data-dropdown-trigger]');
dropdownTriggers.forEach(trigger => {
    // Desktop hover
    if (!isMobile()) {
        trigger.addEventListener('mouseenter', () => toggleDropdown(trigger, true));
        trigger.addEventListener('mouseleave', () => toggleDropdown(trigger, false));
    }
    
    // Mobile/tablet click
    trigger.addEventListener('click', (e) => {
        if (isMobile()) {
            e.preventDefault();
            e.stopPropagation();
            toggleDropdown(trigger);
        }
        // Mobile/tablet click
        trigger.addEventListener('click', (e) => {
            if (isMobile()) {
                e.preventDefault();
                e.stopPropagation();
                toggleDropdown(trigger);
            }
        });
    });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.dropdown') && !e.target.closest('[data-dropdown-trigger]')) {
            closeAllDropdowns();
        }
    });
    
    // Smooth scroll for anchor links
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        
        const targetId = link.getAttribute('href');
        if (targetId === '#' || targetId === '') return;
        
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            e.preventDefault();
            smoothScroll(targetElement);
            
            // Close mobile menu if open
            if (isMobile() && mainNav.classList.contains('active')) {
                closeMobileMenu();
            }
        }
    });
    
    // Toggle search input on mobile
    if (searchButton && searchInput) {
        searchButton.addEventListener('click', (e) => {
            if (isMobile()) {
                e.preventDefault();
                searchInput.classList.toggle('active');
                if (searchInput.classList.contains('active')) {
                    searchInput.focus();
                }
            }
        });
    }
    
    // Handle window resize
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            // Reset mobile menu if resizing to desktop
            if (!isMobile() && mainNav && mainNav.classList.contains('active')) {
                closeMobileMenu();
                closeAllDropdowns();
            }
        }, 250);
    });
    
    // Handle scroll events with throttling
    window.addEventListener('scroll', () => {
        if (!scrollTimeout) {
            scrollTimeout = setTimeout(() => {
                handleScroll();
                updateActiveLink();
                scrollTimeout = null;
            }, 100);
        }
    }, { passive: true });
    
    // Initialize
    handleScroll();
    updateActiveLink();
    
    // Add loaded class to body when everything is ready
    document.body.classList.add('header-loaded');
});
