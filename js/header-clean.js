// Aurora Header Functionality
document.addEventListener('DOMContentLoaded', function() {
    // Cache DOM elements
    const header = document.querySelector('.site-header');
    const menuToggle = document.querySelector('[data-menu-toggle]');
    const mainNav = document.querySelector('.main-nav');
    const menuOverlay = document.querySelector('.menu-overlay');
    const dropdowns = document.querySelectorAll('.dropdown');
    const navLinks = document.querySelectorAll('.nav-link');
    
    // 1. Mobile Menu Toggle
    function toggleMobileMenu() {
        const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
        menuToggle.setAttribute('aria-expanded', !isExpanded);
        menuToggle.classList.toggle('active');
        mainNav.classList.toggle('active');
        menuOverlay.classList.toggle('active');
        document.body.style.overflow = isExpanded ? '' : 'hidden';
        
        // Toggle menu icon animation
        if (!isExpanded) {
            menuToggle.setAttribute('aria-label', 'Cerrar menú');
        } else {
            menuToggle.setAttribute('aria-label', 'Abrir menú');
            // Close all dropdowns when closing menu
            document.querySelectorAll('.dropdown.open').forEach(dropdown => {
                dropdown.classList.remove('open');
            });
        }
    }
    
    if (menuToggle && mainNav) {
        menuToggle.addEventListener('click', toggleMobileMenu);
    }
    
    // 2. Close menu when clicking overlay or navigation links
    function closeMobileMenu() {
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.classList.remove('active');
        mainNav.classList.remove('active');
        menuOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeMobileMenu);
    }
    
    // Close menu when clicking on nav links
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth < 1024) {
                closeMobileMenu();
            }
        });
    });
    
    // 3. Dropdown functionality
    function handleDropdownInteraction() {
        const isMobile = window.innerWidth < 1024;
        
        dropdowns.forEach(dropdown => {
            const link = dropdown.querySelector('.nav-link');
            const menu = dropdown.querySelector('.dropdown-menu');
            
            if (isMobile) {
                // Mobile: Toggle dropdown on click
                link.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    // Close other open dropdowns
                    document.querySelectorAll('.dropdown.open').forEach(openDropdown => {
                        if (openDropdown !== dropdown) {
                            openDropdown.classList.remove('open');
                        }
                    });
                    
                    dropdown.classList.toggle('open');
                });
                
                // Remove hover events for mobile
                dropdown.removeEventListener('mouseenter', showDropdown);
                dropdown.removeEventListener('mouseleave', hideDropdown);
            } else {
                // Desktop: Show/hide on hover
                dropdown.addEventListener('mouseenter', showDropdown);
                dropdown.addEventListener('mouseleave', hideDropdown);
                
                // Remove click events for desktop
                link.removeEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                });
            }
        });
    }
    
    function showDropdown() {
        // Close other dropdowns when opening a new one
        document.querySelectorAll('.dropdown.open').forEach(openDropdown => {
            if (openDropdown !== this) {
                openDropdown.classList.remove('open');
            }
        });
        this.classList.add('open');
    }
    
    function hideDropdown() {
        this.classList.remove('open');
    }
    
    // Initialize dropdowns
    handleDropdownInteraction();
    
    // 4. Header scroll effect
    let lastScroll = 0;
    let ticking = false;
    
    function updateHeaderOnScroll() {
        const currentScroll = window.pageYOffset;
        
        // Add/remove scrolled class for styling
        if (currentScroll > 10) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        // Show/hide header on scroll
        if (currentScroll > lastScroll && currentScroll > 100) {
            // Scrolling down
            header.classList.add('scroll-down');
            header.classList.remove('scroll-up');
        } else if (currentScroll < lastScroll) {
            // Scrolling up
            header.classList.remove('scroll-down');
            header.classList.add('scroll-up');
        }
        
        lastScroll = currentScroll;
        ticking = false;
    }
    
    window.addEventListener('scroll', function() {
        if (!ticking) {
            window.requestAnimationFrame(updateHeaderOnScroll);
            ticking = true;
        }
    });
    
    // 5. Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#' || href === '') return;
            
            const targetElement = document.querySelector(href);
            if (targetElement) {
                e.preventDefault();
                
                const headerHeight = header.offsetHeight;
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
                
                // Update active link
                updateActiveLink();
                
                // Close mobile menu if open
                if (mainNav.classList.contains('active')) {
                    closeMobileMenu();
                }
                
                // Close dropdowns
                document.querySelectorAll('.dropdown.open').forEach(dropdown => {
                    dropdown.classList.remove('open');
                });
            }
        });
    });
    
    // Update active link on scroll
    function updateActiveLink() {
        const scrollPosition = window.scrollY + 100;
        
        document.querySelectorAll('section[id]').forEach(section => {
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
    
    // 6. Handle window resize
    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            // Update dropdown behavior based on viewport
            handleDropdownInteraction();
            
            // Close mobile menu when resizing to desktop
            if (window.innerWidth >= 1024) {
                closeMobileMenu();
            }
        }, 250);
    });
    
    // Initial setup
    function init() {
        // Set initial scroll state
        updateHeaderOnScroll();
        
        // Set initial active link
        updateActiveLink();
        
        // Add loaded class to body when scripts are ready
        document.body.classList.add('header-loaded');
    }
    
    init();
});
