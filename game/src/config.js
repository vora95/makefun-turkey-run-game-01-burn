// TURKEY DASH — shared constants: view, physics, stages, scoring, obstacles.
export const VIEW = { w: 1280, h: 800 };
export const GROUND_Y = 648;
export const TURKEY_X = 300;
export const PX_PER_M = 20;
export const STEP = 1 / 60;
export const GOAL_M = 1500;

export const STAGES = [
  {
    name: 'FARMYARD', from: 0, to: 500,
    skyTop: '#ffe3a1', skyBot: '#f2a54e',
    hill: '#8fae5d', hill2: '#7a9e4f',
    ground: '#b98a4e', groundDark: '#8a5f30', grass: '#7fae56', accent: '#e8912d',
  },
  {
    name: 'FARMHOUSE', from: 500, to: 1000,
    skyTop: '#ffd2a0', skyBot: '#ef8f4a',
    hill: '#a8a05e', hill2: '#8a8446',
    ground: '#a87b45', groundDark: '#7d5a2e', grass: '#c2a44e', accent: '#c94f3d',
  },
  {
    name: 'KITCHEN', from: 1000, to: 1500,
    skyTop: '#f6d9a0', skyBot: '#e8b06a',
    hill: '#d9b078', hill2: '#c99a5e',
    ground: '#c98f4e', groundDark: '#a06a34', grass: '#e8c85a', accent: '#b85c1e',
  },
];

// Turkey physics. Jump apex ~173 px clears the oven (122 px) with room to spare.
export const PHYS = {
  jumpV: 980, gravity: 2700,
  baseSpeed: 280, sprintSpeed: 390, slowSpeed: 195,
  accel: 900, stageBoost: 25, crawlSpeed: 90,
};

export const FARMER = {
  startGap: 25, baseSpeed: 11.5, stageBoost: 0.4, surge: 4, maxGap: 40,
};

export const SCORE = { perMeter: 10, corn: 50, pie: 150, stage: 500, escape: 2000 };

export const OBSTACLE = {
  fence: { w: 46, h: 80 },
  hay: { w: 112, h: 86 },
  oven: { w: 98, h: 122 },
  knife: { w: 60, h: 0, pivotH: 215, len: 150, amp: 0.85 },
  gravy: { w: 150, h: 14 },
};
