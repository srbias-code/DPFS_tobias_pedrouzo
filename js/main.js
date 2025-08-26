/**
 * Aurora E-commerce - Main JavaScript
 * Contiene la funcionalidad principal del sitio web
 */

document.addEventListener('DOMContentLoaded', function() {
    // Variables globales
    const body = document.body;
    const mobileMenu = document.querySelector('.mobile-menu');
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const closeMenuBtn = document.querySelector('.close-menu');
    const mobileOverlay = document.createElement('div');
    mobileOverlay.className = 'mobile-overlay';
    document.body.appendChild(mobileOverlay);

    // Inicializar el menú móvil
    function initMobileMenu() {
        // Toggle del menú móvil
        if (mobileMenuToggle) {
            mobileMenuToggle.addEventListener('click', function(e) {
                e.stopPropagation();
                toggleMobileMenu();
            });
        }

        // Cerrar menú al hacer clic en el botón de cerrar
        if (closeMenuBtn) {
            closeMenuBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                closeMobileMenu();
            });
        }

        // Cerrar menú al hacer clic en el overlay
        mobileOverlay.addEventListener('click', closeMobileMenu);

        // Manejar clics en los enlaces del menú móvil
        const mobileNavLinks = document.querySelectorAll('.mobile-nav > li > a');
        mobileNavLinks.forEach(link => {
            // No cerrar si es un dropdown toggle
            if (!link.parentElement.classList.contains('mobile-dropdown')) {
                link.addEventListener('click', function() {
                    // Cerrar el menú después de un pequeño retraso para permitir la navegación
                    setTimeout(closeMobileMenu, 100);
                });
            }
        });

        // Manejar dropdowns en móvil
        const dropdownToggles = document.querySelectorAll('.mobile-dropdown .dropdown-toggle');
        dropdownToggles.forEach(toggle => {
            toggle.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const parent = this.parentElement;
                const isActive = parent.classList.contains('active');
                
                // Cerrar otros dropdowns abiertos
                document.querySelectorAll('.mobile-dropdown').forEach(dropdown => {
                    if (dropdown !== parent) {
                        dropdown.classList.remove('active');
                    }
                });
                
                // Alternar el dropdown actual
                if (isActive) {
                    parent.classList.remove('active');
                } else {
                    parent.classList.add('active');
                }
            });
        });
    }

    // Alternar menú móvil
    function toggleMobileMenu() {
        if (mobileMenu.classList.contains('active')) {
            closeMobileMenu();
        } else {
            openMobileMenu();
        }
    }

    // Abrir menú móvil
    function openMobileMenu() {
        mobileMenu.classList.add('active');
        mobileOverlay.classList.add('active');
        body.classList.add('menu-open');
        
        // Deshabilitar scroll del body
        body.style.overflow = 'hidden';
        
        // Asegurarse de que el menú esté en la parte superior
        mobileMenu.scrollTop = 0;
    }

    // Cerrar menú móvil
    function closeMobileMenu() {
        mobileMenu.classList.remove('active');
        mobileOverlay.classList.remove('active');
        body.classList.remove('menu-open');
        
        // Restaurar scroll del body
        body.style.overflow = '';
        
        // Cerrar todos los dropdowns
        document.querySelectorAll('.mobile-dropdown').forEach(dropdown => {
            dropdown.classList.remove('active');
        });
    }

    // Inicializar funcionalidad de búsqueda
    function initSearch() {
        const searchBox = document.querySelector('.search-box');
        const searchInput = searchBox ? searchBox.querySelector('input') : null;
        const searchButton = searchBox ? searchBox.querySelector('button') : null;
        
        if (searchButton && searchInput) {
            searchButton.addEventListener('click', function(e) {
                e.preventDefault();
                performSearch(searchInput.value);
            });
            
            searchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    performSearch(this.value);
                }
            });
        }
        
        // Búsqueda móvil
        const mobileSearchForm = document.querySelector('.mobile-search');
        if (mobileSearchForm) {
            const mobileSearchInput = mobileSearchForm.querySelector('input');
            const mobileSearchButton = mobileSearchForm.querySelector('button');
            
            mobileSearchButton.addEventListener('click', function(e) {
                e.preventDefault();
                performSearch(mobileSearchInput.value);
            });
            
            mobileSearchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    performSearch(this.value);
                }
            });
        }
    }
    
    // Función para realizar búsqueda
    function performSearch(query) {
        if (query.trim() !== '') {
            // Aquí iría la lógica de búsqueda
            console.log('Buscando:', query);
            // Ejemplo: window.location.href = `/search?q=${encodeURIComponent(query)}`;
            
            // Mostrar mensaje temporal (puedes personalizar esto)
            const searchMessage = document.createElement('div');
            searchMessage.className = 'search-message';
            searchMessage.textContent = `Buscando: ${query}`;
            searchMessage.style.cssText = `
                position: fixed;
                bottom: 20px;
                left: 50%;
                transform: translateX(-50%);
                background: var(--primary-color);
                color: white;
                padding: 10px 20px;
                border-radius: 30px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 1000;
                animation: slideInUp 0.3s ease;
            `;
            
            document.body.appendChild(searchMessage);
            
            // Eliminar el mensaje después de 3 segundos
            setTimeout(() => {
                searchMessage.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => {
                    searchMessage.remove();
                }, 300);
            }, 3000);
        }
    }
    
    // Inicializar tooltips
    function initTooltips() {
        const tooltips = document.querySelectorAll('[title]');
        
        tooltips.forEach(tooltip => {
            const tooltipText = tooltip.getAttribute('title');
            
            // Crear elemento del tooltip
            const tooltipElement = document.createElement('span');
            tooltipElement.className = 'tooltip';
            tooltipElement.textContent = tooltipText;
            
            // Insertar después del elemento
            tooltip.parentNode.insertBefore(tooltipElement, tooltip.nextSibling);
            
            // Eliminar el atributo title para evitar el tooltip por defecto
            tooltip.removeAttribute('title');
            
            // Mostrar/ocultar tooltip
            tooltip.addEventListener('mouseenter', function() {
                const rect = this.getBoundingClientRect();
                tooltipElement.style.left = `${rect.left + (this.offsetWidth / 2) - (tooltipElement.offsetWidth / 2)}px`;
                tooltipElement.style.top = `${rect.top - tooltipElement.offsetHeight - 10}px`;
                tooltipElement.classList.add('active');
            });
            
            tooltip.addEventListener('mouseleave', function() {
                tooltipElement.classList.remove('active');
            });
        });
    }
    
    // Inicializar funcionalidades
    function init() {
        initMobileMenu();
        initSearch();
        initTooltips();
        
        // Agregar clase de carga al body
        body.classList.add('js-loaded');
        
        // Eliminar clase de carga después de que todo se haya cargado
        window.addEventListener('load', function() {
            setTimeout(() => {
                body.classList.add('page-loaded');
            }, 300);
        });
    }
    
    // Iniciar todo
    init();
});
