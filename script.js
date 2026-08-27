// Project Data
const projectData = {
    medical: {
        title: 'Medical Management System',
        description: 'A comprehensive healthcare platform designed to manage patient records, medical histories, appointments, and prescriptions with secure data handling and HIPAA compliance.',
        fullDescription: 'This system provides healthcare professionals with tools to efficiently manage patient information, schedule appointments, track medical history, and manage prescriptions. Features include patient registration, appointment scheduling, medical record storage, and reporting.',
        status: 'Completed',
        year: '2025',
        team: '1 Person',
        category: 'Healthcare',
        technologies: ['Java', 'Database', 'Healthcare IT'],
        features: ['Patient Management', 'Appointment Scheduling', 'Medical Records', 'Prescription Management']
    },
    profile: {
        title: 'Profile Management System',
        description: 'User profile management system with secure authentication, profile customization, account settings, and role-based access control for seamless user experience.',
        fullDescription: 'A robust user management system that handles authentication, profile creation and editing, account settings, and permission management. Users can customize their profiles, manage security settings, and control privacy preferences.',
        status: 'Completed',
        year: '2025',
        team: '1 Person',
        category: 'User Management',
        technologies: ['Java', 'Authentication', 'Database'],
        features: ['User Authentication', 'Profile Management', 'Account Settings', 'Role-Based Access']
    },
    weather: {
        title: 'Weather Application',
        description: 'Real-time weather tracking application with location-based forecasts, interactive maps, detailed weather analytics, and multi-day forecasting capabilities.',
        fullDescription: 'A feature-rich weather application that provides real-time weather data, forecasts, and analytics. Users can search for locations, view detailed weather information, access historical data, and receive weather alerts.',
        status: 'Completed',
        year: '2025',
        team: '1 Person',
        category: 'Weather Tracking',
        technologies: ['Python', 'Weather API', 'Data Analysis'],
        features: ['Real-time Data', 'Location Search', 'Multi-day Forecast', 'Weather Analytics']
    },
    minesweeper: {
        title: 'Minesweeper Game',
        description: 'Classic minesweeper game with modern UI, multiple difficulty levels, engaging gameplay mechanics, and comprehensive scoring system.',
        fullDescription: 'A modernized version of the classic Minesweeper game with multiple difficulty levels (Easy, Medium, Hard), leaderboards, achievements, and smooth animations. Perfect for casual gaming and brain training.',
        status: 'Completed',
        year: '2025',
        team: '1 Person',
        category: 'Game',
        technologies: ['Python', 'Game Development', 'UI/UX'],
        features: ['Multiple Difficulty Levels', 'Score Tracking', 'Timer', 'Statistics', 'Analysis']
    },
    vchess: {
        title: 'Chess Game',
        description: 'An interactive tool for visualizing chess moves and strategies with live performance metrics.',
        fullDescription: 'An interactive chess application that allows users to visualize different chess strategies, analyze game scenarios, and track performance metrics.',
        status: 'Completed',
        year: '2025',
        team: '1 Person',
        category: 'Visualization',
        technologies: ['Node.js', 'JavaScript', 'C++'],
        features: ['Algorithm Visualization', 'Performance Metrics', 'Interactive Controls', 'Algorithm Analysis', 'Chess Engine Integration']
    },
    smartcity: {
        title: 'Smart City',
        description: 'A comprehensive dashboard for monitoring and managing smart city initiatives, featuring real-time data visualization, analytics, and reporting capabilities.',
        fullDescription: 'A feature-rich dashboard designed for smart city management, providing real-time insights into various urban systems, including traffic, energy, and public services.',
        status: 'Completed',
        year: '2026',
        team: '1 Person',
        category: 'Visualization',
        technologies: ['HTML/CSS', 'JavaScript', 'Node.js'],
        features: ['Algorithm Visualization', 'Performance Metrics', 'Interactive Controls', 'Algorithm Analysis']
    }
};

let currentProject = null;

// Theme Toggle
function initTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const root = document.documentElement;
    const stored = localStorage.getItem('theme');
    const currentTheme = stored || 'dark';

    root.setAttribute('data-theme', currentTheme);
    themeToggle.textContent = currentTheme === 'light' ? '🌞' : '🌙';

    themeToggle.addEventListener('click', () => {
        const isLight = root.getAttribute('data-theme') === 'light';
        const next = isLight ? 'dark' : 'light';
        root.setAttribute('data-theme', next);
        themeToggle.textContent = next === 'light' ? '🌞' : '🌙';
        localStorage.setItem('theme', next);
    });
}

// Scroll Reveal Animation
function initScrollAnimation() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('show');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.reveal').forEach(element => {
        observer.observe(element);
    });
}

// Smooth Scroll for Navigation Links
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId.length <= 1) return;
            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Contact Form Handling
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const subject = document.getElementById('subject').value;
        const message = document.getElementById('message').value;

        
        const gmailUrl = 'https://mail.google.com/mail/u/0/?view=cm&fs=1&to=zyrustugaymontalla12@gmail.com&su=' +
            encodeURIComponent(subject) + '&body=' +
            encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
        contactForm.reset();
        window.location.href = gmailUrl;
    });
}

// Add scroll effect to navbar
function initNavbarScroll() {
    const nav = document.querySelector('nav');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            nav.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.08)';
        } else {
            nav.style.boxShadow = 'none';
        }
    });
}

// Animate progress bars when the skills panel enters view
function initSkillAnimation() {
    const panel = document.querySelector('.skills-panel');
    if (!panel) return;

    const skillObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                skillObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.4 });

    skillObserver.observe(panel);
}

// Counter Animation for numbers
function animateCounter(element, target, duration = 1400) {
    let current = 0;
    const increment = target / (duration / 16);

    const counter = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target + '+';
            clearInterval(counter);
        } else {
            element.textContent = Math.floor(current) + '+';
        }
    }, 16);
}

// Trigger counter animation when stats come into view
function initCounterAnimation() {
    const statNums = document.querySelectorAll('.stat-num');
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !entry.target.dataset.animated) {
                const target = parseInt(entry.target.dataset.count, 10);
                animateCounter(entry.target, target);
                entry.target.dataset.animated = 'true';
            }
        });
    }, { threshold: 0.5 });

    statNums.forEach(el => counterObserver.observe(el));
}

// Project Demo URLs - Update with your actual URLs
function openProjectDemo(projectKey) {
    const projectUrls = {
        // Add real project URLs here as they go live
        medical: 'med/index.html',
        profile: 'profile/profile.html',
        weather: 'weather/index.html',
        minesweeper: 'mine/index.html',
        vchess: 'vchess/chess.html',
        smartcity: 'smart/smart.html'
    };

    if (projectUrls[projectKey]) {
        window.open(projectUrls[projectKey], '_blank', 'width=1000,height=600');
    } else {
        alert('Demo link not configured yet. Please contact the developer.');
    }
}

// Project Modal Functions
function openProjectModal(projectKey) {
    currentProject = projectKey;
    const project = projectData[projectKey];

    if (!project) return;

    // Update modal content
    document.getElementById('modalTitle').textContent = project.title;
    document.getElementById('modalDescription').textContent = project.fullDescription;
    document.getElementById('modalStatus').textContent = project.status;
    document.getElementById('modalYear').textContent = project.year;
    document.getElementById('modalTeam').textContent = project.team;
    document.getElementById('modalCategory').textContent = project.category;

    // Update tags
    const tagsContainer = document.getElementById('modalTags');
    tagsContainer.innerHTML = '';
    project.technologies.forEach(tech => {
        const tag = document.createElement('span');
        tag.className = 'modal-tag';
        tag.textContent = tech;
        tagsContainer.appendChild(tag);
    });

    // Show modal
    const modal = document.getElementById('projectModal');
    modal.classList.add('show');

    // Update demo button text based on project type
    const demoBtn = document.getElementById('modalDemoBtn');
    demoBtn.textContent = projectKey === 'minesweeper' ? 'Play Game' : 'View Demo';
}

function closeProjectModal() {
    const modal = document.getElementById('projectModal');
    modal.classList.remove('show');
    currentProject = null;
}

// Initialize Modal Event Listeners
function initModalEvents() {
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('projectModal');
        if (e.target === modal) {
            closeProjectModal();
        }
    });

    // Close modal with Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeProjectModal();
        }
    });
}

// Initialize all functions when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initScrollAnimation();
    initSmoothScroll();
    initContactForm();
    initNavbarScroll();
    initSkillAnimation();
    initCounterAnimation();
    initModalEvents();
});
