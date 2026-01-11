const claude = document.getElementById('claude');
const danceBtn = document.getElementById('danceBtn');
const stopBtn = document.getElementById('stopBtn');
const changeStyleBtn = document.getElementById('changeStyleBtn');
const danceStyleText = document.getElementById('danceStyle');

let currentDanceStyle = 0;
const danceStyles = [
    { name: 'Classic Groove', class: 'dancing' },
    { name: 'Disco Fever', class: 'dancing disco' },
    { name: 'Spin Master', class: 'spinning' },
    { name: 'Wild Mix', class: 'dancing disco spinning' }
];

let isDancing = false;

// Start dancing
danceBtn.addEventListener('click', () => {
    if (!isDancing) {
        claude.className = 'claude ' + danceStyles[currentDanceStyle].class;
        isDancing = true;
        danceBtn.style.display = 'none';
        stopBtn.style.display = 'inline-block';

        // Add party effect to background
        document.body.style.animation = 'backgroundPulse 1s ease-in-out infinite';
    }
});

// Stop dancing
stopBtn.addEventListener('click', () => {
    if (isDancing) {
        claude.className = 'claude';
        isDancing = false;
        stopBtn.style.display = 'none';
        danceBtn.style.display = 'inline-block';

        // Remove party effect
        document.body.style.animation = 'none';
    }
});

// Change dance style
changeStyleBtn.addEventListener('click', () => {
    currentDanceStyle = (currentDanceStyle + 1) % danceStyles.length;
    danceStyleText.textContent = danceStyles[currentDanceStyle].name;

    // If already dancing, update the style immediately
    if (isDancing) {
        claude.className = 'claude ' + danceStyles[currentDanceStyle].class;
    }

    // Add a little bounce effect to the button
    changeStyleBtn.style.transform = 'scale(1.1)';
    setTimeout(() => {
        changeStyleBtn.style.transform = 'scale(1)';
    }, 200);
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        if (isDancing) {
            stopBtn.click();
        } else {
            danceBtn.click();
        }
    } else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        e.preventDefault();
        changeStyleBtn.click();
    }
});

// Add background pulse animation dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes backgroundPulse {
        0%, 100% {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        25% {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        }
        50% {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
        }
        75% {
            background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
        }
    }
`;
document.head.appendChild(style);

// Easter egg: Make Claude wave on hover when not dancing
claude.addEventListener('mouseenter', () => {
    if (!isDancing) {
        claude.style.transform = 'scale(1.1) rotate(5deg)';
    }
});

claude.addEventListener('mouseleave', () => {
    if (!isDancing) {
        claude.style.transform = 'scale(1) rotate(0deg)';
    }
});

// Welcome message
console.log('🎉 Welcome to Claude Dance Party! 🎉');
console.log('💡 Pro tip: Use SPACEBAR to start/stop dancing');
console.log('💡 Use ARROW keys to change dance styles');
console.log('🕺 Let\'s get this party started!');
