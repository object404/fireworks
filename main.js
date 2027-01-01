////////////////////////////////
// Fireworks                 //
// (c) 2027 Carlos Nazareno //
/////////////////////////////

///////////////////////
// GLOBAL VARIABLES //
/////////////////////
let screenWidth = window.innerWidth;
let screenHeight = window.innerHeight;
let aspectRatio = screenWidth / screenHeight;
let screenOrientation = screenWidth > screenHeight ? 'landscape' : 'portrait';
const targetFPS = 60;
let nextFrameTime = 0; // timestamp (ms) when the next frame is due

const sky = document.getElementById('fireworks-container');

let particlesParent = [];
let particlesParentIdCount = 0;
let particlesChildren = [];
const particlesMaxParent = 50;
let particlesParentCount = 0;
let particlesChildrenCount = 0;

const particleParentFiringAngleVariance = Math.PI * 0.09; // radians
const particleParentFiringSpeedStart = 8;
const particleParentFiringSpeedVariance = 2;
const particleParentLife = 1000; // milliseconds
const particleParentLifeVariance = 1250; // milliseconds
const particleChildLife = 500; // milliseconds
const particleChildLifeVariance = 500; // milliseconds
const particleChildFadeOutTime = 250; // milliseconds
const particleChildSpeedBase = 2;
const particleChildSpeedVariance = 4;

const particleChildCountBase = 50;
const particleChildCountVariance = 50;

const GRAVITY = 0.1;
const AIR_RESISTANCE = 0.95;
const PI2 = Math.PI * 2;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const UP = Math.PI * 1.5;

// RANDOM COLOR GENERATOR
function getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

class Particle {
    constructor(x, y, z, vx, vy, vz, roll, pitch, speed, color, size, life) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.vx = vx;
        this.vy = vy;
        this.vz = vz;
        this.roll = roll;
        this.pitch = pitch;
        this.speed = speed;
        this.color = color;
        this.size = size;
        this.life = life;
    }
}

class ParticlesParent extends Particle {
    sprite = null;

    constructor(x, y, z, vx, vy, vz, roll, pitch, speed, color, size, life) {
        super(x, y, z, vx, vy, vz, roll, pitch, speed, color, size, life);
        this.children = [];
    }
}

class ParticlesChildren extends Particle {
    constructor(x, y, z, vx, vy, vz, roll, pitch, speed, color, size, life) {
        super(x, y, z, vx, vy, vz, roll, pitch, speed, color, size, life);
        this.parent = null;
    }
}

//////////////////////////
// WINDOW RESIZE EVENT //
////////////////////////
function onWindowResize() {
    screenWidth = window.innerWidth;
    screenHeight = window.innerHeight;
    aspectRatio = screenWidth / screenHeight;
    screenOrientation = screenWidth > screenHeight ? 'landscape' : 'portrait';

    // Set particle parent size based on screen orientation
    if (screenOrientation === 'portrait') {
        particleParentSize = screenWidth * 0.015;
    }
    else {
        particleParentSize = screenHeight * 0.015;
    }
}

/////////////////////
// INITIALIZE APP //
///////////////////
function init() {
    window.addEventListener('resize', onWindowResize);
    document.getElementById('click-shield').addEventListener('pointerdown', onWindowClick);
    document.getElementById('click-shield').addEventListener('contextmenu', (event) => event.preventDefault()); // No long-press / right-click menu
    document.getElementById('click-shield').addEventListener('touchstart', (event) => event.preventDefault(), { passive: false }); // No long-press text selection / "Copy" menu (pointerdown still fires)
    onWindowResize();

    startApp();
}

//////////////////////
// SPAWN PARTICLES //
////////////////////
function spawnParticleParent(i) {
    particlesParent[i] = new ParticlesParent(screenWidth * 0.15 + Math.random() * screenWidth * 0.7, screenHeight, 0, 0, 0, 0, UP + particleParentFiringAngleVariance - 2 * Math.random() * particleParentFiringAngleVariance, 0, particleParentFiringSpeedStart + Math.random() * particleParentFiringSpeedVariance, getRandomColor(), particleParentSize, particleParentLife + Math.random() * particleParentLifeVariance);
    particlesParent[i].sprite = document.createElement('div');
    particlesParent[i].sprite.className = 'particles-parent';

    particlesParent[i].vx = Math.cos(particlesParent[i].roll) * particlesParent[i].speed;
    particlesParent[i].vy = Math.sin(particlesParent[i].roll) * particlesParent[i].speed;
    particlesParent[i].vz = 0;

    particlesParent[i].sprite.style.left = particlesParent[i].x + 'px';
    particlesParent[i].sprite.style.top = particlesParent[i].y + 'px';
    particlesParent[i].sprite.style.width = particlesParent[i].size + 'px';
    particlesParent[i].sprite.style.height = particlesParent[i].size + 'px';
    particlesParent[i].sprite.style.backgroundColor = particlesParent[i].color;
    sky.appendChild(particlesParent[i].sprite);

    particlesParentIdCount++;
    particlesParentCount++;
}

function spawnParticleChildren(parent) {
    let child = new ParticlesChildren(parent.x, parent.y, parent.z, 0, 0, 0, Math.random() * PI2, 0, particleChildSpeedBase + Math.random() * particleChildSpeedVariance, parent.color, parent.size / 2, particleChildLife + Math.random() * particleChildLifeVariance);
    child.vx = Math.cos(child.roll) * child.speed;
    child.vy = Math.sin(child.roll) * child.speed;
    child.vz = 0;

    child.sprite = document.createElement('div');
    child.sprite.className = 'particles-child';
    child.sprite.style.left = child.x + 'px';
    child.sprite.style.top = child.y + 'px';
    child.sprite.style.width = child.size + 'px';
    child.sprite.style.height = child.size + 'px';
    child.sprite.style.backgroundColor = child.color;
    sky.appendChild(child.sprite);

    particlesChildren.push(child);
    particlesChildrenCount++;
}

///////////////////////////////
// WINDOW CLICK / TAP EVENT //
/////////////////////////////
function onWindowClick(event) {
    if (event.button !== 0) return; // Ignore right/middle mouse buttons (touch is always 0)

    // Spawn a new parent particle at the click/tap position
    if (particlesParentCount < particlesMaxParent) {
        let clickX = event.clientX;
        let clickY = event.clientY;
        let newParent = new ParticlesParent(clickX, clickY, 0, 0, 0, 0, UP + particleParentFiringAngleVariance - 2 * Math.random() * particleParentFiringAngleVariance, 0, particleParentFiringSpeedStart + Math.random() * particleParentFiringSpeedVariance, getRandomColor(), particleParentSize, particleParentLife + Math.random() * particleParentLifeVariance);
        newParent.sprite = document.createElement('div');
        newParent.sprite.className = 'particles-parent';

        newParent.vx = Math.cos(newParent.roll) * newParent.speed;
        newParent.vy = Math.sin(newParent.roll) * newParent.speed;
        newParent.vz = 0;

        newParent.sprite.style.left = newParent.x + 'px';
        newParent.sprite.style.top = newParent.y + 'px';
        newParent.sprite.style.width = newParent.size + 'px';
        newParent.sprite.style.height = newParent.size + 'px';
        newParent.sprite.style.backgroundColor = newParent.color;
        sky.appendChild(newParent.sprite);

        particlesParent.push(newParent);
        particlesParentCount++;
    }
}

////////////////
// START APP //
//////////////
function startApp() {
    // Reset variables
    particlesParent = [];
    particlesChildren = [];
    particlesParentCount = 0;
    particlesChildrenCount = 0;
    document.getElementById('fireworks-container').innerHTML = ''; // Erase all existing particles from the DOM

    nextFrameTime = performance.now();
    requestAnimationFrame(mainLoop);
}

////////////////
// MAIN LOOP //
//////////////
function mainLoop(now) {
    requestAnimationFrame(mainLoop);

    // Skip this refresh if the next frame isn't due yet (e.g. on 120/144Hz screens).
    // The 1ms tolerance stops timer jitter from dropping frames on 60Hz screens.
    if (now < nextFrameTime - 1) return;

    // Schedule from the previous due time, not from now, so the rate doesn't drift.
    // If we're over a frame behind (e.g. the tab was hidden), resync instead of catching up.
    const frameDuration = 1000 / targetFPS;
    nextFrameTime += frameDuration;
    if (nextFrameTime < now) nextFrameTime = now + frameDuration;

    // Update and draw here (runs targetFPS times per second)

    // Update parent particles
    for (let i = 0; i < particlesParent.length; i++) {
        let p = particlesParent[i];
        p.life -= frameDuration;
        if (p.life <= 0) { // Parent particle explodes at the end of its life
            // Spawn children particles
            const numChildren = particleChildCountBase + Math.floor(Math.random() * particleChildCountVariance);
            for (let i = 0; i < numChildren; i++) {
                spawnParticleChildren(p);
            }

            // Remove particle from DOM and array
            sky.removeChild(p.sprite);
            particlesParent.splice(i, 1);
            particlesParentCount--;

            i--;
            continue;
        }

        // Update position based on velocity
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // Apply gravity
        p.vy += GRAVITY;

        // Update sprite position
        p.sprite.style.left = p.x + 'px';
        p.sprite.style.top = p.y + 'px';
    }

    // Update children particles
    for (let i = 0; i < particlesChildren.length; i++) {
        let c = particlesChildren[i];
        c.life -= frameDuration;
        if (c.life <= 0) {
            // Remove particle from DOM and array
            sky.removeChild(c.sprite);
            particlesChildren.splice(i, 1);
            particlesChildrenCount--;

            i--;
            continue;
        }

        // Update position based on velocity
        c.x += c.vx;
        c.y += c.vy;
        c.z += c.vz;

        // Apply gravity
        c.vy += GRAVITY;

        // Apply air resistance
        c.vx *= AIR_RESISTANCE;
        c.vy *= AIR_RESISTANCE;
        c.vz *= AIR_RESISTANCE;

        // Update sprite position
        c.sprite.style.left = c.x + 'px';
        c.sprite.style.top = c.y + 'px';

        // Update opacity based on remaining life
        if (c.life < particleChildFadeOutTime) {
            let fadeOutProgress = 1 - (c.life / particleChildFadeOutTime);
            c.sprite.style.opacity = 1 - fadeOutProgress;
        } else {
            c.sprite.style.opacity = 1;
        }
    }

    // Randomly spawn new parent particles
    if (particlesParentCount < particlesMaxParent && Math.random() < 0.02) {
        spawnParticleParent(particlesParentCount);
    }
}

init();