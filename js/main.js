
/* =========================================
   Prizm — MAIN JAVASCRIPT
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* =====================================
       ELEMENT REFERENCES
       ===================================== */

    const sidebar = document.getElementById("sidebar");
    const mainContent = document.getElementById("mainContent");
    const menuToggle = document.getElementById("menuToggle");

    if (!sidebar || !mainContent || !menuToggle) {
        console.error("Prizm navigation elements could not be found.");
        return;
    }

    /* =====================================
       MOBILE OVERLAY
       ===================================== */

    const overlay = document.createElement("div");
    overlay.classList.add("sidebar-overlay");
    document.body.appendChild(overlay);

    /* =====================================
       SCREEN SIZE CHECK
       ===================================== */

    const isMobile = () => window.innerWidth <= 768;

    /* =====================================
       ACCESSIBILITY
       ===================================== */

    function updateMenuState(isOpen) {
        menuToggle.setAttribute("aria-expanded", String(isOpen));
    }

    /* =====================================
       DESKTOP SIDEBAR
       ===================================== */

    function toggleDesktopSidebar() {
        const isCollapsed = sidebar.classList.toggle("collapsed");

        mainContent.classList.toggle("expanded", isCollapsed);

        updateMenuState(!isCollapsed);
    }

    /* =====================================
       MOBILE SIDEBAR
       ===================================== */

    function openMobileSidebar() {
        sidebar.classList.add("mobile-open");
        overlay.classList.add("active");

        updateMenuState(true);
    }

    function closeMobileSidebar() {
        sidebar.classList.remove("mobile-open");
        overlay.classList.remove("active");

        updateMenuState(false);
    }

    function toggleMobileSidebar() {
        const isOpen = sidebar.classList.contains("mobile-open");

        if (isOpen) {
            closeMobileSidebar();
        } else {
            openMobileSidebar();
        }
    }

    /* =====================================
       HAMBURGER BUTTON
       ===================================== */

    menuToggle.addEventListener("click", () => {

        if (isMobile()) {
            toggleMobileSidebar();
        } else {
            toggleDesktopSidebar();
        }

    });

    /* =====================================
       OVERLAY CLICK
       ===================================== */

    overlay.addEventListener("click", () => {
        closeMobileSidebar();
    });

    /* =====================================
       ESCAPE KEY
       ===================================== */

    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape" && isMobile()) {
            closeMobileSidebar();
        }

    });

    /* =====================================
       CLOSE AFTER NAVIGATION
       ===================================== */

    const navigationLinks = sidebar.querySelectorAll(".nav-link");

    navigationLinks.forEach((link) => {

        link.addEventListener("click", () => {

            if (isMobile()) {
                closeMobileSidebar();
            }

        });

    });

    /* =====================================
       WINDOW RESIZE
       ===================================== */

    window.addEventListener("resize", () => {

        if (!isMobile()) {
            closeMobileSidebar();
            overlay.classList.remove("active");
        } else {
            sidebar.classList.remove("collapsed");
            mainContent.classList.remove("expanded");
            updateMenuState(sidebar.classList.contains("mobile-open"));
        }

    });

});
