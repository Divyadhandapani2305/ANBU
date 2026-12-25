"use strict";

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 540;
const DEFAULT_WIND_PROFILE = {
  calmDuration: 8,
  warningDuration: 2,
  gustDuration: 2,
  gustStrengths: [34],
  maxShift: 36,
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const gameShell = document.querySelector(".game-shell");
const levelHud = document.getElementById("levelHud");
const levelHudTitle = document.getElementById("levelHudTitle");
const levelHudHeatText = document.getElementById("levelHudHeatText");
const levelHudHeatProgress = document.getElementById("levelHudHeatProgress");
const levelHudTokens = document.getElementById("levelHudTokens");
const levelHudTimer = document.getElementById("levelHudTimer");
const levelHudWind = document.getElementById("levelHudWind");
const levelHudDetails = document.getElementById("levelHudDetails");
const objectiveList = document.getElementById("objectiveList");
const objectiveStage = document.getElementById("objectiveStage");
const auxiliaryDoorsPanel = document.getElementById("auxiliaryDoorsPanel");
const auxiliaryDoorsList = document.getElementById("auxiliaryDoorsList");
let audioContext = null;

const LEVELS = [
  {
    id: 1,
    name: "Quarry Rim",
    objective: "Harvest 150 heat to power the Exit Door",
    requiredEnergy: 150,
    chargeMultiplier: 1.0,
    spawn: { x: 120, y: 420 },
    door: { x: 812, y: 414, w: 44, h: 72 },
    platforms: [
      { x: 0, y: 486, w: 320, h: 54, type: "ground" },
      { x: 560, y: 486, w: 340, h: 54, type: "ground" },
      { x: 110, y: 392, w: 170, h: 24, type: "ledge" },
      { x: 350, y: 332, w: 200, h: 26, type: "ledge" },
      { x: 615, y: 382, w: 185, h: 24, type: "ledge" },
      { x: 200, y: 235, w: 150, h: 22, type: "ledge" },
      { x: 520, y: 220, w: 165, h: 22, type: "ledge" },
    ],
    emberZones: [
      { x: 320, y: 500, w: 240, h: 40, intensity: 1.0 },
      { x: 65, y: 482, w: 72, h: 12, intensity: 0.65 },
      { x: 740, y: 482, w: 88, h: 12, intensity: 0.7 },
    ],
    coolingEmbers: [
      { x: 145, y: 386, radius: 10, phase: 0.2 },
      { x: 405, y: 326, radius: 12, phase: 1.4 },
      { x: 655, y: 376, radius: 10, phase: 2.6 },
      { x: 555, y: 214, radius: 11, phase: 3.8 },
    ],
    energyTokens: [
      { x: 140, y: 355, r: 9, phase: 0.0 },
      { x: 265, y: 198, r: 9, phase: 1.1 },
      { x: 485, y: 295, r: 9, phase: 2.2 },
      { x: 645, y: 184, r: 9, phase: 3.3 },
      { x: 745, y: 345, r: 9, phase: 4.4 },
    ],
    thermopiles: [
      { x: 175, y: 344, w: 32, h: 48, heat: 65, maxHeat: 100, chargeRate: 18 },
      { x: 434, y: 284, w: 32, h: 48, heat: 85, maxHeat: 100, chargeRate: 24 },
      { x: 690, y: 334, w: 32, h: 48, heat: 50, maxHeat: 100, chargeRate: 20 },
      { x: 585, y: 172, w: 32, h: 48, heat: 40, maxHeat: 100, chargeRate: 16 },
    ],
  },
  {
    id: 2,
    name: "Twin Quarry Lanes",
    objective: "West, then East; harvest 220 heat",
    requiredEnergy: 220,
    chargeMultiplier: 0.9,
    hasWind: true,
    objectiveOrder: ["west", "east"],
    targets: [
      {
        id: "west",
        name: "West Conduit",
        required: 100,
        windowCycle: 24,
        windowDuration: 10,
        windowOffset: 0,
      },
      {
        id: "east",
        name: "East Conduit",
        required: 100,
        windowCycle: 24,
        windowDuration: 10,
        windowOffset: 12,
      },
    ],
    spawn: { x: 60, y: 420 },
    door: { x: 820, y: 258, w: 44, h: 72, auxiliary: true },
    platforms: [
      // Left Quarry Lane
      { x: 0, y: 486, w: 380, h: 54, type: "ground" },
      { x: 40, y: 410, w: 150, h: 22, type: "ledge" },
      { x: 220, y: 330, w: 150, h: 22, type: "ledge" },
      // Central Crossing Bridge between lanes
      { x: 385, y: 270, w: 140, h: 22, type: "ledge" },
      // Right Quarry Lane
      { x: 520, y: 486, w: 380, h: 54, type: "ground" },
      { x: 535, y: 410, w: 150, h: 22, type: "ledge" },
      { x: 620, y: 330, w: 280, h: 24, type: "ledge" },
      { x: 560, y: 250, w: 130, h: 22, type: "ledge" },
    ],
    emberZones: [
      { x: 380, y: 500, w: 140, h: 40, intensity: 1.0 },
      { x: 140, y: 482, w: 90, h: 12, intensity: 0.7 },
      { x: 640, y: 482, w: 100, h: 12, intensity: 0.75 },
    ],
    coolingEmbers: [
      { x: 95, y: 404, radius: 10, phase: 0.4 },
      { x: 280, y: 324, radius: 11, phase: 1.5 },
      { x: 600, y: 404, radius: 11, phase: 2.6 },
      { x: 615, y: 244, radius: 10, phase: 3.7 },
    ],
    energyTokens: [
      { x: 115, y: 370, r: 9, phase: 0.2, motion: { amplitude: 22, speed: 0.9 } },
      { x: 450, y: 228, r: 9, phase: 1.4, motion: { amplitude: 28, speed: 0.75 } },
      { x: 610, y: 371, r: 9, phase: 2.6, motion: { amplitude: 22, speed: 0.85 } },
      { x: 765, y: 446, r: 9, phase: 3.8, motion: { amplitude: 30, speed: 0.7 } },
    ],
    thermopiles: [
      { x: 130, y: 362, w: 32, h: 48, heat: 55, maxHeat: 100, chargeRate: 18, targetId: "west" },
      { x: 275, y: 282, w: 32, h: 48, heat: 55, maxHeat: 100, chargeRate: 18, targetId: "west" },
      { x: 590, y: 362, w: 32, h: 48, heat: 55, maxHeat: 100, chargeRate: 20, targetId: "east" },
      { x: 610, y: 202, w: 32, h: 48, heat: 50, maxHeat: 100, chargeRate: 17, targetId: "east" },
    ],
  },
  {
    id: 3,
    name: "Riven Caldera",
    objective: "Power both relays; harvest 300 heat",
    requiredEnergy: 300,
    tokenStock: 6,
    chargeMultiplier: 0.85,
    hasWind: true,
    visualTheme: "caldera",
    spawn: { x: 436, y: 350 },
    door: { x: 820, y: 36, w: 44, h: 72, auxiliary: true },
    targets: [
      { id: "west", name: "West Relay", required: 100 },
      { id: "east", name: "East Relay", required: 100 },
    ],
    platforms: [
      { x: 360, y: 390, w: 180, h: 20, type: "ledge" },
      {
        x: 240,
        y: 310,
        w: 110,
        h: 20,
        type: "ledge",
        fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 0.75 },
      },
      { x: 100, y: 230, w: 100, h: 20, type: "ledge" },
      { x: 220, y: 150, w: 110, h: 20, type: "ledge" },
      {
        x: 550,
        y: 310,
        w: 110,
        h: 20,
        type: "ledge",
        fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 0.75 },
      },
      { x: 700, y: 230, w: 100, h: 20, type: "ledge" },
      { x: 570, y: 150, w: 110, h: 20, type: "ledge" },
      { x: 375, y: 150, w: 150, h: 24, type: "ledge" },
      {
        x: 790,
        y: 112,
        w: 90,
        h: 18,
        type: "ledge",
        fragile: { warningDuration: 2, collapseDuration: 2, recoveryDuration: 0.75 },
      },
    ],
    emberZones: [
      { x: 0, y: 504, w: 180, h: 36, intensity: 0.75 },
      { x: 360, y: 504, w: 180, h: 36, intensity: 1.0 },
      { x: 720, y: 504, w: 180, h: 36, intensity: 0.75 },
      { x: 300, y: 424, w: 80, h: 16, intensity: 0.5 },
      { x: 520, y: 424, w: 80, h: 16, intensity: 0.5 },
    ],
    coolingEmbers: [
      { x: 500, y: 384, radius: 11, phase: 0.3 },
      { x: 330, y: 304, radius: 10, phase: 0.9 },
      { x: 115, y: 224, radius: 10, phase: 1.5 },
      { x: 320, y: 144, radius: 10, phase: 2.1 },
      { x: 650, y: 304, radius: 10, phase: 2.7 },
      { x: 785, y: 224, radius: 10, phase: 3.3 },
      { x: 585, y: 144, radius: 10, phase: 3.9 },
      { x: 500, y: 144, radius: 11, phase: 4.5 },
    ],
    energyTokens: [
      { x: 338, y: 270, r: 9, phase: 0.0, motion: { amplitude: 2, speed: 0.8 }, supportPlatformIndex: 1, respawns: false },
      { x: 190, y: 190, r: 9, phase: 1.1, motion: { amplitude: 1, speed: 0.75 }, supportPlatformIndex: 2, respawns: false },
      { x: 270, y: 110, r: 9, phase: 2.2, motion: { amplitude: 12, speed: 0.7 }, supportPlatformIndex: 3, respawns: false },
      { x: 647, y: 270, r: 9, phase: 3.3, motion: { amplitude: 3, speed: 0.8 }, supportPlatformIndex: 4, respawns: false },
      { x: 790, y: 190, r: 9, phase: 4.4, motion: { amplitude: 1, speed: 0.75 }, supportPlatformIndex: 5, respawns: false },
      { x: 630, y: 110, r: 9, phase: 5.5, motion: { amplitude: 12, speed: 0.7 }, supportPlatformIndex: 6, respawns: false },
    ],
    thermopiles: [
      { x: 375, y: 342, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 80, targetId: "west" },
      { x: 278, y: 262, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 70, targetId: "west" },
      { x: 134, y: 182, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 65, targetId: "west" },
      { x: 590, y: 262, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 55, targetId: "east" },
      { x: 734, y: 182, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 50, targetId: "east" },
      { x: 380, y: 102, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 45, targetId: "east" },
    ],
  },
  {
    id: 4,
    name: "Obsidian Spire",
    objective: "West -> Cinder -> Spire; harvest 340 heat",
    requiredEnergy: 340,
    timeLimit: 180,
    tokenStock: 8,
    chargeMultiplier: 0.8,
    hasWind: true,
    objectiveOrder: ["west", "cinder", "spire"],
    windProfile: {
      calmDuration: 4.5,
      warningDuration: 1.75,
      gustDuration: 1.5,
      gustStrengths: [18, 32, 48],
      maxShift: 72,
    },
    spawn: { x: 80, y: 420 },
    door: { x: 112, y: 48, w: 44, h: 72, auxiliary: true },
    auxiliaryDoors: [
      { name: "Kiln Gate", x: 150, y: 426, w: 36, h: 60, requiredEnergy: 80, requiresNetworkId: "west" },
      { name: "Cinder Gate", x: 707, y: 170, w: 36, h: 60, requiredEnergy: 180, requiresNetworkId: "cinder", requiresPreviousDoor: true },
    ],
    targets: [
      { id: "west", name: "West Network", required: 100, windowCycle: 18, windowDuration: 8, windowOffset: 0 },
      { id: "cinder", name: "Cinder Network", required: 95, windowCycle: 18, windowDuration: 8, windowOffset: 6, requiresAuxiliaryDoor: "Kiln Gate" },
      { id: "spire", name: "Spire Network", required: 90, windowCycle: 18, windowDuration: 8, windowOffset: 10, requiresAuxiliaryDoor: "Cinder Gate" },
    ],
    platforms: [
      { x: 0, y: 486, w: 200, h: 54, type: "ground" },
      { x: 270, y: 486, w: 190, h: 54, type: "ground" },
      { x: 660, y: 486, w: 240, h: 54, type: "ground" },
      { x: 40, y: 410, w: 95, h: 20, type: "ledge" },
      { x: 180, y: 350, w: 90, h: 20, type: "ledge" },
      { x: 315, y: 295, w: 80, h: 20, type: "ledge" },
      { x: 430, y: 350, w: 80, h: 20, type: "ledge" },
      { x: 550, y: 290, w: 85, h: 20, type: "ledge" },
      { x: 685, y: 230, w: 80, h: 20, type: "ledge" },
      { x: 770, y: 160, w: 90, h: 20, type: "ledge" },
      { x: 600, y: 120, w: 85, h: 20, type: "ledge" },
      { x: 450, y: 170, w: 80, h: 20, type: "ledge" },
      { x: 375, y: 120, w: 85, h: 20, type: "ledge" },
      { x: 235, y: 170, w: 80, h: 20, type: "ledge" },
      { x: 90, y: 130, w: 95, h: 20, type: "ledge" },
    ],
    emberZones: [
      { x: 20, y: 500, w: 170, h: 40, intensity: 0.75 },
      { x: 280, y: 500, w: 170, h: 40, intensity: 0.9 },
      { x: 670, y: 500, w: 210, h: 40, intensity: 1.0 },
      { x: 285, y: 307, w: 125, h: 18, intensity: 0.55 },
      { x: 655, y: 242, w: 125, h: 18, intensity: 0.65 },
    ],
    coolingEmbers: [
      { x: 112, y: 404, radius: 10, phase: 0.3, targetId: "west", windowIndicator: true },
      { x: 250, y: 344, radius: 10, phase: 1.1, targetId: "west" },
      { x: 350, y: 289, radius: 11, phase: 1.9, targetId: "cinder", windowIndicator: true },
      { x: 585, y: 284, radius: 10, phase: 2.7, targetId: "cinder" },
      { x: 730, y: 224, radius: 10, phase: 3.5, targetId: "cinder" },
      { x: 645, y: 114, radius: 10, phase: 4.3, targetId: "spire" },
      { x: 420, y: 114, radius: 11, phase: 5.1, targetId: "spire", windowIndicator: true },
      { x: 160, y: 124, radius: 10, phase: 5.9, targetId: "spire" },
    ],
    energyTokens: [
      { x: 125, y: 378, r: 9, phase: 0.4, supportPlatformIndex: 3, windExposure: 1.35, respawns: false },
      { x: 190, y: 318, r: 9, phase: 1.5, supportPlatformIndex: 4, windExposure: 1.3, respawns: false },
      { x: 385, y: 263, r: 9, phase: 2.6, supportPlatformIndex: 5, windExposure: 1.25, respawns: false },
      { x: 500, y: 318, r: 9, phase: 3.2, supportPlatformIndex: 6, windExposure: 1.3, respawns: false },
      { x: 559, y: 258, r: 9, phase: 3.7, supportPlatformIndex: 7, windExposure: 1.25, respawns: false },
      { x: 851, y: 128, r: 9, phase: 4.8, supportPlatformIndex: 9, windExposure: 1.4, respawns: false },
      { x: 609, y: 88, r: 9, phase: 5.4, supportPlatformIndex: 10, windExposure: 1.25, respawns: false },
      { x: 451, y: 88, r: 9, phase: 5.9, supportPlatformIndex: 12, windExposure: 1.35, respawns: false },
    ],
    thermopiles: [
      { x: 72, y: 362, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 65, targetId: "west" },
      { x: 210, y: 302, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 55, targetId: "west" },
      { x: 350, y: 247, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 45, targetId: "west" },
      { x: 465, y: 302, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 60, targetId: "cinder" },
      { x: 576, y: 242, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 50, targetId: "cinder" },
      { x: 810, y: 112, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 45, targetId: "cinder" },
      { x: 620, y: 72, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 65, targetId: "spire" },
      { x: 470, y: 122, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 50, targetId: "spire" },
      { x: 120, y: 82, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 45, targetId: "spire" },
    ],
  },
  {
    id: 5,
    name: "Obsidian Core",
    objective: "Basalt -> Furnace -> Crown; fuel both seals",
    requiredEnergy: 440,
    tokenStock: 9,
    chargeMultiplier: 0.8,
    hasWind: true,
    windProfile: {
      calmDuration: 10,
      warningDuration: 2,
      gustDuration: 1.5,
      gustStrengths: [14, 24, 34],
      maxShift: 24,
    },
    visualTheme: "core",
    objectiveOrder: ["basalt", "furnace", "crown"],
    spawn: { x: 430, y: 420 },
    door: { x: 836, y: 73, w: 44, h: 72, auxiliary: true },
    auxiliaryDoors: [
      { name: "Basalt Seal", x: 435, y: 270, w: 36, h: 60, requiredEnergy: 150, requiresNetworkId: "basalt" },
      { name: "Furnace Gate", x: 700, y: 110, w: 36, h: 60, requiredEnergy: 300, requiresNetworkId: "furnace", requiresPreviousDoor: true },
    ],
    targets: [
      { id: "basalt", name: "Basalt Network", required: 110, windowCycle: 30, windowDuration: 10, windowOffset: 0 },
      { id: "furnace", name: "Furnace Network", required: 110, windowCycle: 30, windowDuration: 10, windowOffset: 10, requiresAuxiliaryDoor: "Basalt Seal" },
      { id: "crown", name: "Crown Network", required: 110, windowCycle: 30, windowDuration: 10, windowOffset: 20, requiresAuxiliaryDoor: "Furnace Gate" },
    ],
    platforms: [
      { x: 0, y: 486, w: 170, h: 54, type: "ground" },
      { x: 340, y: 486, w: 220, h: 54, type: "ground" },
      { x: 730, y: 486, w: 170, h: 54, type: "ground" },
      { x: 200, y: 410, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 600, y: 410, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 335, y: 330, w: 100, h: 20, type: "ledge" },
      { x: 465, y: 330, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 200, y: 250, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 600, y: 250, w: 100, h: 20, type: "ledge" },
      { x: 335, y: 170, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 465, y: 170, w: 100, h: 20, type: "ledge" },
      { x: 600, y: 90, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 845, y: 145, w: 55, h: 20, type: "ledge" },
      { x: 70, y: 330, w: 100, h: 20, type: "ledge" },
      { x: 730, y: 330, w: 100, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 730, y: 170, w: 100, h: 20, type: "ledge" },
      { x: 435, y: 330, w: 30, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
      { x: 435, y: 170, w: 30, h: 20, type: "ledge", fragile: { warningDuration: 1.5, collapseDuration: 2, recoveryDuration: 1 } },
    ],
    emberZones: [
      { x: 0, y: 500, w: 340, h: 40, intensity: 0.8 },
      { x: 560, y: 500, w: 340, h: 40, intensity: 1.0 },
      { x: 65, y: 326, w: 110, h: 16, intensity: 0.48 },
      { x: 325, y: 326, w: 145, h: 16, intensity: 0.62 },
      { x: 590, y: 246, w: 145, h: 16, intensity: 0.7 },
      { x: 325, y: 166, w: 145, h: 16, intensity: 0.82 },
      { x: 590, y: 86, w: 145, h: 16, intensity: 0.9 },
      { x: 840, y: 141, w: 60, h: 16, intensity: 1.0 },
    ],
    coolingEmbers: [
      { x: 120, y: 322, radius: 11, phase: 0.2, targetId: "basalt", windowIndicator: true },
      { x: 380, y: 322, radius: 11, phase: 1.0, targetId: "basalt" },
      { x: 250, y: 242, radius: 10, phase: 1.8, targetId: "basalt" },
      { x: 515, y: 322, radius: 10, phase: 2.6, targetId: "furnace", windowIndicator: true },
      { x: 380, y: 162, radius: 11, phase: 3.4, targetId: "furnace" },
      { x: 515, y: 162, radius: 10, phase: 4.2, targetId: "furnace" },
      { x: 645, y: 242, radius: 10, phase: 5.0, targetId: "crown", windowIndicator: true },
      { x: 645, y: 82, radius: 11, phase: 5.8, targetId: "crown" },
      { x: 780, y: 162, radius: 10, phase: 6.6, targetId: "crown" },
    ],
    energyTokens: [
      { x: 485, y: 468, r: 9, phase: 0.1, supportPlatformIndex: 1, windExposure: 0.8, motion: { amplitude: 5, speed: 0.7 }, respawns: false },
      { x: 120, y: 312, r: 9, phase: 0.9, supportPlatformIndex: 13, windExposure: 1.2, motion: { amplitude: 7, speed: 0.8 }, respawns: false },
      { x: 380, y: 312, r: 9, phase: 1.7, supportPlatformIndex: 5, windExposure: 1.0, motion: { amplitude: 6, speed: 0.75 }, respawns: false },
      { x: 645, y: 232, r: 9, phase: 2.5, supportPlatformIndex: 8, windExposure: 1.3, motion: { amplitude: 8, speed: 0.85 }, respawns: false },
      { x: 500, y: 152, r: 9, phase: 3.3, supportPlatformIndex: 10, windExposure: 1.1, motion: { amplitude: 6, speed: 0.8 }, respawns: false },
      { x: 780, y: 152, r: 9, phase: 4.1, supportPlatformIndex: 15, windExposure: 1.4, motion: { amplitude: 8, speed: 0.9 }, respawns: false },
      { x: 80, y: 468, r: 9, phase: 4.9, supportPlatformIndex: 0, windExposure: 0.9, motion: { amplitude: 5, speed: 0.7 }, respawns: false },
      { x: 820, y: 468, r: 9, phase: 5.7, supportPlatformIndex: 2, windExposure: 1.1, motion: { amplitude: 6, speed: 0.75 }, respawns: false },
      { x: 870, y: 127, r: 9, phase: 6.5, supportPlatformIndex: 12, windExposure: 1.3, motion: { amplitude: 5, speed: 0.8 }, respawns: false },
    ],
    thermopiles: [
      { x: 105, y: 282, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 65, targetId: "basalt" },
      { x: 350, y: 282, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 50, targetId: "basalt" },
      { x: 210, y: 202, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 40, targetId: "basalt" },
      { x: 480, y: 282, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 60, targetId: "furnace" },
      { x: 350, y: 122, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 55, targetId: "furnace" },
      { x: 480, y: 122, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 40, targetId: "furnace" },
      { x: 610, y: 202, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 65, targetId: "crown" },
      { x: 610, y: 42, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 50, targetId: "crown" },
      { x: 740, y: 122, w: 32, h: 48, heat: 0, maxHeat: 100, chargeRate: 0, requiresToken: true, tokenYield: 40, targetId: "crown" },
    ],
  },
];

const gameState = {
  title: "G0637 Obsidian Thermopile",
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  mode: "title",
  running: true,
  lastTimestamp: 0,
  elapsedTime: 0,
  completionAnimationTime: 0,
  frameCount: 0,
  input: {
    keys: new Set(),
    interactWasDown: false,
    interactPressed: false,
    pointer: {
      x: -100,
      y: -100,
      down: false,
    },
  },
  player: {
    x: 120,
    y: 420,
    w: 28,
    h: 40,
    vx: 0,
    vy: 0,
    maxSpeed: 290,
    accel: 2200,
    friction: 1900,
    gravity: 1450,
    jumpForce: 540,
    onGround: false,
    coyoteTimer: 0,
    jumpHeld: false,
    facing: 1,
    spawnX: 120,
    spawnY: 420,
  },
  thermalEnergy: 0,
  tokenCount: 0,
  objectiveSequenceIndex: 0,
  currentLevelIndex: 0,
  unlockedLevel: 1,
  selectionIndex: 0,
  soundEnabled: true,
  uiScale: 1,
  uiButtons: [],
  targets: [],
  auxiliaryDoors: [],
  wind: {
    enabled: false,
    phase: "calm", // "calm" | "warning" | "gust"
    timer: 0,
    dir: 1,
    gustIndex: 0,
    gustStrength: 0,
    upcomingGustStrength: 34,
    streaks: [],
  },
  door: {
    x: 812,
    y: 414,
    w: 44,
    h: 72,
    requiredEnergy: 150,
    open: false,
    openProgress: 0,
  },
  coolingEmbers: [
    { x: 145, y: 386, radius: 10, phase: 0.2 },
    { x: 405, y: 326, radius: 12, phase: 1.4 },
    { x: 655, y: 376, radius: 10, phase: 2.6 },
    { x: 555, y: 214, radius: 11, phase: 3.8 },
  ],
  energyTokens: [
    { x: 140, y: 355, r: 9, active: true, respawnTimer: 0, phase: 0.0 },
    { x: 265, y: 198, r: 9, active: true, respawnTimer: 0, phase: 1.1 },
    { x: 485, y: 295, r: 9, active: true, respawnTimer: 0, phase: 2.2 },
    { x: 645, y: 184, r: 9, active: true, respawnTimer: 0, phase: 3.3 },
    { x: 745, y: 345, r: 9, active: true, respawnTimer: 0, phase: 4.4 },
  ],
  thermopiles: [
    { x: 175, y: 344, w: 32, h: 48, heat: 65, maxHeat: 100, chargeRate: 18, pulse: 0 },
    { x: 434, y: 284, w: 32, h: 48, heat: 85, maxHeat: 100, chargeRate: 24, pulse: 0 },
    { x: 690, y: 334, w: 32, h: 48, heat: 50, maxHeat: 100, chargeRate: 20, pulse: 0 },
    { x: 585, y: 172, w: 32, h: 48, heat: 40, maxHeat: 100, chargeRate: 16, pulse: 0 },
  ],
  harvestEffects: [],
  floatingTexts: [],
  environment: {
    platforms: [
      { x: 0, y: 486, w: 320, h: 54, type: "ground" },
      { x: 560, y: 486, w: 340, h: 54, type: "ground" },
      { x: 110, y: 392, w: 170, h: 24, type: "ledge" },
      { x: 350, y: 332, w: 200, h: 26, type: "ledge" },
      { x: 615, y: 382, w: 185, h: 24, type: "ledge" },
      { x: 200, y: 235, w: 150, h: 22, type: "ledge" },
      { x: 520, y: 220, w: 165, h: 22, type: "ledge" },
    ],
    emberZones: [
      { x: 320, y: 500, w: 240, h: 40, intensity: 1.0 },
      { x: 65, y: 482, w: 72, h: 12, intensity: 0.65 },
      { x: 740, y: 482, w: 88, h: 12, intensity: 0.7 },
    ],
    crystals: [
      { x: 48, y: 486, scale: 1.1, tilt: -0.18 },
      { x: 148, y: 392, scale: 0.75, tilt: 0.14 },
      { x: 445, y: 332, scale: 0.9, tilt: -0.1 },
      { x: 685, y: 382, scale: 0.8, tilt: 0.2 },
      { x: 835, y: 486, scale: 1.25, tilt: 0.12 },
    ],
    pillars: [
      { x: 18, y: 260, w: 44, h: 226 },
      { x: 842, y: 210, w: 58, h: 276 },
    ],
    embers: [],
    ash: [],
  },
};

function createEmber(initial = false) {
  const fromPit = Math.random() < 0.75;
  const x = fromPit
    ? 320 + Math.random() * 240
    : Math.random() * CANVAS_WIDTH;
  const y = initial
    ? 120 + Math.random() * 400
    : 495 + Math.random() * 35;

  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 18,
    vy: -(24 + Math.random() * 42),
    radius: 1.2 + Math.random() * 2.4,
    alpha: 0.45 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  };
}

function createAsh(initial = false) {
  return {
    x: initial ? Math.random() * CANVAS_WIDTH : -10,
    y: Math.random() * CANVAS_HEIGHT,
    vx: 10 + Math.random() * 18,
    vy: -4 + Math.random() * 10,
    radius: 0.8 + Math.random() * 1.6,
    alpha: 0.12 + Math.random() * 0.22,
  };
}

function initEnvironmentParticles() {
  const { embers, ash } = gameState.environment;
  embers.length = 0;
  ash.length = 0;

  for (let i = 0; i < 38; i += 1) {
    embers.push(createEmber(true));
  }
  for (let i = 0; i < 32; i += 1) {
    ash.push(createAsh(true));
  }
}

function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function isPlayerNearDoor(door) {
  const approach = {
    x: door.x - 32,
    y: door.y - 32,
    w: door.w + 64,
    h: door.h + 64,
  };
  return aabbOverlap(gameState.player, approach);
}

function platformIsSolid(platform) {
  return (
    !platform.fragile ||
    (platform.fragileState !== "collapsed" && platform.fragileState !== "recovering")
  );
}

function startFragileWarning(platform) {
  if (!platform.fragile || platform.fragileState !== "stable") return;

  platform.fragileState = "warning";
  platform.fragileTimer = platform.fragile.warningDuration;
  spawnBurst(platform.x + platform.w / 2, platform.y, "255, 145, 105", 10);
  gameState.floatingTexts.push({
    x: platform.x + platform.w / 2,
    y: platform.y - 10,
    text: "CLEAVAGE CRACKING!",
    life: 0.9,
    maxLife: 0.9,
    color: "255, 174, 116",
  });
}

function updateFragilePlatforms(dt) {
  for (const platform of gameState.environment.platforms) {
    if (!platform.fragile || platform.fragileState === "stable") continue;

    platform.fragileTimer = Math.max(0, platform.fragileTimer - dt);
    if (platform.fragileState === "warning" && platform.fragileTimer === 0) {
      platform.fragileState = "collapsed";
      platform.fragileTimer = platform.fragile.collapseDuration;
      spawnBurst(platform.x + platform.w / 2, platform.y, "255, 104, 76", 14);
    } else if (platform.fragileState === "collapsed" && platform.fragileTimer === 0) {
      platform.fragileState = "recovering";
      platform.fragileTimer = platform.fragile.recoveryDuration;
    } else if (
      platform.fragileState === "recovering" &&
      platform.fragileTimer === 0 &&
      !aabbOverlap(gameState.player, platform)
    ) {
      platform.fragileState = "stable";
    }
  }
}

function updatePlayer(dt) {
  const p = gameState.player;
  const keys = gameState.input.keys;
  const platforms = gameState.environment.platforms;

  const moveLeft = keys.has("KeyA") || keys.has("ArrowLeft");
  const moveRight = keys.has("KeyD") || keys.has("ArrowRight");
  const jumpPressed =
    keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Space");

  const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
  if (dir !== 0) {
    p.facing = dir;
    p.vx += dir * p.accel * dt;
    if (p.vx > p.maxSpeed) p.vx = p.maxSpeed;
    if (p.vx < -p.maxSpeed) p.vx = -p.maxSpeed;
  } else {
    const decel = p.friction * dt;
    if (Math.abs(p.vx) <= decel) {
      p.vx = 0;
    } else {
      p.vx -= Math.sign(p.vx) * decel;
    }
  }

  if (p.onGround) {
    p.coyoteTimer = 0.09;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (jumpPressed && !p.jumpHeld && p.coyoteTimer > 0) {
    p.vy = -p.jumpForce;
    p.onGround = false;
    p.coyoteTimer = 0;
  }
  p.jumpHeld = jumpPressed;

  // Variable jump height when releasing jump early
  if (!jumpPressed && p.vy < -180) {
    p.vy += p.gravity * 1.6 * dt;
  }

  p.vy = Math.min(p.vy + p.gravity * dt, 900);

  // Horizontal movement & collision
  p.x += p.vx * dt;
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  } else if (p.x + p.w > CANVAS_WIDTH) {
    p.x = CANVAS_WIDTH - p.w;
    p.vx = 0;
  }

  for (const plat of platforms) {
    if (!platformIsSolid(plat)) continue;
    if (aabbOverlap(p, plat)) {
      if (p.vx > 0) {
        p.x = plat.x - p.w;
        p.vx = 0;
      } else if (p.vx < 0) {
        p.x = plat.x + plat.w;
        p.vx = 0;
      }
    }
  }

  // Vertical movement & collision
  const previousY = p.y;
  p.y += p.vy * dt;
  p.onGround = false;

  if (p.y < 0) {
    p.y = 0;
    p.vy = 0;
  }

  let verticalCollision = null;
  if (p.vy > 0) {
    const previousBottom = previousY + p.h;
    const currentBottom = p.y + p.h;
    for (const plat of platforms) {
      const horizontalOverlap = p.x < plat.x + plat.w && p.x + p.w > plat.x;
      if (
        platformIsSolid(plat) &&
        horizontalOverlap &&
        previousBottom <= plat.y &&
        currentBottom >= plat.y &&
        (!verticalCollision || plat.y < verticalCollision.y)
      ) {
        verticalCollision = plat;
      }
    }
    if (verticalCollision) {
      p.y = verticalCollision.y - p.h;
      p.vy = 0;
      p.onGround = true;
      startFragileWarning(verticalCollision);
    }
  } else if (p.vy < 0) {
    let nearestBottom = -Infinity;
    for (const plat of platforms) {
      const platformBottom = plat.y + plat.h;
      const horizontalOverlap = p.x < plat.x + plat.w && p.x + p.w > plat.x;
      if (
        platformIsSolid(plat) &&
        horizontalOverlap &&
        previousY >= platformBottom &&
        p.y <= platformBottom &&
        platformBottom > nearestBottom
      ) {
        verticalCollision = plat;
        nearestBottom = platformBottom;
      }
    }
    if (verticalCollision) {
      p.y = nearestBottom;
      p.vy = 0;
    }
  }

  if (!verticalCollision) {
    for (const plat of platforms) {
      if (!platformIsSolid(plat)) continue;
      if (aabbOverlap(p, plat)) {
        if (p.vy > 0) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          startFragileWarning(plat);
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    }
  }

  // Respawn if falling into the magma pit below the screen
  if (p.y > CANVAS_HEIGHT + 20) {
    p.x = p.spawnX;
    p.y = p.spawnY;
    p.vx = 0;
    p.vy = 0;
    p.onGround = false;
  }
}

function spawnBurst(x, y, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
    const speed = 60 + Math.random() * 100;
    gameState.harvestEffects.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 25,
      radius: 2 + Math.random() * 2.2,
      life: 0.5 + Math.random() * 0.25,
      maxLife: 0.75,
      color,
    });
  }
}

function wakeAudio() {
  if (!gameState.soundEnabled || !window.AudioContext) return;
  if (!audioContext) audioContext = new window.AudioContext();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.warn("Audio playback could not be resumed.", error);
    });
  }
}

function playSound(kind) {
  if (!gameState.soundEnabled || !audioContext) return;
  const sequences = {
    ui: [660],
    pickup: [740, 988],
    heat: [440, 660],
    gate: [392, 523, 659],
    win: [523, 659, 784, 1047],
    fail: [330, 247, 196],
  };
  const frequencies = sequences[kind];
  if (!frequencies) return;

  const startTime = audioContext.currentTime;
  frequencies.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const noteStart = startTime + index * 0.085;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(0.045, noteStart + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.16);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.17);
  });
}

function updateEnergyTokens(dt) {
  const p = gameState.player;

  for (const tok of gameState.energyTokens) {
    const motion = tok.motion;
    const movingX =
      tok.homeX +
      tok.windShift +
      (motion ? Math.sin(gameState.elapsedTime * motion.speed + tok.phase) * motion.amplitude : 0);
    const support =
      tok.supportPlatformIndex === undefined
        ? null
        : gameState.environment.platforms[tok.supportPlatformIndex];
    tok.x = support
      ? Math.max(
          support.x + tok.r,
          Math.min(support.x + support.w - tok.r, movingX)
        )
      : movingX;
    tok.y = tok.homeY;

    if (!tok.active) {
      if (tok.respawns === false) continue;
      tok.respawnTimer -= dt;
      if (tok.respawnTimer <= 0) {
        tok.active = true;
      }
      continue;
    }

    const bobY = tok.y + Math.sin(gameState.elapsedTime * 3.5 + tok.phase) * 4;
    const tokBox = {
      x: tok.x - tok.r,
      y: bobY - tok.r,
      w: tok.r * 2,
      h: tok.r * 2,
    };

    if (aabbOverlap(p, tokBox)) {
      tok.active = false;
      tok.respawnTimer = tok.respawns === false ? 0 : 6.0;
      gameState.tokenCount += 1;
      playSound("pickup");

      spawnBurst(tok.x, bobY, "110, 235, 255", 12);
      gameState.floatingTexts.push({
        x: tok.x,
        y: bobY - 10,
        text: "+1 TOKEN",
        life: 0.9,
        maxLife: 0.9,
        color: "130, 240, 255",
      });
    }
  }
}
function harvestThermopile(tp) {
  const harvested = Math.round(tp.heat);
  if (harvested < 20) return;

  gameState.thermalEnergy += harvested;
  playSound("heat");
  tp.heat = 0;
  tp.pulse = 1;

  if (tp.targetId && gameState.targets.length > 0) {
    const target = gameState.targets.find((t) => t.id === tp.targetId);
    if (target && !target.activated && target.windowOpen) {
      target.current = Math.min(target.required, target.current + harvested);
      if (target.current >= target.required) {
        target.activated = true;
        const objectiveOrder = LEVELS[gameState.currentLevelIndex].objectiveOrder;
        if (
          objectiveOrder &&
          objectiveOrder[gameState.objectiveSequenceIndex] === target.id
        ) {
          gameState.objectiveSequenceIndex += 1;
          const cx = tp.x + tp.w / 2;
          gameState.floatingTexts.push({
            x: cx,
            y: tp.y - 22,
            text: `${target.name.replace(" Conduit", "").toUpperCase()} COMPLETE`,
            life: 1.4,
            maxLife: 1.4,
            color: "120, 245, 190",
          });
        }
      }
    }
  }

  const cx = tp.x + tp.w / 2;
  const cy = tp.y + tp.h / 2;

  spawnBurst(cx, cy, "255, 196, 84", 16);

  gameState.floatingTexts.push({
    x: cx,
    y: tp.y - 8,
    text: `+${harvested} HEAT`,
    life: 1.0,
    maxLife: 1.0,
    color: "255, 224, 130",
  });
}

function updateThermopiles(dt) {
  const p = gameState.player;
  const keys = gameState.input.keys;
  const sequenceTarget = getCurrentObjectiveTarget();
  const interactDown = keys.has("KeyE") || keys.has("Enter");
  const interactPressed = interactDown && !gameState.input.interactWasDown;
  gameState.input.interactWasDown = interactDown;
  gameState.input.interactPressed = interactPressed;

  for (const tp of gameState.thermopiles) {
    tp.sequenceFeedbackTimer = Math.max(0, (tp.sequenceFeedbackTimer || 0) - dt);
    if (!tp.requiresToken || tp.primed) {
      tp.heat = Math.min(tp.maxHeat, tp.heat + tp.chargeRate * dt);
    }
    tp.pulse = Math.max(0, tp.pulse - dt * 2.2);

    const nearPlayer = aabbOverlap(
      { x: p.x - 8, y: p.y - 6, w: p.w + 16, h: p.h + 12 },
      tp
    );

    if (nearPlayer) {
      const target = tp.targetId
        ? gameState.targets.find((candidate) => candidate.id === tp.targetId)
        : null;
      if (
        target &&
        sequenceTarget &&
        !target.activated &&
        target.id !== sequenceTarget.id
      ) {
        if (
          (interactPressed || tp.heat >= 35) &&
          tp.sequenceFeedbackTimer <= 0
        ) {
          gameState.floatingTexts.push({
            x: tp.x + tp.w / 2,
            y: tp.y - 8,
            text: "WRONG ORDER",
            life: 1.0,
            maxLife: 1.0,
            color: "255, 110, 100",
          });
          tp.sequenceFeedbackTimer = 1.0;
        }
        continue;
      }

      const requiredDoor = target && !target.activated && target.requiresAuxiliaryDoor
        ? gameState.auxiliaryDoors.find(
            (door) => door.name === target.requiresAuxiliaryDoor
          )
        : null;
      if (requiredDoor && requiredDoor.openProgress < 1) {
        if (
          (interactPressed || tp.heat >= 35) &&
          tp.sequenceFeedbackTimer <= 0
        ) {
          gameState.floatingTexts.push({
            x: tp.x + tp.w / 2,
            y: tp.y - 8,
            text: `OPEN ${requiredDoor.name.toUpperCase()} FIRST`,
            life: 1.0,
            maxLife: 1.0,
            color: "255, 142, 110",
          });
          tp.sequenceFeedbackTimer = 1.0;
        }
        continue;
      }

      if (
        target &&
        !target.activated &&
        target.windowCycle &&
        !target.windowOpen
      ) {
        if (
          (interactPressed || tp.heat >= 35) &&
          tp.sequenceFeedbackTimer <= 0
        ) {
          gameState.floatingTexts.push({
            x: tp.x + tp.w / 2,
            y: tp.y - 8,
            text: `EMBER COOL ${Math.ceil(target.windowTime)}s`,
            life: 1.0,
            maxLife: 1.0,
            color: "150, 195, 220",
          });
          tp.sequenceFeedbackTimer = 1.0;
        }
        continue;
      }

      if (tp.requiresToken && !tp.primed && interactPressed && gameState.tokenCount > 0) {
        gameState.tokenCount -= 1;
        tp.primed = true;
        tp.heat = Math.min(tp.maxHeat, tp.tokenYield || 65);
        tp.pulse = 1;
        spawnBurst(tp.x + tp.w / 2, tp.y + tp.h / 2, "110, 235, 255", 14);
        harvestThermopile(tp);
      } else if (tp.requiresToken && !tp.primed && interactPressed) {
        gameState.floatingTexts.push({
          x: tp.x + tp.w / 2,
          y: tp.y - 8,
          text: "NO TOKEN",
          life: 0.9,
          maxLife: 0.9,
          color: "130, 240, 255",
        });
      } else if (
        !tp.requiresToken &&
        tp.heat < 35 &&
        gameState.tokenCount > 0 &&
        interactPressed
      ) {
        gameState.tokenCount -= 1;
        tp.heat = Math.min(tp.maxHeat, tp.heat + 65);
        tp.pulse = 1;
        spawnBurst(tp.x + tp.w / 2, tp.y + tp.h / 2, "110, 235, 255", 14);
        harvestThermopile(tp);
      } else if (tp.heat >= 35 || interactPressed) {
        harvestThermopile(tp);
      }
    }
  }

  for (let i = gameState.harvestEffects.length - 1; i >= 0; i -= 1) {
    const fx = gameState.harvestEffects[i];
    fx.x += fx.vx * dt;
    fx.y += fx.vy * dt;
    fx.vy += 120 * dt;
    fx.life -= dt;
    if (fx.life <= 0) {
      gameState.harvestEffects.splice(i, 1);
    }
  }

  for (let i = gameState.floatingTexts.length - 1; i >= 0; i -= 1) {
    const ft = gameState.floatingTexts[i];
    ft.y -= 32 * dt;
    ft.life -= dt;
    if (ft.life <= 0) {
      gameState.floatingTexts.splice(i, 1);
    }
  }
}

function loadLevel(index) {
  const level = LEVELS[index];
  gameState.currentLevelIndex = index;

  const p = gameState.player;
  p.spawnX = level.spawn.x;
  p.spawnY = level.spawn.y;
  p.x = p.spawnX;
  p.y = p.spawnY;
  p.vx = 0;
  p.vy = 0;
  p.onGround = false;

  gameState.thermalEnergy = 0;
  gameState.tokenCount = 0;
  gameState.objectiveSequenceIndex = 0;
  gameState.elapsedTime = 0;
  gameState.completionAnimationTime = 0;
  gameState.harvestEffects.length = 0;
  gameState.floatingTexts.length = 0;

  gameState.door = {
    x: level.door.x,
    y: level.door.y,
    w: level.door.w,
    h: level.door.h,
    requiredEnergy: level.requiredEnergy,
    auxiliary: Boolean(level.door.auxiliary),
    open: false,
    openProgress: 0,
  };

  gameState.environment.platforms = level.platforms.map((pl) => ({
    ...pl,
    ...(pl.fragile ? { fragileState: "stable", fragileTimer: 0 } : {}),
  }));
  gameState.environment.emberZones = level.emberZones.map((ez) => ({ ...ez }));
  gameState.coolingEmbers = level.coolingEmbers.map((ce) => ({ ...ce }));
  gameState.energyTokens = level.energyTokens.map((tok) => ({
    ...tok,
    active: true,
    respawnTimer: 0,
    homeX: tok.x,
    homeY: tok.y,
    windShift: 0,
  }));
  gameState.thermopiles = level.thermopiles.map((tp) => ({
    ...tp,
    chargeRate: tp.chargeRate * level.chargeMultiplier,
    primed: !tp.requiresToken,
    pulse: 0,
    sequenceFeedbackTimer: 0,
  }));

  gameState.targets = (level.targets || []).map((t) => ({
    ...t,
    current: 0,
    activated: false,
    windowOpen: !t.windowCycle,
    windowTime: 0,
  }));
  gameState.auxiliaryDoors = (level.auxiliaryDoors || []).map((door) => ({
    ...door,
    open: false,
    openProgress: 0,
  }));

  const windProfile = level.windProfile || DEFAULT_WIND_PROFILE;
  gameState.wind.enabled = Boolean(level.hasWind);
  gameState.wind.phase = "calm";
  gameState.wind.timer = level.hasWind ? windProfile.calmDuration : 0;
  gameState.wind.dir = 1;
  gameState.wind.gustIndex = 0;
  gameState.wind.gustStrength = 0;
  gameState.wind.upcomingGustStrength = windProfile.gustStrengths[0];
  gameState.wind.streaks = [];
  gameState.input.interactWasDown = false;
  gameState.input.interactPressed = false;
  gameState.input.keys.clear();

  gameState.mode = "playing";
}

function getCurrentObjectiveTarget() {
  const objectiveOrder = LEVELS[gameState.currentLevelIndex].objectiveOrder;
  const targetId = objectiveOrder
    ? objectiveOrder[gameState.objectiveSequenceIndex]
    : null;
  return targetId
    ? gameState.targets.find((target) => target.id === targetId) || null
    : null;
}

function formatCountdown(seconds) {
  const remaining = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(remaining / 60);
  const wholeSeconds = remaining % 60;
  return `${minutes}:${wholeSeconds < 10 ? "0" : ""}${wholeSeconds}`;
}

function resetLevel() {
  loadLevel(gameState.currentLevelIndex);
}

function updateWind(dt) {
  const w = gameState.wind;
  if (!w.enabled) return;
  const level = LEVELS[gameState.currentLevelIndex];
  const profile = level.windProfile || DEFAULT_WIND_PROFILE;

  w.timer -= dt;
  if (w.timer <= 0) {
    if (w.phase === "calm") {
      w.phase = "warning";
      w.timer = profile.warningDuration;
      w.upcomingGustStrength =
        profile.gustStrengths[w.gustIndex % profile.gustStrengths.length];
    } else if (w.phase === "warning") {
      w.phase = "gust";
      w.timer = profile.gustDuration;
      w.gustStrength = w.upcomingGustStrength;
      w.gustIndex = (w.gustIndex + 1) % profile.gustStrengths.length;
    } else {
      w.phase = "calm";
      w.timer = profile.calmDuration;
      w.dir *= -1;
      w.gustStrength = 0;
    }
  }

  if (w.phase === "gust") {
    for (const tok of gameState.energyTokens) {
      if (!tok.active) continue;
      const exposure = tok.windExposure || 1;
      tok.windShift = Math.max(
        -profile.maxShift,
        Math.min(
          profile.maxShift,
          tok.windShift + w.dir * w.gustStrength * exposure * dt
        )
      );
    }
  }

  // Update visual wind streaks
  if (w.phase === "gust" || w.phase === "warning") {
    const activeStrength =
      w.phase === "gust" ? w.gustStrength : w.upcomingGustStrength;
    const targetCount =
      level.windProfile && w.phase === "gust"
        ? activeStrength >= 40
          ? 24
          : activeStrength >= 28
            ? 16
            : 10
        : w.phase === "gust"
          ? 18
          : 6;
    while (w.streaks.length > targetCount) {
      w.streaks.pop();
    }
    while (w.streaks.length < targetCount) {
      w.streaks.push({
        x: w.dir === 1 ? -60 : CANVAS_WIDTH + 60,
        y: 60 + Math.random() * (CANVAS_HEIGHT - 130),
        len: 35 + Math.random() * 55,
        speed:
          (w.phase === "gust" ? 420 + Math.random() * 220 : 160 + Math.random() * 80) *
          (level.windProfile && w.phase === "gust" ? 0.75 + activeStrength / 100 : 1),
      });
    }
  }

  for (let i = w.streaks.length - 1; i >= 0; i -= 1) {
    const s = w.streaks[i];
    s.x += w.dir * s.speed * dt;
    if ((w.dir === 1 && s.x > CANVAS_WIDTH + 80) || (w.dir === -1 && s.x < -80)) {
      w.streaks.splice(i, 1);
    }
  }
}

function updateAuxiliaryDoors(dt) {
  for (const door of gameState.auxiliaryDoors) {
    if (door.open) {
      door.openProgress = Math.min(1, door.openProgress + dt * 2.5);
    }
  }

  if (!gameState.input.interactPressed) return;

  const nearbyDoor = gameState.auxiliaryDoors
    .filter((door) => !door.open && isPlayerNearDoor(door))
    .sort((a, b) => {
      const playerX = gameState.player.x + gameState.player.w / 2;
      const playerY = gameState.player.y + gameState.player.h / 2;
      const distanceA = Math.hypot(
        playerX - (a.x + a.w / 2),
        playerY - (a.y + a.h / 2)
      );
      const distanceB = Math.hypot(
        playerX - (b.x + b.w / 2),
        playerY - (b.y + b.h / 2)
      );
      return distanceA - distanceB;
    })[0];
  if (!nearbyDoor) return;

    const nearbyDoorIndex = gameState.auxiliaryDoors.indexOf(nearbyDoor);
    const previousDoor = nearbyDoor.requiresPreviousDoor
      ? gameState.auxiliaryDoors[nearbyDoorIndex - 1]
      : null;
    if (previousDoor && previousDoor.openProgress < 1) {
      gameState.floatingTexts.push({
        x: nearbyDoor.x + nearbyDoor.w / 2,
        y: nearbyDoor.y - 8,
        text: `OPEN ${previousDoor.name.toUpperCase()} FIRST`,
        life: 1.0,
        maxLife: 1.0,
        color: "255, 142, 110",
      });
      return;
    }

    const requiredNetwork = nearbyDoor.requiresNetworkId
      ? gameState.targets.find((target) => target.id === nearbyDoor.requiresNetworkId)
      : null;
    if (requiredNetwork && !requiredNetwork.activated) {
      const currentObjective = getCurrentObjectiveTarget();
      const objectiveName = currentObjective
        ? currentObjective.name
        : requiredNetwork.name;
      gameState.floatingTexts.push({
        x: nearbyDoor.x + nearbyDoor.w / 2,
        y: nearbyDoor.y - 8,
        text: `ACTIVATE ${objectiveName.toUpperCase()} FIRST`,
        life: 1.0,
        maxLife: 1.0,
        color: "255, 142, 110",
      });
      return;
    }

  if (gameState.thermalEnergy < nearbyDoor.requiredEnergy) {
    gameState.floatingTexts.push({
      x: nearbyDoor.x + nearbyDoor.w / 2,
      y: nearbyDoor.y - 8,
      text: `NEED ${nearbyDoor.requiredEnergy} HEAT`,
      life: 1.0,
      maxLife: 1.0,
      color: "255, 142, 110",
    });
    return;
  }

  nearbyDoor.open = true;
  playSound("gate");
  spawnBurst(
    nearbyDoor.x + nearbyDoor.w / 2,
    nearbyDoor.y + nearbyDoor.h / 2,
    "120, 245, 190",
    16
  );
  gameState.floatingTexts.push({
    x: nearbyDoor.x + nearbyDoor.w / 2,
    y: nearbyDoor.y - 8,
    text: `${nearbyDoor.name.toUpperCase()} OPEN`,
    life: 1.2,
    maxLife: 1.2,
    color: "120, 245, 190",
  });
}

function updateDoor(dt) {
  const door = gameState.door;
  const targetsComplete = gameState.targets.every((target) => target.activated);
  const objectiveOrder = LEVELS[gameState.currentLevelIndex].objectiveOrder;
  const objectivesCompleteInOrder =
    !objectiveOrder ||
    gameState.objectiveSequenceIndex >= objectiveOrder.length;
  const auxiliaryDoorsComplete = gameState.auxiliaryDoors.every(
    (auxiliaryDoor) => auxiliaryDoor.openProgress >= 1
  );
  if (
    !door.open &&
    gameState.thermalEnergy >= door.requiredEnergy &&
    targetsComplete &&
    objectivesCompleteInOrder &&
    auxiliaryDoorsComplete
  ) {
    door.open = true;
    playSound("gate");
    spawnBurst(door.x + door.w / 2, door.y + door.h / 2, "120, 245, 190", 20);
    gameState.floatingTexts.push({
      x: door.x + door.w / 2,
      y: door.y - 12,
      text: door.auxiliary ? "AUX EXIT POWERED!" : "DOOR POWERED!",
      life: 1.4,
      maxLife: 1.4,
      color: "120, 245, 190",
    });
  }

  if (door.open) {
    door.openProgress = Math.min(1, door.openProgress + dt * 2.5);
    const canExit = door.auxiliary
      ? door.openProgress >= 1 &&
        isPlayerNearDoor(door) &&
        gameState.input.interactPressed
      : aabbOverlap(gameState.player, door);
    if (canExit) {
      gameState.mode = "level_complete";
      gameState.completionAnimationTime = 0;
      playSound("win");
      const nextId = gameState.currentLevelIndex + 2;
      if (nextId <= LEVELS.length) {
        gameState.unlockedLevel = Math.max(gameState.unlockedLevel, nextId);
      }
    }
  }
}

function updateTargetWindows() {
  for (const target of gameState.targets) {
    if (!target.windowCycle || !target.windowDuration) {
      target.windowOpen = true;
      target.windowTime = 0;
      continue;
    }

    const phase =
      (gameState.elapsedTime - target.windowOffset + target.windowCycle) % target.windowCycle;
    target.windowOpen = phase < target.windowDuration;
    target.windowTime = target.windowOpen
      ? target.windowDuration - phase
      : target.windowCycle - phase;
  }
}

function update(dt) {
  if (gameState.mode === "level_complete") {
    if (gameState.currentLevelIndex === 4) {
      gameState.completionAnimationTime = Math.min(
        12,
        gameState.completionAnimationTime + dt
      );
    }
    return;
  }

  if (gameState.mode !== "playing") return;

  gameState.elapsedTime += dt;
  gameState.frameCount += 1;

  updateFragilePlatforms(dt);
  updatePlayer(dt);
  updateWind(dt);
  updateEnergyTokens(dt);
  updateTargetWindows();
  updateThermopiles(dt);
  updateAuxiliaryDoors(dt);
  updateDoor(dt);

  const level = LEVELS[gameState.currentLevelIndex];
  if (
    level.timeLimit &&
    gameState.elapsedTime >= level.timeLimit &&
    !gameState.door.open
  ) {
    gameState.mode = "level_failed";
    playSound("fail");
    return;
  }

  const { embers, ash } = gameState.environment;

  for (let i = 0; i < embers.length; i += 1) {
    const e = embers[i];
    e.x += (e.vx + Math.sin(gameState.elapsedTime * 2.4 + e.phase) * 10) * dt;
    e.y += e.vy * dt;
    e.alpha -= 0.12 * dt;

    if (e.y < -10 || e.alpha <= 0.02) {
      embers[i] = createEmber(false);
    }
  }

  for (let i = 0; i < ash.length; i += 1) {
    const a = ash[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;

    if (a.x > CANVAS_WIDTH + 10 || a.y < -10 || a.y > CANVAS_HEIGHT + 10) {
      ash[i] = createAsh(false);
    }
  }
}

function drawVolcanicBackground() {
  const visualTheme = LEVELS[gameState.currentLevelIndex].visualTheme;
  if (visualTheme === "caldera") {
    drawCalderaBackground();
    return;
  }
  if (visualTheme === "core") {
    drawCoreBackground();
    return;
  }

  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGrad.addColorStop(0, "#0b0a10");
  skyGrad.addColorStop(0.48, "#16111a");
  skyGrad.addColorStop(0.82, "#241419");
  skyGrad.addColorStop(1, "#331614");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Distant volcanic ridge
  ctx.fillStyle = "#120f17";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.lineTo(95, 290);
  ctx.lineTo(185, 335);
  ctx.lineTo(295, 220);
  ctx.lineTo(410, 305);
  ctx.lineTo(540, 200);
  ctx.lineTo(660, 285);
  ctx.lineTo(775, 235);
  ctx.lineTo(900, 320);
  ctx.lineTo(900, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Mid-ground quarry terraces
  ctx.fillStyle = "#18141f";
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(130, 370);
  ctx.lineTo(215, 370);
  ctx.lineTo(270, 415);
  ctx.lineTo(610, 415);
  ctx.lineTo(680, 355);
  ctx.lineTo(790, 355);
  ctx.lineTo(900, 405);
  ctx.lineTo(900, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawCoreBackground() {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGrad.addColorStop(0, "#100b11");
  skyGrad.addColorStop(0.48, "#251118");
  skyGrad.addColorStop(0.82, "#3b1810");
  skyGrad.addColorStop(1, "#1c1015");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const coreGlow = ctx.createRadialGradient(450, 365, 18, 450, 365, 390);
  coreGlow.addColorStop(0, "rgba(255, 91, 35, 0.34)");
  coreGlow.addColorStop(0.55, "rgba(173, 47, 28, 0.12)");
  coreGlow.addColorStop(1, "rgba(173, 47, 28, 0)");
  ctx.fillStyle = coreGlow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = "#171018";
  ctx.beginPath();
  ctx.moveTo(0, 352);
  ctx.lineTo(82, 290);
  ctx.lineTo(158, 318);
  ctx.lineTo(245, 230);
  ctx.lineTo(325, 280);
  ctx.lineTo(405, 195);
  ctx.lineTo(474, 260);
  ctx.lineTo(568, 205);
  ctx.lineTo(650, 276);
  ctx.lineTo(744, 218);
  ctx.lineTo(828, 286);
  ctx.lineTo(900, 245);
  ctx.lineTo(900, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#211219";
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(120, 375);
  ctx.lineTo(220, 404);
  ctx.lineTo(312, 350);
  ctx.lineTo(390, 390);
  ctx.lineTo(450, 340);
  ctx.lineTo(516, 390);
  ctx.lineTo(602, 348);
  ctx.lineTo(700, 405);
  ctx.lineTo(795, 356);
  ctx.lineTo(900, 415);
  ctx.lineTo(900, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255, 112, 52, 0.2)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(282, 470);
  ctx.lineTo(326, 403);
  ctx.lineTo(314, 352);
  ctx.lineTo(356, 300);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(586, 484);
  ctx.lineTo(552, 421);
  ctx.lineTo(572, 368);
  ctx.lineTo(538, 320);
  ctx.stroke();
  ctx.restore();
}

function drawCalderaBackground() {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGrad.addColorStop(0, "#100d20");
  skyGrad.addColorStop(0.48, "#24152f");
  skyGrad.addColorStop(0.82, "#4a2038");
  skyGrad.addColorStop(1, "#7b3029");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const basinGlow = ctx.createRadialGradient(450, 420, 20, 450, 420, 340);
  basinGlow.addColorStop(0, "rgba(255, 75, 58, 0.3)");
  basinGlow.addColorStop(1, "rgba(255, 75, 58, 0)");
  ctx.fillStyle = basinGlow;
  ctx.fillRect(0, 80, CANVAS_WIDTH, CANVAS_HEIGHT - 80);

  ctx.fillStyle = "#191326";
  ctx.beginPath();
  ctx.moveTo(0, 335);
  ctx.lineTo(95, 260);
  ctx.lineTo(195, 295);
  ctx.lineTo(295, 340);
  ctx.lineTo(385, 388);
  ctx.lineTo(450, 402);
  ctx.lineTo(515, 388);
  ctx.lineTo(610, 340);
  ctx.lineTo(710, 286);
  ctx.lineTo(810, 250);
  ctx.lineTo(900, 310);
  ctx.lineTo(900, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#25162d";
  ctx.beginPath();
  ctx.moveTo(0, 425);
  ctx.lineTo(130, 382);
  ctx.lineTo(245, 405);
  ctx.lineTo(350, 452);
  ctx.lineTo(450, 468);
  ctx.lineTo(550, 452);
  ctx.lineTo(655, 405);
  ctx.lineTo(770, 382);
  ctx.lineTo(900, 425);
  ctx.lineTo(900, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 139, 102, 0.34)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 326);
  ctx.lineTo(175, 300);
  ctx.lineTo(280, 350);
  ctx.lineTo(388, 397);
  ctx.lineTo(450, 409);
  ctx.lineTo(512, 397);
  ctx.lineTo(620, 350);
  ctx.lineTo(725, 300);
  ctx.lineTo(844, 292);
  ctx.stroke();

  for (const fissureX of [175, 450, 725]) {
    const fissure = ctx.createLinearGradient(0, 310, 0, 510);
    fissure.addColorStop(0, "rgba(255, 93, 65, 0)");
    fissure.addColorStop(0.5, "rgba(255, 93, 65, 0.22)");
    fissure.addColorStop(1, "rgba(255, 93, 65, 0)");
    ctx.fillStyle = fissure;
    ctx.fillRect(fissureX - 18, 310, 36, 200);
  }
}

function drawRockPillars() {
  for (const pillar of gameState.environment.pillars) {
    const grad = ctx.createLinearGradient(pillar.x, pillar.y, pillar.x + pillar.w, pillar.y);
    grad.addColorStop(0, "#14161f");
    grad.addColorStop(0.55, "#1f2332");
    grad.addColorStop(1, "#101219");

    ctx.fillStyle = grad;
    ctx.fillRect(pillar.x, pillar.y, pillar.w, pillar.h);

    // Chiseled quarry bevels
    ctx.strokeStyle = "#31374d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pillar.x + 6, pillar.y + 12);
    ctx.lineTo(pillar.x + 6, pillar.y + pillar.h - 10);
    ctx.moveTo(pillar.x + pillar.w - 8, pillar.y + 24);
    ctx.lineTo(pillar.x + pillar.w - 8, pillar.y + pillar.h - 18);
    ctx.stroke();
  }
}

function drawEmberZones() {
  const pulse = 0.85 + 0.15 * Math.sin(gameState.elapsedTime * 3.1);

  for (const zone of gameState.environment.emberZones) {
    const centerX = zone.x + zone.w / 2;
    const glowRadius = Math.max(zone.w * 0.75, 70);

    // Atmospheric upward glow
    const glow = ctx.createRadialGradient(
      centerX,
      zone.y + 8,
      8,
      centerX,
      zone.y,
      glowRadius
    );
    glow.addColorStop(0, `rgba(255, 120, 36, ${0.42 * zone.intensity * pulse})`);
    glow.addColorStop(0.45, `rgba(220, 58, 22, ${0.2 * zone.intensity * pulse})`);
    glow.addColorStop(1, "rgba(220, 58, 22, 0)");

    ctx.fillStyle = glow;
    ctx.fillRect(
      centerX - glowRadius,
      zone.y - glowRadius,
      glowRadius * 2,
      glowRadius * 1.4
    );

    // Molten surface
    const magmaGrad = ctx.createLinearGradient(zone.x, zone.y, zone.x, zone.y + zone.h);
    magmaGrad.addColorStop(0, "#ff9d3b");
    magmaGrad.addColorStop(0.35, "#ef4f1c");
    magmaGrad.addColorStop(1, "#6e130c");

    ctx.fillStyle = magmaGrad;
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

    // Bright crust veins
    ctx.strokeStyle = `rgba(255, 220, 120, ${0.7 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(zone.x + 8, zone.y + 4);
    ctx.lineTo(zone.x + zone.w * 0.35, zone.y + 3);
    ctx.lineTo(zone.x + zone.w * 0.68, zone.y + 6);
    ctx.lineTo(zone.x + zone.w - 8, zone.y + 3);
    ctx.stroke();
  }
}

function drawObsidianPlatforms() {
  const visualTheme = LEVELS[gameState.currentLevelIndex].visualTheme;
  const calderaTheme = visualTheme === "caldera";
  const coreTheme = visualTheme === "core";

  for (const plat of gameState.environment.platforms) {
    if (
      plat.fragile &&
      (plat.fragileState === "collapsed" || plat.fragileState === "recovering")
    ) {
      const recovering = plat.fragileState === "recovering";
      ctx.save();
      ctx.globalAlpha = recovering ? 0.62 : 0.28;
      ctx.setLineDash(recovering ? [4, 4] : [8, 6]);
      ctx.strokeStyle = recovering ? "#ffc17f" : "#ff765d";
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      ctx.setLineDash([]);
      drawFragileCracks(plat, recovering ? "#ffc17f" : "#ff765d", 1.5);
      ctx.fillStyle = recovering ? "#ffd39c" : "#ff9b78";
      ctx.font = "700 9px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(recovering ? "REFORMING" : "GAP", plat.x + plat.w / 2, plat.y - 5);
      ctx.restore();
      continue;
    }

    // Base obsidian body
    const bodyGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.h);
    bodyGrad.addColorStop(
      0,
      calderaTheme ? "#35243e" : coreTheme ? "#3b2523" : "#232838"
    );
    bodyGrad.addColorStop(
      0.28,
      calderaTheme ? "#1e1728" : coreTheme ? "#211719" : "#161924"
    );
    bodyGrad.addColorStop(
      1,
      calderaTheme ? "#100d19" : coreTheme ? "#100e12" : "#0d0f17"
    );

    ctx.fillStyle = bodyGrad;
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    // Glossy volcanic glass top edge
    ctx.fillStyle = calderaTheme ? "#b97788" : coreTheme ? "#d4875a" : "#566385";
    ctx.fillRect(plat.x, plat.y, plat.w, 3);

    // Specular diagonal glass facets
    ctx.fillStyle = calderaTheme
      ? "rgba(242, 151, 167, 0.16)"
      : coreTheme
        ? "rgba(255, 181, 119, 0.14)"
        : "rgba(136, 156, 204, 0.14)";
    for (let fx = plat.x + 16; fx < plat.x + plat.w - 28; fx += 54) {
      ctx.beginPath();
      ctx.moveTo(fx, plat.y + 3);
      ctx.lineTo(fx + 22, plat.y + 3);
      ctx.lineTo(fx + 10, plat.y + Math.min(plat.h - 4, 18));
      ctx.lineTo(fx - 8, plat.y + Math.min(plat.h - 4, 18));
      ctx.closePath();
      ctx.fill();
    }

    // Subtle warm under-rim reflection from embers
    ctx.fillStyle = calderaTheme
      ? "rgba(255, 87, 67, 0.22)"
      : coreTheme
        ? "rgba(255, 127, 55, 0.26)"
        : "rgba(255, 102, 40, 0.18)";
    ctx.fillRect(plat.x + 2, plat.y + plat.h - 2, plat.w - 4, 2);

    if (plat.fragile) {
      if (plat.fragileState === "warning") {
        const pulse = 0.65 + 0.35 * Math.sin(gameState.elapsedTime * 18);
        ctx.fillStyle = `rgba(255, 119, 78, ${pulse})`;
        ctx.fillRect(plat.x, plat.y, plat.w, 3);
        drawFragileCracks(plat, `rgba(255, 136, 91, ${pulse})`, 1.8);
        ctx.save();
        ctx.fillStyle = "#ffd19a";
        ctx.font = "700 12px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("!", plat.x + plat.w - 4, plat.y - 4);
        ctx.restore();
      } else {
        drawFragileCracks(
          plat,
          calderaTheme ? "#a7798b" : coreTheme ? "#c38b65" : "#8690aa",
          1.2
        );
      }
    }

    ctx.strokeStyle = calderaTheme ? "#110b18" : "#090b10";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
  }
}

function drawFragileCracks(platform, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(platform.x + platform.w * 0.28, platform.y + 1);
  ctx.lineTo(platform.x + platform.w * 0.38, platform.y + 6);
  ctx.lineTo(platform.x + platform.w * 0.32, platform.y + 11);
  ctx.lineTo(platform.x + platform.w * 0.43, platform.y + platform.h - 2);
  ctx.moveTo(platform.x + platform.w * 0.7, platform.y + 1);
  ctx.lineTo(platform.x + platform.w * 0.62, platform.y + 7);
  ctx.lineTo(platform.x + platform.w * 0.69, platform.y + 12);
  ctx.stroke();
  ctx.restore();
}

function drawObsidianCrystals() {
  for (const crystal of gameState.environment.crystals) {
    ctx.save();
    ctx.translate(crystal.x, crystal.y);
    ctx.rotate(crystal.tilt);
    ctx.scale(crystal.scale, crystal.scale);

    // Main shard
    ctx.fillStyle = "#1c2233";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-4, -34);
    ctx.lineTo(3, -42);
    ctx.lineTo(10, -24);
    ctx.lineTo(12, 0);
    ctx.closePath();
    ctx.fill();

    // Lit glass facet
    ctx.fillStyle = "#485678";
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(3, -42);
    ctx.lineTo(2, 0);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();

    // Secondary smaller shard
    ctx.fillStyle = "#29324a";
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(14, -22);
    ctx.lineTo(20, -14);
    ctx.lineTo(17, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

function drawParticles() {
  for (const a of gameState.environment.ash) {
    ctx.fillStyle = `rgba(180, 176, 190, ${a.alpha})`;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const e of gameState.environment.embers) {
    ctx.fillStyle = `rgba(255, 145, 56, ${e.alpha})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  const p = gameState.player;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const speedRatio = Math.abs(p.vx) / p.maxSpeed;
  const bob = p.onGround && speedRatio > 0.1
    ? Math.sin(gameState.elapsedTime * 16) * 2
    : 0;

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Subtle ground shadow when standing
  if (p.onGround) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, p.h / 2 - bob + 1, p.w * 0.55, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thermopile backpack
  const packX = p.facing === 1 ? -p.w / 2 - 4 : p.w / 2 - 4;
  ctx.fillStyle = "#2b3245";
  ctx.fillRect(packX, -8, 8, 20);
  ctx.fillStyle = "#ff7b2e";
  ctx.fillRect(packX + 2, -4, 4, 10);

  // Main suit torso
  ctx.fillStyle = "#1f2536";
  ctx.fillRect(-p.w / 2 + 2, -8, p.w - 4, 24);
  ctx.strokeStyle = "#4b5778";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-p.w / 2 + 2, -8, p.w - 4, 24);

  // Boots
  const stride = p.onGround ? Math.sin(gameState.elapsedTime * 16) * 3 * speedRatio : 2;
  ctx.fillStyle = "#12151f";
  ctx.fillRect(-9 + stride, 14, 7, 6);
  ctx.fillRect(2 - stride, 14, 7, 6);

  // Helmet
  ctx.fillStyle = "#283044";
  ctx.beginPath();
  ctx.roundRect(-11, -p.h / 2, 22, 16, 6);
  ctx.fill();
  ctx.strokeStyle = "#627199";
  ctx.stroke();

  // Glowing visor
  const visorX = p.facing === 1 ? 0 : -8;
  ctx.fillStyle = "#ff9a3c";
  ctx.fillRect(visorX, -p.h / 2 + 5, 8, 5);

  ctx.restore();
}

function drawThermopiles() {
  const level = LEVELS[gameState.currentLevelIndex];
  for (const tp of gameState.thermopiles) {
    const ratio = tp.heat / tp.maxHeat;
    const ready = tp.heat >= 35;
    const cx = tp.x + tp.w / 2;

    // Harvest flash ring
    if (tp.pulse > 0) {
      ctx.strokeStyle = `rgba(255, 200, 90, ${tp.pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, tp.y + tp.h / 2, 22 + (1 - tp.pulse) * 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle heat-gradient aura when charging
    if (ratio > 0.15) {
      const aura = ctx.createRadialGradient(
        cx,
        tp.y + tp.h / 2,
        4,
        cx,
        tp.y + tp.h / 2,
        38
      );
      aura.addColorStop(0, `rgba(255, 140, 48, ${0.28 * ratio})`);
      aura.addColorStop(1, "rgba(255, 140, 48, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(cx - 38, tp.y - 14, 76, 76);
    }

    // Obsidian base & copper fins
    ctx.fillStyle = "#181d2b";
    ctx.fillRect(tp.x, tp.y + tp.h - 10, tp.w, 10);
    ctx.fillStyle = "#b86b35";
    ctx.fillRect(tp.x + 2, tp.y + 8, tp.w - 4, 4);
    ctx.fillRect(tp.x + 2, tp.y + 20, tp.w - 4, 4);

    // Vitric glass core frame
    ctx.fillStyle = "#0e121c";
    ctx.fillRect(tp.x + 6, tp.y + 4, tp.w - 12, tp.h - 14);
    ctx.strokeStyle = ready ? "#ffb85c" : "#4b587a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tp.x + 6, tp.y + 4, tp.w - 12, tp.h - 14);

    // Glowing heat fill inside the vitric core
    const innerH = tp.h - 18;
    const fillH = innerH * ratio;
    if (fillH > 0) {
      const fillGrad = ctx.createLinearGradient(0, tp.y + tp.h - 12, 0, tp.y + 6);
      fillGrad.addColorStop(0, "#ff5b1f");
      fillGrad.addColorStop(0.6, "#ff9e38");
      fillGrad.addColorStop(1, "#ffe082");
      ctx.fillStyle = fillGrad;
      ctx.fillRect(tp.x + 8, tp.y + tp.h - 12 - fillH, tp.w - 16, fillH);
    }

    // Beginner-friendly status label
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    const target = tp.targetId
      ? gameState.targets.find((candidate) => candidate.id === tp.targetId)
      : null;
    const sequenceTarget = getCurrentObjectiveTarget();
    const targetDoor =
      target && (level.id === 4 || level.id === 5) && target.requiresAuxiliaryDoor
        ? gameState.auxiliaryDoors.find(
            (door) => door.name === target.requiresAuxiliaryDoor
          )
        : null;
    if (level.id === 5) {
      const networkTag = target
        ? target.name.replace(" Network", "").charAt(0).toUpperCase()
        : "T";
      const badgeText = tp.primed
        ? `${networkTag}✓`
        : `${networkTag}+${tp.tokenYield || 65}`;
      ctx.fillStyle = "rgba(8, 10, 16, 0.9)";
      ctx.fillRect(tp.x + 2, tp.y + tp.h - 14, tp.w - 4, 11);
      ctx.fillStyle = target && target.activated
        ? "#7affc6"
        : sequenceTarget && target && target.id === sequenceTarget.id
          ? "#ffd17a"
          : "#7ce8ff";
      ctx.font = "700 8px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(badgeText, cx, tp.y + tp.h - 6, tp.w - 6);
      continue;
    }

    if (target && level.objectiveOrder) {
      if (target.activated) {
        ctx.fillStyle = "#7affc6";
        ctx.fillText("COMPLETE", cx, tp.y - 6);
      } else if (sequenceTarget && target.id !== sequenceTarget.id) {
        ctx.fillStyle = "#ff806d";
        ctx.fillText(
          `${sequenceTarget.name.replace(" Conduit", "").toUpperCase()} FIRST`,
          cx,
          tp.y - 6
        );
      } else if (
        (level.id === 4 || level.id === 5) &&
        targetDoor &&
        targetDoor.openProgress < 1
      ) {
        ctx.fillStyle = "#ffb85c";
        ctx.fillText("OPEN GATE", cx, tp.y - 6);
      } else if (target.windowCycle && !target.windowOpen) {
        ctx.fillStyle = "#b4d7e8";
        ctx.fillText(`COOL ${Math.ceil(target.windowTime)}s`, cx, tp.y - 6);
      } else if ((level.id === 4 || level.id === 5) && tp.requiresToken && !tp.primed) {
        ctx.fillStyle = "#7ce8ff";
        ctx.fillText(
          `${target.id[0].toUpperCase()} +${tp.tokenYield || 65}`,
          cx,
          tp.y - 6
        );
      } else if ((level.id === 4 || level.id === 5) && tp.requiresToken) {
        ctx.fillStyle = "#7affc6";
        ctx.fillText(`${target.id[0].toUpperCase()} FUELED`, cx, tp.y - 6);
      } else if (ready) {
        ctx.fillStyle = "#ffd17a";
        ctx.fillText("READY", cx, tp.y - 6);
      } else {
        ctx.fillStyle = "#8c96ad";
        ctx.fillText(`${Math.floor(tp.heat)}%`, cx, tp.y - 6);
      }
    } else if (tp.requiresToken && !tp.primed) {
      ctx.fillStyle = "#7ce8ff";
      ctx.fillText(
        gameState.currentLevelIndex === 3 && target
          ? `${target.id[0].toUpperCase()} +${tp.tokenYield || 65}`
          : `FUEL +${tp.tokenYield || 65}`,
        cx,
        tp.y - 6
      );
    } else if (tp.requiresToken) {
      ctx.fillStyle = "#7affc6";
      const networkTag =
        gameState.currentLevelIndex === 3 && target
          ? `${target.id[0].toUpperCase()} FUELED`
          : "FUELED";
      ctx.fillText(networkTag, cx, tp.y - 6);
    } else if (ready) {
      ctx.fillStyle = "#ffd17a";
      ctx.fillText("READY", cx, tp.y - 6);
    } else {
      ctx.fillStyle = "#8c96ad";
      ctx.fillText(`${Math.floor(tp.heat)}%`, cx, tp.y - 6);
    }
  }
}

function drawCoolingEmbers() {
  for (const ce of gameState.coolingEmbers) {
    const timingTarget = ce.targetId
      ? gameState.targets.find((target) => target.id === ce.targetId)
      : null;
    const heatAvailable =
      !timingTarget || timingTarget.activated || timingTarget.windowOpen;
    const pulse = 0.75 + 0.25 * Math.sin(gameState.elapsedTime * 2.6 + ce.phase);
    const glow = ctx.createRadialGradient(
      ce.x,
      ce.y,
      2,
      ce.x,
      ce.y,
      ce.radius * 2.6
    );
    glow.addColorStop(
      0,
      timingTarget
        ? heatAvailable
          ? `rgba(255, 130, 48, ${0.55 * pulse})`
          : `rgba(130, 175, 198, ${0.42 * pulse})`
        : `rgba(255, 130, 48, ${0.55 * pulse})`
    );
    glow.addColorStop(
      1,
      timingTarget && !heatAvailable
        ? "rgba(80, 120, 145, 0)"
        : "rgba(255, 80, 20, 0)"
    );
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ce.x, ce.y, ce.radius * 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = timingTarget && !heatAvailable ? "#1c2a35" : "#3a1b19";
    ctx.beginPath();
    ctx.ellipse(ce.x, ce.y + 3, ce.radius, ce.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      timingTarget && !heatAvailable
        ? `rgba(155, 195, 216, ${0.55 * pulse})`
        : `rgba(255, 155, 64, ${0.85 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(ce.x, ce.y + 2, ce.radius * 0.6, ce.radius * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    if (
      timingTarget &&
      ce.windowIndicator &&
      gameState.currentLevelIndex !== 4
    ) {
      const networkTag = timingTarget.name
        .replace(" Network", "")
        .replace(" Conduit", "")
        .toUpperCase();
      const status = timingTarget.activated
        ? `${networkTag} POWERED`
        : `${networkTag} ${heatAvailable ? "HEAT" : "COOL"} ${Math.ceil(timingTarget.windowTime)}s`;
      ctx.fillStyle = timingTarget.activated
        ? "#7affc6"
        : heatAvailable
          ? "#ffd17a"
          : "#b4d7e8";
      ctx.font = "700 9px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(status, ce.x, ce.y - ce.radius - 7);
    }
  }
}

function drawEnergyTokens() {
  for (const tok of gameState.energyTokens) {
    if (!tok.active) continue;

    const bobY = tok.y + Math.sin(gameState.elapsedTime * 3.5 + tok.phase) * 4;
    const glow = ctx.createRadialGradient(tok.x, bobY, 2, tok.x, bobY, 18);
    glow.addColorStop(0, "rgba(110, 235, 255, 0.55)");
    glow.addColorStop(1, "rgba(110, 235, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tok.x, bobY, 18, 0, Math.PI * 2);
    ctx.fill();

    // Diamond-shaped vitric energy token
    ctx.fillStyle = "#7ce8ff";
    ctx.beginPath();
    ctx.moveTo(tok.x, bobY - tok.r);
    ctx.lineTo(tok.x + tok.r * 0.8, bobY);
    ctx.lineTo(tok.x, bobY + tok.r);
    ctx.lineTo(tok.x - tok.r * 0.8, bobY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#e0fbff";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function drawHarvestEffects() {
  for (const fx of gameState.harvestEffects) {
    const alpha = Math.max(0, fx.life / fx.maxLife);
    const rgb = fx.color || "255, 196, 84";
    ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const isLevelFive = gameState.currentLevelIndex === 4;
  ctx.font = isLevelFive
    ? "700 12px system-ui, -apple-system, sans-serif"
    : "700 14px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  for (const ft of gameState.floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    const rgb = ft.color || "255, 224, 130";
    ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
    if (isLevelFive) {
      ctx.fillText(ft.text, ft.x, ft.y, 180);
    } else {
      ctx.fillText(ft.text, ft.x, ft.y);
    }
  }
}

function drawDoor() {
  const door = gameState.door;
  const cx = door.x + door.w / 2;
  const progress = Math.min(1, gameState.thermalEnergy / door.requiredEnergy);
  const level = LEVELS[gameState.currentLevelIndex];

  // Outer obsidian-steel frame
  ctx.fillStyle = "#181c28";
  ctx.fillRect(door.x - 4, door.y - 6, door.w + 8, door.h + 6);
  ctx.strokeStyle = door.open ? "#6ef5b8" : "#454f6b";
  ctx.lineWidth = 2;
  ctx.strokeRect(door.x - 4, door.y - 6, door.w + 8, door.h + 6);

  // Inner portal / doorway
  if (door.open) {
    const portalGrad = ctx.createLinearGradient(0, door.y, 0, door.y + door.h);
    portalGrad.addColorStop(0, "#7affc6");
    portalGrad.addColorStop(1, "#229e74");
    ctx.fillStyle = portalGrad;
    ctx.fillRect(door.x + 2, door.y + 2, door.w - 4, door.h - 2);
  } else {
    ctx.fillStyle = "#0e1118";
    ctx.fillRect(door.x + 2, door.y + 2, door.w - 4, door.h - 2);
  }

  // Sliding blast gate
  const gateH = (door.h - 4) * (1 - door.openProgress);
  if (gateH > 1) {
    ctx.fillStyle = "#262c3d";
    ctx.fillRect(door.x + 3, door.y + 2, door.w - 6, gateH);
    ctx.strokeStyle = "#3a435c";
    ctx.lineWidth = 1;
    ctx.strokeRect(door.x + 3, door.y + 2, door.w - 6, gateH);
  }

  // Power bar above door
  ctx.fillStyle = "#0b0d14";
  ctx.fillRect(door.x, door.y - 16, door.w, 6);
  ctx.fillStyle = door.open ? "#6ef5b8" : "#ff9e38";
  ctx.fillRect(door.x, door.y - 16, door.w * progress, 6);

  ctx.font = "700 11px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = door.open ? "#7affc6" : "#b4bdd4";
  const nearDoor = door.auxiliary && isPlayerNearDoor(door);
  const currentTarget = getCurrentObjectiveTarget();
  const requiredObjectiveDoor =
    currentTarget && currentTarget.requiresAuxiliaryDoor
      ? gameState.auxiliaryDoors.find(
          (auxiliaryDoor) =>
            auxiliaryDoor.name === currentTarget.requiresAuxiliaryDoor
        )
      : null;
  const activatedTargetCount = gameState.targets.filter(
    (target) => target.activated
  ).length;
  const poweredAuxiliaryDoorCount = gameState.auxiliaryDoors.filter(
    (auxiliaryDoor) => auxiliaryDoor.openProgress >= 1
  ).length;
  let doorLabel;
  if (door.open) {
    if (door.auxiliary) {
      doorLabel = nearDoor
        ? door.openProgress >= 1
          ? "PRESS E TO EXIT"
          : "AUX DOOR OPENING"
        : "AUX DOOR POWERED";
    } else {
      doorLabel = "EXIT OPEN";
    }
  } else if (level.id === 4 && door.auxiliary) {
    if (currentTarget) {
      doorLabel =
        requiredObjectiveDoor && requiredObjectiveDoor.openProgress < 1
          ? `OPEN ${requiredObjectiveDoor.name.toUpperCase()}`
          : `ACTIVATE ${currentTarget.name.replace(" Network", "").toUpperCase()}`;
    } else if (
      gameState.auxiliaryDoors.some(
        (auxiliaryDoor) => auxiliaryDoor.openProgress < 1
      )
    ) {
      doorLabel = `OPEN GATES ${poweredAuxiliaryDoorCount}/${gameState.auxiliaryDoors.length}`;
    } else if (gameState.targets.some((target) => !target.activated)) {
      doorLabel = `ACTIVATE NETWORKS ${activatedTargetCount}/${gameState.targets.length}`;
    } else {
      doorLabel = `${gameState.thermalEnergy}/${door.requiredEnergy}`;
    }
  } else if (level.id === 5) {
    const requiredDoor =
      currentTarget && currentTarget.requiresAuxiliaryDoor
        ? gameState.auxiliaryDoors.find(
            (auxiliaryDoor) =>
              auxiliaryDoor.name === currentTarget.requiresAuxiliaryDoor
          )
        : null;
    if (requiredDoor && requiredDoor.openProgress < 1) {
      doorLabel = `OPEN ${requiredDoor.name.toUpperCase()}`;
    } else if (
      currentTarget &&
      currentTarget.windowCycle &&
      !currentTarget.windowOpen
    ) {
      doorLabel = `WAIT ${Math.ceil(currentTarget.windowTime)}s`;
    } else if (currentTarget) {
      doorLabel = `ACTIVATE ${currentTarget.name.toUpperCase()}`;
    } else if (
      gameState.auxiliaryDoors.some(
        (auxiliaryDoor) => auxiliaryDoor.openProgress < 1
      )
    ) {
      const poweredCount = gameState.auxiliaryDoors.filter(
        (auxiliaryDoor) => auxiliaryDoor.openProgress >= 1
      ).length;
      doorLabel = `OPEN GATES ${poweredCount}/${gameState.auxiliaryDoors.length}`;
    } else if (gameState.thermalEnergy < door.requiredEnergy) {
      doorLabel = `HEAT ${Math.min(gameState.thermalEnergy, door.requiredEnergy)}/${door.requiredEnergy}`;
    } else {
      doorLabel = "AUX EXIT READY";
    }
  } else if (door.auxiliary && gameState.thermalEnergy >= door.requiredEnergy) {
    if (
      gameState.auxiliaryDoors.some(
        (auxiliaryDoor) => auxiliaryDoor.openProgress < 1
      )
    ) {
      doorLabel = `OPEN AUX DOORS ${poweredAuxiliaryDoorCount}/${gameState.auxiliaryDoors.length}`;
    } else if (gameState.targets.some((target) => !target.activated)) {
      doorLabel = "CHARGE BOTH TARGETS";
    } else {
      doorLabel = "EXIT POWERING";
    }
  } else {
    doorLabel = `${Math.min(gameState.thermalEnergy, door.requiredEnergy)}/${door.requiredEnergy}`;
  }
  if (level.id !== 5) {
    ctx.fillText(doorLabel, cx, door.y - 22);
  }
}

function drawAuxiliaryDoors() {
  for (let index = 0; index < gameState.auxiliaryDoors.length; index += 1) {
    const door = gameState.auxiliaryDoors[index];
    const cx = door.x + door.w / 2;
    const previousDoor = door.requiresPreviousDoor
      ? gameState.auxiliaryDoors[index - 1]
      : null;
    const waitingForPreviousDoor =
      previousDoor && previousDoor.openProgress < 1;
    const requiredNetwork = door.requiresNetworkId
      ? gameState.targets.find((target) => target.id === door.requiresNetworkId)
      : null;
    const waitingForNetwork = requiredNetwork && !requiredNetwork.activated;
    const progress = waitingForPreviousDoor || waitingForNetwork
      ? 0
      : Math.min(1, gameState.thermalEnergy / door.requiredEnergy);
    ctx.fillStyle = "#181c28";
    ctx.fillRect(door.x - 3, door.y - 4, door.w + 6, door.h + 4);
    ctx.strokeStyle = door.open ? "#6ef5b8" : "#59637b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(door.x - 3, door.y - 4, door.w + 6, door.h + 4);

    ctx.fillStyle = "#0e1118";
    ctx.fillRect(door.x + 2, door.y + 2, door.w - 4, door.h - 2);
    const gateH = (door.h - 4) * (1 - door.openProgress);
    if (gateH > 1) {
      ctx.fillStyle = "#262c3d";
      ctx.fillRect(door.x + 3, door.y + 2, door.w - 6, gateH);
      ctx.strokeStyle = "#3a435c";
      ctx.strokeRect(door.x + 3, door.y + 2, door.w - 6, gateH);
    }

    ctx.fillStyle = "#0b0d14";
    ctx.fillRect(door.x, door.y - 14, door.w, 5);
    ctx.fillStyle = door.open
      ? "#6ef5b8"
      : waitingForPreviousDoor || waitingForNetwork
        ? "#59637b"
        : "#ff9e38";
    ctx.fillRect(door.x, door.y - 14, door.w * progress, 5);

    const currentObjective = getCurrentObjectiveTarget();
    let status;
    if (door.openProgress >= 1) {
      status = `${door.name.toUpperCase()} POWERED`;
    } else if (door.open) {
      status = `${door.name.toUpperCase()} OPENING`;
    } else if (waitingForPreviousDoor) {
      status = `WAIT: ${previousDoor.name.toUpperCase()}`;
    } else if (waitingForNetwork) {
      const objectiveName = (currentObjective || requiredNetwork).name
        .replace(" Network", "")
        .toUpperCase();
      status = `WAIT: ${objectiveName}`;
    } else if (isPlayerNearDoor(door)) {
      status = gameState.thermalEnergy >= door.requiredEnergy
        ? "PRESS E TO OPEN"
        : `NEED ${door.requiredEnergy} HEAT`;
    } else {
      status = `${door.name.toUpperCase()} READY`;
    }
    ctx.fillStyle = door.open
      ? "#7affc6"
      : waitingForPreviousDoor || waitingForNetwork
        ? "#ff806d"
        : "#d9e0f0";
    ctx.font = "700 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    if (gameState.currentLevelIndex !== 4) {
      ctx.fillText(status, cx, door.y - 19);
    }
  }
}

function drawUiButton(id, label, x, y, width, height, primary = false, disabled = false) {
  const pointer = gameState.input.pointer;
  const hovered =
    !disabled &&
    pointer.x >= x &&
    pointer.x <= x + width &&
    pointer.y >= y &&
    pointer.y <= y + height;
  if (!disabled) {
    gameState.uiButtons.push({ id, x, y, width, height, disabled });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + width - 8, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + 8);
  ctx.lineTo(x + width, y + height - 8);
  ctx.quadraticCurveTo(x + width, y + height, x + width - 8, y + height);
  ctx.lineTo(x + 8, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - 8);
  ctx.lineTo(x, y + 8);
  ctx.quadraticCurveTo(x, y, x + 8, y);
  ctx.closePath();
  ctx.fillStyle = disabled
    ? "rgba(35, 38, 48, 0.88)"
    : primary
      ? hovered
        ? "#ffd078"
        : "#d77a34"
      : hovered
        ? "#30384a"
        : "#202635";
  ctx.fill();
  ctx.strokeStyle = disabled
    ? "#464a55"
    : primary
      ? "#ffc46b"
      : hovered
        ? "#93a5c5"
        : "#515c73";
  ctx.lineWidth = hovered ? 2 : 1;
  ctx.stroke();
  ctx.fillStyle = disabled ? "#858b99" : primary ? "#21150f" : "#eef1f7";
  const fontSize = Math.max(10, Math.min(14, width / Math.max(8, label.length * 0.72)));
  ctx.font = `700 ${Math.round(fontSize * gameState.uiScale)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + width / 2, y + height / 2 + 1, width - 12);
  ctx.restore();
}

function drawMenuPanel(x, y, width, height) {
  ctx.fillStyle = "rgba(12, 14, 22, 0.94)";
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(255, 158, 56, 0.78)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, height);
}

function uiFontSize(size) {
  return Math.round(size * gameState.uiScale);
}

function drawWrappedText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  let line = "";
  let lineY = y;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = candidate;
    }
  }
  if (line) ctx.fillText(line, x, lineY);
}

function drawSoundToggle(x = 770, y = 22) {
  drawUiButton(
    "sound",
    gameState.soundEnabled ? "SOUND ON" : "SOUND OFF",
    x,
    y,
    108,
    34,
    false
  );
}

function drawTitleScreen() {
  ctx.fillStyle = "rgba(5, 7, 12, 0.78)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawMenuPanel(180, 78, 540, 384);
  drawSoundToggle();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffb85c";
  ctx.font = `700 ${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("G0637  /  VOLCANIC QUARRY SERIES", CANVAS_WIDTH / 2, 132);
  ctx.fillStyle = "#fff0ce";
  ctx.font = `800 ${uiFontSize(36)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("OBSIDIAN THERMOPILE", CANVAS_WIDTH / 2, 183, 500);
  ctx.fillStyle = "#c5cada";
  ctx.font = `${uiFontSize(15)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("Harvest heat. Route the energy. Reach the exit.", CANVAS_WIDTH / 2, 216);
  ctx.fillStyle = "#ffb85c";
  ctx.font = `600 ${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    `${gameState.unlockedLevel} of 5 quarries unlocked`,
    CANVAS_WIDTH / 2,
    250
  );

  drawUiButton("start", "BEGIN QUARRY", 300, 278, 300, 48, true);
  drawUiButton("show-levels", "LEVEL SELECT", 330, 338, 240, 42);
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("Move: WASD / arrows    Jump: Space    Interact: E", CANVAS_WIDTH / 2, 422);
  ctx.font = `${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("P / Esc pause  ·  M sound  ·  R restart  ·  L levels  ·  1–5 quick select", CANVAS_WIDTH / 2, 442);
}

function drawLevelSelectScreen() {
  ctx.fillStyle = "rgba(5, 7, 12, 0.82)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawMenuPanel(28, 72, 844, 396);
  drawSoundToggle();

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff0ce";
  ctx.font = `800 ${uiFontSize(27)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("CHOOSE YOUR QUARRY", CANVAS_WIDTH / 2, 119);
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("Select an unlocked level, then launch the run.", CANVAS_WIDTH / 2, 141);

  const cardWidth = 150;
  const cardHeight = 188;
  const gap = 17;
  const startX = (CANVAS_WIDTH - (cardWidth * LEVELS.length + gap * (LEVELS.length - 1))) / 2;
  const cardY = 162;
  LEVELS.forEach((level, index) => {
    const x = startX + index * (cardWidth + gap);
    const unlocked = level.id <= gameState.unlockedLevel;
    const selected = index === gameState.selectionIndex;
    const hovered =
      gameState.input.pointer.x >= x &&
      gameState.input.pointer.x <= x + cardWidth &&
      gameState.input.pointer.y >= cardY &&
      gameState.input.pointer.y <= cardY + cardHeight;
    if (unlocked) {
      gameState.uiButtons.push({
        id: `select-level:${index}`,
        x,
        y: cardY,
        width: cardWidth,
        height: cardHeight,
      });
    }

    ctx.fillStyle = unlocked ? "rgba(28, 32, 44, 0.96)" : "rgba(19, 21, 29, 0.92)";
    ctx.fillRect(x, cardY, cardWidth, cardHeight);
    ctx.strokeStyle = selected
      ? "#ffc46b"
      : unlocked
        ? hovered
          ? "#a4b4d2"
          : "#515c73"
        : "#353945";
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(x, cardY, cardWidth, cardHeight);

    ctx.textAlign = "center";
    ctx.fillStyle = unlocked ? "#ffb85c" : "#777e8d";
    ctx.font = `700 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(unlocked ? `LEVEL 0${level.id}` : "LOCKED", x + cardWidth / 2, cardY + 22);
    ctx.fillStyle = unlocked ? "#f0f2f7" : "#858b99";
    ctx.font = `700 ${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
    drawWrappedText(level.name, x + cardWidth / 2, cardY + 47, cardWidth - 18, 16);
    ctx.fillStyle = unlocked ? "#aeb7ca" : "#6e7480";
    ctx.font = `${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
    drawWrappedText(level.objective, x + cardWidth / 2, cardY + 91, cardWidth - 18, 15);
    if (selected) {
      ctx.fillStyle = "#ffc46b";
      ctx.font = `700 ${uiFontSize(9)}px system-ui, -apple-system, sans-serif`;
      ctx.fillText("SELECTED", x + cardWidth / 2, cardY + cardHeight - 14);
    }
  });

  drawUiButton("back-title", "BACK", 286, 382, 130, 42);
  drawUiButton(
    "launch-selected",
    "START LEVEL",
    484,
    382,
    160,
    42,
    true,
    gameState.selectionIndex >= gameState.unlockedLevel
  );
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("Arrow keys to choose  ·  Enter to start  ·  Esc to return", CANVAS_WIDTH / 2, 449);
}

function drawPauseScreen() {
  ctx.fillStyle = "rgba(5, 7, 12, 0.78)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawMenuPanel(240, 118, 420, 304);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff0ce";
  ctx.font = `800 ${uiFontSize(30)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("PAUSED", CANVAS_WIDTH / 2, 174);
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(13)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("The quarry is holding its breath.", CANVAS_WIDTH / 2, 201);

  drawUiButton("resume", "RESUME", 286, 230, 150, 42, true);
  drawUiButton("restart", "RESTART LEVEL", 464, 230, 150, 42);
  drawUiButton("show-levels", "LEVEL SELECT", 286, 284, 150, 42);
  drawUiButton("title", "TITLE SCREEN", 464, 284, 150, 42);
  drawUiButton("sound", gameState.soundEnabled ? "SOUND ON" : "SOUND OFF", 365, 344, 170, 38);
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("P / Esc resumes  ·  R restarts", CANVAS_WIDTH / 2, 402);
}

function drawFinalCompletionAnimation() {
  const time = gameState.completionAnimationTime;
  const centerX = CANVAS_WIDTH / 2;
  const centerY = CANVAS_HEIGHT * 0.56;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  const flash = Math.max(0, 0.55 - time * 0.7);
  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 139, 54, ${flash})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  const glowRadius = 150 + Math.min(time, 2.5) * 92 + pulse * 18;
  const coreGlow = ctx.createRadialGradient(
    centerX,
    centerY,
    12,
    centerX,
    centerY,
    glowRadius
  );
  coreGlow.addColorStop(0, `rgba(255, 235, 159, ${0.58 + pulse * 0.2})`);
  coreGlow.addColorStop(0.25, `rgba(255, 115, 43, ${0.38 - pulse * 0.08})`);
  coreGlow.addColorStop(1, "rgba(255, 74, 26, 0)");
  ctx.fillStyle = coreGlow;
  ctx.fillRect(
    centerX - glowRadius,
    centerY - glowRadius,
    glowRadius * 2,
    glowRadius * 2
  );

  ctx.save();
  for (let ray = 0; ray < 18; ray += 1) {
    const angle = (ray / 18) * Math.PI * 2 + time * 0.12;
    const reach = 235 + Math.sin(time * 2.8 + ray * 1.7) * 70;
    ctx.strokeStyle = `rgba(255, ${170 + (ray % 3) * 22}, 76, ${0.16 + pulse * 0.2})`;
    ctx.lineWidth = 1 + pulse * 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX + Math.cos(angle) * 32, centerY + Math.sin(angle) * 24);
    ctx.lineTo(centerX + Math.cos(angle) * reach, centerY + Math.sin(angle) * reach * 0.58);
    ctx.stroke();
  }

  for (let ring = 0; ring < 4; ring += 1) {
    const travel = (time * 210 + ring * 125) % 500;
    const alpha = (1 - travel / 500) * 0.78;
    ctx.strokeStyle = `rgba(255, ${150 + ring * 20}, 75, ${alpha})`;
    ctx.lineWidth = 2 + (1 - travel / 500) * 2.5;
    ctx.beginPath();
    ctx.ellipse(
      centerX,
      centerY,
      24 + travel,
      14 + travel * 0.48,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  for (let shard = 0; shard < 24; shard += 1) {
    const distance = (time * 155 + shard * 41) % 430;
    const angle = (shard / 24) * Math.PI * 2 + time * 0.18;
    const x = centerX + Math.cos(angle) * distance;
    const y = centerY + Math.sin(angle) * distance * 0.58;
    const alpha = (1 - distance / 430) * 0.82;
    const size = 2 + (shard % 4) * 0.7;
    ctx.fillStyle = `rgba(255, ${170 + (shard % 3) * 25}, 92, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(x, y - size * 2);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size * 2);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.lineWidth = 2;
  for (let column = 0; column < 7; column += 1) {
    const travel = (time * 185 + column * 71) % 420;
    const x = 70 + column * 126;
    const alpha = Math.sin((travel / 420) * Math.PI) * 0.44;
    ctx.strokeStyle = `rgba(255, 137, 54, ${alpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, CANVAS_HEIGHT - travel);
    ctx.lineTo(x + Math.sin(time * 2 + column) * 9, CANVAS_HEIGHT - travel - 54);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLevelCompleteScreen() {
  const level = LEVELS[gameState.currentLevelIndex];
  const hasNext = gameState.currentLevelIndex + 1 < LEVELS.length;
  const finalLevel = level.id === 5;
  const pulse = 0.5 + 0.5 * Math.sin(gameState.completionAnimationTime * 4.2);

  ctx.save();
  ctx.fillStyle = finalLevel ? "rgba(8, 10, 16, 0.74)" : "rgba(8, 10, 16, 0.82)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (finalLevel) {
    drawFinalCompletionAnimation();
  }
  drawSoundToggle();

  const boxW = 540;
  const boxH = 280;
  const bx = (CANVAS_WIDTH - boxW) / 2;
  const by = (CANVAS_HEIGHT - boxH) / 2;

  ctx.fillStyle = finalLevel ? "rgba(30, 18, 19, 0.86)" : "#151926";
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = finalLevel
    ? `rgba(255, ${150 + pulse * 75}, 82, ${0.72 + pulse * 0.28})`
    : "#6ef5b8";
  ctx.lineWidth = finalLevel ? 2 + pulse * 1.5 : 2;
  if (finalLevel) {
    ctx.shadowColor = "#ff7836";
    ctx.shadowBlur = 12 + pulse * 12;
  }
  ctx.strokeRect(bx, by, boxW, boxH);
  ctx.shadowBlur = 0;

  ctx.textAlign = "center";
  ctx.fillStyle = finalLevel ? "#ffe082" : "#7affc6";
  ctx.font = finalLevel
    ? `800 ${uiFontSize(26 + pulse * 4)}px system-ui, -apple-system, sans-serif`
    : `700 ${uiFontSize(25)}px system-ui, -apple-system, sans-serif`;
  if (finalLevel) {
    ctx.shadowColor = "#ff9d45";
    ctx.shadowBlur = 10 + pulse * 8;
  }
  ctx.fillText(
    hasNext ? `LEVEL ${level.id}: ${level.name.toUpperCase()} COMPLETE` : "ALL 5 LEVELS COMPLETE!",
    CANVAS_WIDTH / 2,
    by + 48,
    boxW - 20
  );
  ctx.shadowBlur = 0;

  if (finalLevel) {
    ctx.fillStyle = pulse > 0.45 ? "#ffb85c" : "#ffd98e";
    ctx.font = `700 ${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      gameState.completionAnimationTime < 1.6
        ? "CORE SURGE: ALL NETWORKS SYNCHRONIZED"
        : "FINAL AUXILIARY EXIT ACTIVATED",
      CANVAS_WIDTH / 2,
      by + 72
    );
  }

  ctx.fillStyle = "#d9e0f0";
  ctx.font = `${uiFontSize(15)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    `Thermal Energy Harvested: ${gameState.thermalEnergy}`,
    CANVAS_WIDTH / 2,
    by + 100
  );
  ctx.fillText(
    finalLevel
      ? `Tokens Allocated: ${level.tokenStock - gameState.tokenCount}/${level.tokenStock}  |  Time: ${gameState.elapsedTime.toFixed(1)}s`
      : `Tokens Held: ${gameState.tokenCount}  |  Time: ${gameState.elapsedTime.toFixed(1)}s`,
    CANVAS_WIDTH / 2,
    by + 128
  );

  if (gameState.targets.length > 0) {
    ctx.font = finalLevel
      ? `700 ${uiFontSize(11)}px system-ui, -apple-system, sans-serif`
      : `600 ${uiFontSize(13)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      gameState.targets
        .map((target) =>
          finalLevel
            ? `${target.name.replace(" Network", "").toUpperCase()}: POWERED`
            : `${target.name}: COMPLETE`
        )
        .join("  |  "),
      CANVAS_WIDTH / 2,
      by + 157
    );
  }

  if (gameState.auxiliaryDoors.length > 0) {
    const poweredGates = gameState.auxiliaryDoors.filter(
      (door) => door.openProgress >= 1
    ).length;
    ctx.fillStyle = "#7affc6";
    ctx.font = `600 ${uiFontSize(13)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      `Auxiliary Gates: ${poweredGates}/${gameState.auxiliaryDoors.length} POWERED`,
      CANVAS_WIDTH / 2,
      by + 181
    );
  }

  const buttonY = by + 211;
  if (hasNext) {
    drawUiButton("next-level", "NEXT LEVEL", bx + 34, buttonY, 145, 38, true);
    drawUiButton("replay", "REPLAY", bx + 197, buttonY, 145, 38);
    drawUiButton("show-levels", "LEVELS", bx + 360, buttonY, 145, 38);
  } else {
    drawUiButton("replay", "PLAY AGAIN", bx + 96, buttonY, 160, 38, true);
    drawUiButton("show-levels", "LEVEL SELECT", bx + 284, buttonY, 160, 38);
  }
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("Enter: next level  ·  R: replay  ·  L: level select", CANVAS_WIDTH / 2, by + 266);
  ctx.restore();
}

function drawLevelFailedScreen() {
  const level = LEVELS[gameState.currentLevelIndex];
  const boxW = 500;
  const boxH = 286;
  const bx = (CANVAS_WIDTH - boxW) / 2;
  const by = (CANVAS_HEIGHT - boxH) / 2;
  const currentTarget = getCurrentObjectiveTarget();
  const objectiveStatus = gameState.targets
    .map(
      (target) =>
        `${target.name.replace(" Network", "")}: ${target.activated ? "POWERED" : "INCOMPLETE"}`
    )
    .join("  |  ");
  const poweredGates = gameState.auxiliaryDoors.filter(
    (door) => door.openProgress >= 1
  ).length;

  ctx.save();
  ctx.fillStyle = "rgba(8, 10, 16, 0.86)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawSoundToggle();
  drawMenuPanel(bx, by, boxW, boxH);
  ctx.strokeStyle = "#ff806d";
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, boxW, boxH);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ff806d";
  ctx.font = `800 ${uiFontSize(28)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("GAME OVER", CANVAS_WIDTH / 2, by + 46);
  ctx.fillStyle = "#d9e0f0";
  ctx.font = `600 ${uiFontSize(15)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    `TIME EXPIRED  ·  LEVEL ${level.id}: ${level.name.toUpperCase()}`,
    CANVAS_WIDTH / 2,
    by + 75
  );
  ctx.font = `${uiFontSize(14)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    `Heat: ${gameState.thermalEnergy}/${gameState.door.requiredEnergy}  |  Tokens held: ${gameState.tokenCount}`,
    CANVAS_WIDTH / 2,
    by + 108
  );
  ctx.font = `${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(objectiveStatus, CANVAS_WIDTH / 2, by + 142, boxW - 28);
  ctx.fillText(
    `Auxiliary gates: ${poweredGates}/${gameState.auxiliaryDoors.length} powered`,
    CANVAS_WIDTH / 2,
    by + 169
  );
  ctx.fillText(
    currentTarget
      ? `Next objective: ${currentTarget.name}`
      : "Power both auxiliary gates, then reach the exit",
    CANVAS_WIDTH / 2,
    by + 194
  );
  drawUiButton("replay", "RETRY LEVEL", bx + 105, by + 218, 145, 38, true);
  drawUiButton("show-levels", "LEVEL SELECT", bx + 250, by + 218, 145, 38);
  ctx.fillStyle = "#aeb7ca";
  ctx.font = `${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("R / Enter: retry  ·  L: level select", CANVAS_WIDTH / 2, by + 274);
  ctx.restore();
}

function drawLevelFiveHUD() {
  const level = LEVELS[4];
  const activeTokens = gameState.energyTokens.filter((token) => token.active).length;
  const heatRatio = Math.min(1, gameState.thermalEnergy / gameState.door.requiredEnergy);
  const currentTarget = getCurrentObjectiveTarget();
  const requiredObjectiveDoor =
    currentTarget && currentTarget.requiresAuxiliaryDoor
      ? gameState.auxiliaryDoors.find(
          (door) => door.name === currentTarget.requiresAuxiliaryDoor
        )
      : null;
  const waitingForGate =
    requiredObjectiveDoor && requiredObjectiveDoor.openProgress < 1;
  const gatesPowered = gameState.auxiliaryDoors.every(
    (door) => door.openProgress >= 1
  );
  const targetsPowered = gameState.targets.every((target) => target.activated);
  const trackerX = 14;
  const trackerY = 88;
  const trackerWidth = 194;
  const trackerHeight = 182;
  const compactHud = gameState.uiScale > 1;

  ctx.save();
  ctx.fillStyle = "rgba(12, 14, 22, 0.72)";
  ctx.fillRect(14, 10, 590, 40);
  ctx.strokeStyle = "#515c73";
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 10, 590, 40);

  ctx.textAlign = "left";
  ctx.fillStyle = "#fff0ce";
  ctx.font = `700 ${compactHud ? 10 : uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    compactHud
      ? `LEVEL ${level.id} · CORE`
      : `LEVEL ${level.id}/5 · ${level.name.toUpperCase()}`,
    24,
    27
  );
  ctx.fillStyle = "#ffbd62";
  ctx.font = `700 ${compactHud ? 9 : uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    `HEAT ${gameState.thermalEnergy}/${gameState.door.requiredEnergy}`,
    compactHud ? 130 : 204,
    27
  );
  ctx.fillStyle = "#080a10";
  const heatBarX = compactHud ? 215 : 294;
  const heatBarWidth = compactHud ? 62 : 84;
  ctx.fillRect(heatBarX, 19, heatBarWidth, 8);
  ctx.fillStyle = heatRatio >= 1 ? "#7affc6" : "#ff9e38";
  ctx.fillRect(heatBarX, 19, heatBarWidth * heatRatio, 8);
  ctx.strokeStyle = "#798297";
  ctx.strokeRect(heatBarX, 19, heatBarWidth, 8);
  ctx.fillStyle = "#7ce8ff";
  ctx.font = `700 ${compactHud ? 9 : uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    `TOK ${gameState.tokenCount} HELD · ${activeTokens} LEFT`,
    compactHud ? 294 : 388,
    27
  );
  ctx.fillStyle = "#c2cada";
  ctx.textAlign = "right";
  ctx.font = `700 ${compactHud ? 9 : uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(`TIME ${formatCountdown(gameState.elapsedTime)}`, 600, 27);

  drawUiButton("pause", "PAUSE", 648, 14, 74, 34);
  drawUiButton(
    "sound",
    gameState.soundEnabled ? "SOUND ON" : "SOUND OFF",
    728,
    14,
    78,
    34
  );
  drawUiButton("restart", "RESTART", 812, 14, 74, 34);

  ctx.fillStyle = "rgba(12, 14, 22, 0.72)";
  ctx.fillRect(trackerX, trackerY, trackerWidth, trackerHeight);
  ctx.strokeStyle = "#515c73";
  ctx.strokeRect(trackerX, trackerY, trackerWidth, trackerHeight);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff0ce";
  ctx.font = `700 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("OBJECTIVES", trackerX + 10, trackerY + 17);

  gameState.targets.forEach((target, index) => {
    const y = trackerY + 37 + index * 18;
    const ratio = Math.min(1, target.current / target.required);
    const lockedBySequence =
      currentTarget &&
      !target.activated &&
      target.id !== currentTarget.id;
    const waitingForGate =
      target === currentTarget &&
      requiredObjectiveDoor &&
      requiredObjectiveDoor.openProgress < 1;
    const status = target.activated
      ? "POWERED"
      : lockedBySequence
        ? "LOCKED"
        : waitingForGate
          ? "GATE"
          : target.windowOpen
            ? `OPEN ${Math.ceil(target.windowTime)}s`
            : `COOL ${Math.ceil(target.windowTime)}s`;

    ctx.fillStyle = target.activated ? "#7affc6" : "#e6e8ef";
    ctx.font = `600 ${Math.min(uiFontSize(9), 10)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(
      `${target.name.replace(" Network", "").toUpperCase()} ${target.current}/${target.required}`,
      trackerX + 10,
      y,
      92
    );
    ctx.fillStyle = "#080a10";
    ctx.fillRect(trackerX + 99, y - 7, 28, 5);
    ctx.fillStyle = target.activated ? "#6ef5b8" : "#ff9e38";
    ctx.fillRect(trackerX + 99, y - 7, 28 * ratio, 5);
    ctx.fillStyle = target.activated
      ? "#7affc6"
      : lockedBySequence
        ? "#ff806d"
        : waitingForGate
          ? "#ffb85c"
          : target.windowOpen
            ? "#ffd17a"
            : "#b4d7e8";
    ctx.textAlign = "right";
    ctx.fillText(status, trackerX + trackerWidth - 8, y);
  });

  const stageText = currentTarget
    ? waitingForGate
      ? `STAGE ${gameState.objectiveSequenceIndex + 1}/3 · OPEN ${requiredObjectiveDoor.name.toUpperCase()}`
      : `STAGE ${gameState.objectiveSequenceIndex + 1}/3 · ${currentTarget.name.replace(" Network", "").toUpperCase()}`
    : "NETWORKS COMPLETE";
  ctx.fillStyle = currentTarget ? "#ffbd62" : "#7affc6";
  ctx.font = `700 ${Math.min(uiFontSize(9), 10)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(stageText, trackerX + 10, trackerY + 94, trackerWidth - 18);

  ctx.fillStyle = "#aeb7ca";
  ctx.font = `700 ${Math.min(uiFontSize(9), 10)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("AUXILIARY GATES", trackerX + 10, trackerY + 112);
  gameState.auxiliaryDoors.forEach((door, index) => {
    const y = trackerY + 130 + index * 17;
    const previousDoor = door.requiresPreviousDoor
      ? gameState.auxiliaryDoors[index - 1]
      : null;
    const requiredNetwork = door.requiresNetworkId
      ? gameState.targets.find((target) => target.id === door.requiresNetworkId)
      : null;
    const waitingForPrevious = previousDoor && previousDoor.openProgress < 1;
    const waitingForNetwork = requiredNetwork && !requiredNetwork.activated;
    const status = door.openProgress >= 1
      ? "POWERED"
      : door.open
        ? "OPENING"
        : waitingForPrevious
          ? "LOCKED"
          : waitingForNetwork
            ? "OBJECTIVE"
            : gameState.thermalEnergy < door.requiredEnergy
              ? `NEED ${door.requiredEnergy}`
              : isPlayerNearDoor(door)
                ? "PRESS E"
                : "READY";
    const ratio = door.open
      ? door.openProgress
      : waitingForPrevious || waitingForNetwork
        ? 0
        : Math.min(1, gameState.thermalEnergy / door.requiredEnergy);
    ctx.fillStyle = door.openProgress >= 1 ? "#7affc6" : "#d9e0f0";
    ctx.font = `600 ${Math.min(uiFontSize(9), 10)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(door.name.toUpperCase(), trackerX + 10, y);
    ctx.fillStyle = "#080a10";
    ctx.fillRect(trackerX + 100, y - 7, 26, 5);
    ctx.fillStyle = door.openProgress >= 1 ? "#6ef5b8" : "#ff9e38";
    ctx.fillRect(trackerX + 100, y - 7, 26 * ratio, 5);
    ctx.fillStyle = door.openProgress >= 1 ? "#7affc6" : "#ffbd62";
    ctx.textAlign = "right";
    ctx.fillText(status, trackerX + trackerWidth - 8, y);
  });

  let exitStatus;
  if (gameState.door.open) {
    exitStatus =
      gameState.door.openProgress >= 1 ? "AUX EXIT · PRESS E" : "AUX EXIT OPENING";
  } else if (!targetsPowered) {
    exitStatus = "EXIT · POWER ALL NETWORKS";
  } else if (!gatesPowered) {
    exitStatus = "EXIT · OPEN BOTH GATES";
  } else if (gameState.thermalEnergy < gameState.door.requiredEnergy) {
    exitStatus = `EXIT · NEED ${gameState.door.requiredEnergy} HEAT`;
  } else if (isPlayerNearDoor(gameState.door)) {
    exitStatus = "EXIT · PRESS E";
  } else {
    exitStatus = "EXIT · REACH AUX DOOR";
  }
  ctx.fillStyle = gameState.door.open ? "#7affc6" : "#ffbd62";
  ctx.font = `700 ${Math.min(uiFontSize(9), 10)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(exitStatus, trackerX + 10, trackerY + 169, trackerWidth - 18);

  ctx.fillStyle = "rgba(8, 10, 16, 0.76)";
  ctx.fillRect(14, CANVAS_HEIGHT - 25, CANVAS_WIDTH - 28, 17);
  ctx.fillStyle = "#b4bdd4";
  ctx.font = `${uiFontSize(9)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(
    "MOVE  WASD / ARROWS    JUMP  SPACE    INTERACT  E    PAUSE  P / ESC    SOUND  M    RESTART  R    LEVELS  L",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT - 13
  );
  ctx.restore();
}

function createLevelHudRow(key) {
  const row = document.createElement("div");
  row.className = "level-hud-row";
  row.dataset.key = key;

  const heading = document.createElement("div");
  heading.className = "level-hud-row-heading";
  const name = document.createElement("span");
  name.className = "level-hud-row-label";
  const status = document.createElement("span");
  status.className = "level-hud-row-status";
  heading.append(name, status);

  const track = document.createElement("div");
  track.className = "level-hud-row-track";
  const progress = document.createElement("span");
  progress.className = "level-hud-row-progress";
  track.appendChild(progress);

  row.append(heading, track);
  return row;
}

function updateLevelHudRows(list, entries) {
  const rows = list.children;
  if (
    rows.length !== entries.length ||
    entries.some((entry, index) => rows[index].dataset.key !== entry.key)
  ) {
    list.textContent = "";
    entries.forEach((entry) => list.appendChild(createLevelHudRow(entry.key)));
  }

  entries.forEach((entry, index) => {
    const row = list.children[index];
    row.querySelector(".level-hud-row-label").textContent = entry.label;
    row.querySelector(".level-hud-row-status").textContent = entry.status;
    row.querySelector(".level-hud-row-progress").style.width = `${entry.ratio * 100}%`;
    row.classList.toggle("is-complete", entry.complete);
    row.classList.toggle("is-locked", entry.locked);
    row.classList.toggle("is-warning", entry.warning);
  });
}

function updateLevelHud() {
  const level = LEVELS[gameState.currentLevelIndex];
  const visible =
    (level.id === 3 || level.id === 4) &&
    (gameState.mode === "playing" || gameState.mode === "paused");
  gameShell.classList.toggle("has-level-hud", visible);
  levelHud.hidden = !visible;
  if (!visible) return;

  const requiredHeat = Math.max(1, gameState.door.requiredEnergy);
  const activeTokens = gameState.energyTokens.filter((token) => token.active).length;
  const timeLabel = level.timeLimit
    ? gameState.door.open
      ? "EXIT READY"
      : `TIME LEFT ${formatCountdown(level.timeLimit - gameState.elapsedTime)}`
    : `TIME ${formatCountdown(gameState.elapsedTime)}`;
  levelHudTitle.textContent = `LEVEL ${level.id}/5 · ${level.name.toUpperCase()}`;
  levelHudHeatText.textContent = `HEAT ${gameState.thermalEnergy}/${gameState.door.requiredEnergy}`;
  levelHudHeatProgress.style.width = `${Math.min(1, gameState.thermalEnergy / requiredHeat) * 100}%`;
  levelHudHeatProgress.classList.toggle(
    "is-complete",
    gameState.thermalEnergy >= requiredHeat
  );
  levelHudTokens.textContent = level.tokenStock
    ? `TOKENS ${gameState.tokenCount} HELD · ${activeTokens} LEFT`
    : `TOKENS ${gameState.tokenCount} HELD`;
  levelHudTimer.textContent = timeLabel;

  const windLabel = getWindWarningLabel(level);
  levelHudWind.hidden = !windLabel;
  levelHudWind.textContent = windLabel;
  levelHudWind.classList.toggle("is-active", gameState.wind.phase === "gust");

  const pauseButton = levelHud.querySelector("#levelHudPause");
  pauseButton.textContent = gameState.mode === "paused" ? "RESUME" : "PAUSE";
  pauseButton.dataset.action = gameState.mode === "paused" ? "resume" : "pause";
  levelHud.querySelector("#levelHudSound").textContent = gameState.soundEnabled
    ? "SOUND ON"
    : "SOUND OFF";

  const objectiveOrder = level.objectiveOrder;
  const currentTarget = objectiveOrder ? getCurrentObjectiveTarget() : null;
  const requiredObjectiveDoor =
    currentTarget && currentTarget.requiresAuxiliaryDoor
      ? gameState.auxiliaryDoors.find(
          (door) => door.name === currentTarget.requiresAuxiliaryDoor
        )
      : null;
  const waitingForRequiredDoor =
    requiredObjectiveDoor && requiredObjectiveDoor.openProgress < 1;
  const objectiveEntries = gameState.targets.map((target) => {
    const lockedBySequence =
      level.id >= 4 &&
      currentTarget &&
      !target.activated &&
      target.id !== currentTarget.id;
    const waitingForGate =
      level.id >= 4 &&
      currentTarget &&
      target.id === currentTarget.id &&
      waitingForRequiredDoor;
    let status;
    if (target.activated) {
      status = level.id >= 4 ? "POWERED" : "COMPLETE";
    } else if (lockedBySequence) {
      status = "LOCKED";
    } else if (waitingForGate) {
      status = "GATE";
    } else if (target.windowCycle) {
      status = `${target.windowOpen ? "OPEN" : "CLOSED"} ${Math.ceil(target.windowTime)}s`;
    } else {
      status = target.current > 0 ? "CHARGING" : "WAITING";
    }

    return {
      key: target.id,
      label: `${target.name.replace(" Conduit", "").replace(" Network", "")} ${target.current}/${target.required}`,
      status,
      ratio: Math.min(1, target.current / target.required),
      complete: target.activated,
      locked: lockedBySequence,
      warning:
        !lockedBySequence &&
        (waitingForGate || (target.windowCycle && !target.windowOpen)),
    };
  });
  updateLevelHudRows(objectiveList, objectiveEntries);

  let stageText = "";
  let stageComplete = false;
  if (objectiveOrder) {
    const poweredGateCount = gameState.auxiliaryDoors.filter(
      (door) => door.openProgress >= 1
    ).length;
    const gatesPowered = poweredGateCount === gameState.auxiliaryDoors.length;
    stageComplete = !currentTarget && gatesPowered;
    stageText = currentTarget
      ? waitingForRequiredDoor
        ? `STAGE ${gameState.objectiveSequenceIndex + 1}/${objectiveOrder.length}: OPEN ${requiredObjectiveDoor.name.toUpperCase()}`
        : `STAGE ${gameState.objectiveSequenceIndex + 1}/${objectiveOrder.length}: ${currentTarget.name.toUpperCase()}`
      : gatesPowered
        ? "NETWORKS COMPLETE: REACH THE EXIT"
        : `NETWORKS COMPLETE: POWER GATES ${poweredGateCount}/${gameState.auxiliaryDoors.length}`;
  }
  objectiveStage.textContent = stageText;
  objectiveStage.classList.toggle("is-complete", stageComplete);

  const doors = gameState.auxiliaryDoors;
  auxiliaryDoorsPanel.hidden = doors.length === 0;
  levelHudDetails.classList.toggle("without-auxiliary-doors", doors.length === 0);
  const doorEntries = doors.map((door, index) => {
    const previousDoor = door.requiresPreviousDoor ? doors[index - 1] : null;
    const requiredNetwork = door.requiresNetworkId
      ? gameState.targets.find((target) => target.id === door.requiresNetworkId)
      : null;
    const waitingForPreviousDoor = previousDoor && previousDoor.openProgress < 1;
    const waitingForNetwork = requiredNetwork && !requiredNetwork.activated;
    const status = door.openProgress >= 1
      ? "POWERED"
      : waitingForPreviousDoor
        ? "LOCKED"
        : waitingForNetwork
          ? "OBJECTIVE"
          : gameState.thermalEnergy < door.requiredEnergy
            ? `NEED ${door.requiredEnergy}`
            : "READY: E";

    return {
      key: door.name,
      label: door.name,
      status,
      ratio:
        waitingForPreviousDoor || waitingForNetwork
          ? 0
          : Math.min(1, gameState.thermalEnergy / door.requiredEnergy),
      complete: door.openProgress >= 1,
      locked: waitingForPreviousDoor,
      warning:
        !waitingForPreviousDoor &&
        (waitingForNetwork || gameState.thermalEnergy < door.requiredEnergy),
    };
  });
  updateLevelHudRows(auxiliaryDoorsList, doorEntries);
}

function drawHUD() {
  const level = LEVELS[gameState.currentLevelIndex];
  if (level.id === 5) {
    drawLevelFiveHUD();
    return;
  }

  if (level.id === 3 || level.id === 4) return;

  const requiredHeat = Math.max(1, gameState.door.requiredEnergy);
  const heatRatio = Math.min(1, gameState.thermalEnergy / requiredHeat);
  const timeLabel = level.timeLimit
    ? gameState.door.open
      ? "EXIT READY"
      : `TIME LEFT ${formatCountdown(level.timeLimit - gameState.elapsedTime)}`
    : `TIME ${formatCountdown(gameState.elapsedTime)}`;

  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(12, 14, 22, 0.9)";
  ctx.fillRect(14, 14, 330, 76);
  ctx.strokeStyle = "#515c73";
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 14, 330, 76);

  ctx.fillStyle = "#fff0ce";
  ctx.font = `700 ${uiFontSize(12)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(`LEVEL ${level.id}/5  ·  ${level.name.toUpperCase()}`, 26, 33);
  ctx.fillStyle = "#ffbd62";
  ctx.font = `700 ${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(`HEAT  ${gameState.thermalEnergy}/${gameState.door.requiredEnergy}`, 26, 55);
  ctx.fillStyle = "#080a10";
  ctx.fillRect(160, 47, 170, 10);
  ctx.fillStyle = heatRatio >= 1 ? "#7affc6" : "#ff9e38";
  ctx.fillRect(160, 47, 170 * heatRatio, 10);
  ctx.strokeStyle = "#798297";
  ctx.strokeRect(160, 47, 170, 10);

  const activeTokens = gameState.energyTokens.filter((token) => token.active).length;
  ctx.fillStyle = "#7ce8ff";
  ctx.font = `700 ${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(
    level.tokenStock
      ? `TOKENS  ${gameState.tokenCount} HELD  ·  ${activeTokens} LEFT`
      : `TOKENS  ${gameState.tokenCount} HELD`,
    26,
    78
  );
  ctx.fillStyle = level.timeLimit && !gameState.door.open ? "#ffd17a" : "#c2cada";
  ctx.textAlign = "right";
  ctx.fillText(timeLabel, 330, 78);

  drawUiButton("pause", "PAUSE", 648, 14, 74, 34);
  drawUiButton(
    "sound",
    gameState.soundEnabled ? "SOUND ON" : "SOUND OFF",
    728,
    14,
    78,
    34
  );
  drawUiButton("restart", "RESTART", 812, 14, 74, 34);

  const trackerX = 14;
  const trackerY = 100;
  const objectiveOrder = level.objectiveOrder;
  const currentTarget = objectiveOrder ? getCurrentObjectiveTarget() : null;
  const requiredObjectiveDoor =
    currentTarget && currentTarget.requiresAuxiliaryDoor
      ? gameState.auxiliaryDoors.find(
          (door) => door.name === currentTarget.requiresAuxiliaryDoor
        )
      : null;
  const waitingForRequiredDoor =
    requiredObjectiveDoor && requiredObjectiveDoor.openProgress < 1;
  const trackerHeight = gameState.targets.length
    ? 37 + gameState.targets.length * 22 + (objectiveOrder ? 25 : 0)
    : 68;

  ctx.fillStyle = "rgba(12, 14, 22, 0.88)";
  ctx.fillRect(trackerX, trackerY, 330, trackerHeight);
  ctx.strokeStyle = "#515c73";
  ctx.strokeRect(trackerX, trackerY, 330, trackerHeight);
  ctx.fillStyle = "#fff0ce";
  ctx.font = `700 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("OBJECTIVE TRACKER", 26, trackerY + 17);

  if (gameState.targets.length > 0) {
    gameState.targets.forEach((target, index) => {
      const y = trackerY + 38 + index * 22;
      const ratio = Math.min(1, target.current / target.required);
      const lockedBySequence =
        (level.id === 4 || level.id === 5) &&
        currentTarget &&
        !target.activated &&
        target.id !== currentTarget.id;
      const waitingForGate =
        (level.id === 4 || level.id === 5) &&
        currentTarget &&
        target.id === currentTarget.id &&
        waitingForRequiredDoor;
      let status;
      if (target.activated) {
        status = level.id >= 4 ? "POWERED" : "COMPLETE";
      } else if (lockedBySequence) {
        status = "LOCKED";
      } else if (waitingForGate) {
        status = "GATE";
      } else if (target.windowCycle) {
        status = `${target.windowOpen ? "OPEN" : "CLOSED"} ${Math.ceil(target.windowTime)}s`;
      } else {
        status = target.current > 0 ? "CHARGING" : "WAITING";
      }

      ctx.fillStyle = target.activated ? "#7affc6" : "#d9e0f0";
      ctx.font = `600 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(
        `${target.name.replace(" Conduit", "").replace(" Network", "")}  ${target.current}/${target.required}`,
        26,
        y
      );
      ctx.fillStyle = "#080a10";
      ctx.fillRect(174, y - 8, 68, 7);
      ctx.fillStyle = target.activated ? "#6ef5b8" : "#ff9e38";
      ctx.fillRect(174, y - 8, 68 * ratio, 7);
      ctx.fillStyle = target.activated
        ? "#7affc6"
        : lockedBySequence
          ? "#ff806d"
          : waitingForGate
            ? "#ffb85c"
            : target.windowCycle && !target.windowOpen
              ? "#9aa4bc"
              : "#ffb85c";
      ctx.textAlign = "right";
      ctx.fillText(status, 330, y);
    });

    if (objectiveOrder) {
      const poweredGateCount = gameState.auxiliaryDoors.filter(
        (door) => door.openProgress >= 1
      ).length;
      const gatesPowered =
        gameState.auxiliaryDoors.length > 0 &&
        poweredGateCount === gameState.auxiliaryDoors.length;
      const stageText = currentTarget
        ? waitingForRequiredDoor
          ? `STAGE ${gameState.objectiveSequenceIndex + 1}/${objectiveOrder.length}: OPEN ${requiredObjectiveDoor.name.toUpperCase()}`
          : `STAGE ${gameState.objectiveSequenceIndex + 1}/${objectiveOrder.length}: ${currentTarget.name.toUpperCase()}`
        : gatesPowered
          ? "NETWORKS COMPLETE: REACH THE EXIT"
          : `NETWORKS COMPLETE: POWER GATES ${poweredGateCount}/${gameState.auxiliaryDoors.length}`;
      ctx.fillStyle = currentTarget ? "#ffbd62" : "#7affc6";
      ctx.font = `700 ${uiFontSize(9)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(stageText, 26, trackerY + 40 + gameState.targets.length * 22);
    }
  } else {
    ctx.fillStyle = "#d9e0f0";
    ctx.font = `${uiFontSize(11)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(level.objective, 26, trackerY + 39, 306);
    ctx.fillStyle = gameState.door.open ? "#7affc6" : "#ffbd62";
    ctx.font = `700 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(gameState.door.open ? "EXIT POWERED" : "EXIT NEEDS HEAT", 26, trackerY + 57);
  }

  if (gameState.auxiliaryDoors.length > 0) {
    const panelX = CANVAS_WIDTH - 344;
    const startY = 100;
    const panelHeight = 32 + gameState.auxiliaryDoors.length * 23;
    ctx.fillStyle = "rgba(12, 14, 22, 0.88)";
    ctx.fillRect(panelX, startY, 330, panelHeight);
    ctx.strokeStyle = "#515c73";
    ctx.strokeRect(panelX, startY, 330, panelHeight);
    ctx.fillStyle = "#fff0ce";
    ctx.font = `700 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText("AUXILIARY DOORS", panelX + 12, startY + 17);

    gameState.auxiliaryDoors.forEach((door, index) => {
      const y = startY + 39 + index * 23;
      const previousDoor = door.requiresPreviousDoor
        ? gameState.auxiliaryDoors[index - 1]
        : null;
      const waitingForPreviousDoor = previousDoor && previousDoor.openProgress < 1;
      const requiredNetwork = door.requiresNetworkId
        ? gameState.targets.find((target) => target.id === door.requiresNetworkId)
        : null;
      const waitingForNetwork = requiredNetwork && !requiredNetwork.activated;
      const ratio =
        waitingForPreviousDoor || waitingForNetwork
          ? 0
          : Math.min(1, gameState.thermalEnergy / door.requiredEnergy);
      const status = door.openProgress >= 1
        ? "POWERED"
        : waitingForPreviousDoor
          ? "LOCKED"
          : waitingForNetwork
            ? "OBJECTIVE"
            : gameState.thermalEnergy < door.requiredEnergy
              ? `NEED ${door.requiredEnergy}`
              : "READY: E";
      ctx.fillStyle = door.openProgress >= 1 ? "#7affc6" : "#d9e0f0";
      ctx.font = `600 ${uiFontSize(10)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(door.name, panelX + 12, y);
      ctx.textAlign = "right";
      ctx.fillStyle = door.openProgress >= 1 ? "#7affc6" : "#ffbd62";
      ctx.fillText(status, panelX + 316, y);
      ctx.fillStyle = "#080a10";
      ctx.fillRect(panelX + 12, y + 4, 304, 5);
      ctx.fillStyle = door.openProgress >= 1 ? "#6ef5b8" : "#ff9e38";
      ctx.fillRect(panelX + 12, y + 4, 304 * ratio, 5);
    });
  }

  ctx.fillStyle = "rgba(8, 10, 16, 0.76)";
  ctx.fillRect(14, CANVAS_HEIGHT - 25, CANVAS_WIDTH - 28, 17);
  ctx.fillStyle = "#b4bdd4";
  ctx.font = `${uiFontSize(9)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(
    "MOVE  WASD / ARROWS    JUMP  SPACE    INTERACT  E    PAUSE  P / ESC    SOUND  M    RESTART  R    LEVELS  L / 1–5",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT - 13
  );
  ctx.restore();
}

function getWindWarningLabel(level) {
  const w = gameState.wind;
  if (!w.enabled || w.phase === "calm") return "";

  const isGust = w.phase === "gust";
  const severityStrength = isGust ? w.gustStrength : w.upcomingGustStrength;
  const severity = severityStrength >= 40
    ? "STRONG"
    : severityStrength >= 28
      ? "MODERATE"
      : "LIGHT";
  const arrow = w.dir === 1 ? ">>>" : "<<<";

  if (level.windProfile) {
    return isGust
      ? `${severity} GUST - TOKENS SHIFT ${arrow}`
      : `${severity} GUST IN ${Math.ceil(w.timer)}s - TOKENS SHIFT ${arrow}`;
  }
  if (level.id === 3) {
    return isGust
      ? `GUST ACTIVE - TOKENS SHIFTING ${arrow}`
      : `WARNING: GUST WILL SHIFT TOKENS ${arrow}`;
  }
  return isGust
    ? `WIND GUST ACTIVE ${arrow}`
    : `WARNING: WIND GUST INCOMING ${arrow}`;
}

function drawWindEffects() {
  const w = gameState.wind;
  if (!w.enabled || w.phase === "calm") return;

  const isGust = w.phase === "gust";
  const level = LEVELS[gameState.currentLevelIndex];
  ctx.save();
  ctx.strokeStyle = isGust
    ? "rgba(180, 225, 255, 0.35)"
    : "rgba(180, 225, 255, 0.14)";
  ctx.lineWidth = isGust ? 2 : 1;

  for (const s of w.streaks) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + w.dir * s.len, s.y);
    ctx.stroke();
  }

  if (level.id === 3 || level.id === 4) {
    ctx.restore();
    return;
  }

  const label = getWindWarningLabel(level);
  ctx.fillStyle = isGust
    ? "rgba(25, 55, 80, 0.78)"
    : "rgba(85, 55, 18, 0.82)";
  const bannerY = level.id === 5 ? 54 : 14;
  ctx.fillRect(CANVAS_WIDTH / 2 - 145, bannerY, 290, 28);
  ctx.strokeStyle = isGust ? "#7ce8ff" : "#ffb85c";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(CANVAS_WIDTH / 2 - 145, bannerY, 290, 28);

  ctx.fillStyle = isGust ? "#b8f3ff" : "#ffd17a";
  ctx.font = level.id === 5
    ? `700 ${Math.min(uiFontSize(11), 12)}px system-ui, -apple-system, sans-serif`
    : "700 12px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  if (level.id === 5) {
    ctx.fillText(label, CANVAS_WIDTH / 2, bannerY + 18, 280);
  } else {
    ctx.fillText(label, CANVAS_WIDTH / 2, bannerY + 18);
  }
  ctx.restore();
}

function drawAtmosphericLighting() {
  // Subtle vignette framing the quarry
  const vignette = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    CANVAS_HEIGHT * 0.35,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    CANVAS_WIDTH * 0.68
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(6, 5, 10, 0.55)");

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function render() {
  ctx.clearRect(0, 0, gameState.width, gameState.height);
  gameState.uiButtons.length = 0;
  updateLevelHud();
  const displayWidth = canvas.getBoundingClientRect().width;
  gameState.uiScale = displayWidth > 0
    ? Math.max(1, Math.min(1.35, CANVAS_WIDTH / displayWidth))
    : 1;

  drawVolcanicBackground();
  drawRockPillars();
  drawEmberZones();
  drawObsidianPlatforms();
  drawObsidianCrystals();
  drawCoolingEmbers();
  drawDoor();
  drawAuxiliaryDoors();
  drawThermopiles();
  drawEnergyTokens();
  drawPlayer();
  drawParticles();
  drawWindEffects();
  drawHarvestEffects();
  drawAtmosphericLighting();

  if (gameState.mode === "title") {
    drawTitleScreen();
  } else if (gameState.mode === "level_select") {
    drawLevelSelectScreen();
  } else if (gameState.mode === "playing" || gameState.mode === "paused") {
    drawHUD();
  }

  if (gameState.mode === "paused") {
    drawPauseScreen();
  } else if (gameState.mode === "level_complete") {
    drawLevelCompleteScreen();
  } else if (gameState.mode === "level_failed") {
    drawLevelFailedScreen();
  }

  const pointer = gameState.input.pointer;
  canvas.style.cursor = gameState.uiButtons.some(
    (button) =>
      pointer.x >= button.x &&
      pointer.x <= button.x + button.width &&
      pointer.y >= button.y &&
      pointer.y <= button.y + button.height
  )
    ? "pointer"
    : "default";
}

function gameLoop(timestamp) {
  if (!gameState.running) {
    return;
  }

  if (gameState.lastTimestamp === 0) {
    gameState.lastTimestamp = timestamp;
  }

  const dt = Math.min((timestamp - gameState.lastTimestamp) / 1000, 0.1);
  gameState.lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function enterLevelSelection() {
  gameState.selectionIndex = gameState.currentLevelIndex;
  gameState.mode = "level_select";
  gameState.input.keys.clear();
}

function toggleSound() {
  gameState.soundEnabled = !gameState.soundEnabled;
  if (gameState.soundEnabled) wakeAudio();
  playSound("ui");
}

function activateUiAction(id) {
  if (id.startsWith("select-level:")) {
    gameState.selectionIndex = Number(id.slice("select-level:".length));
    playSound("ui");
    return;
  }

  if (id === "sound") {
    toggleSound();
    return;
  }

  playSound("ui");
  if (id === "start") {
    loadLevel(gameState.currentLevelIndex);
  } else if (id === "show-levels") {
    enterLevelSelection();
  } else if (id === "back-title" || id === "title") {
    gameState.mode = "title";
    gameState.input.keys.clear();
  } else if (id === "launch-selected") {
    if (gameState.selectionIndex < gameState.unlockedLevel) {
      loadLevel(gameState.selectionIndex);
    }
  } else if (id === "resume") {
    gameState.mode = "playing";
    gameState.input.keys.clear();
  } else if (id === "pause" && gameState.mode === "playing") {
    gameState.mode = "paused";
    gameState.input.keys.clear();
  } else if (id === "restart" || id === "replay") {
    resetLevel();
  } else if (id === "retry") {
    resetLevel();
  } else if (id === "next-level") {
    if (gameState.currentLevelIndex + 1 < LEVELS.length) {
      loadLevel(gameState.currentLevelIndex + 1);
    }
  }
}

function handleKeyDown(event) {
  const keys = gameState.input.keys;
  const alreadyDown = keys.has(event.code);
  keys.add(event.code);
  if (alreadyDown) return;

  const handledCodes = [
    "Space",
    "Enter",
    "Escape",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
  ];
  if (handledCodes.includes(event.code)) event.preventDefault();
  if (gameState.soundEnabled) wakeAudio();

  if (event.code === "KeyM") {
    toggleSound();
    return;
  }

  if (gameState.mode === "title") {
    if (event.code === "Enter" || event.code === "Space") {
      loadLevel(gameState.currentLevelIndex);
    } else if (event.code === "KeyL") {
      enterLevelSelection();
    }
    return;
  }

  if (gameState.mode === "level_select") {
    if (event.code === "ArrowLeft" || event.code === "KeyA") {
      gameState.selectionIndex = Math.max(0, gameState.selectionIndex - 1);
    } else if (event.code === "ArrowRight" || event.code === "KeyD") {
      gameState.selectionIndex = Math.min(LEVELS.length - 1, gameState.selectionIndex + 1);
    } else if (event.code.startsWith("Digit")) {
      const index = Number(event.code.slice(5)) - 1;
      if (index >= 0 && index < gameState.unlockedLevel) {
        gameState.selectionIndex = index;
      }
    } else if (
      (event.code === "Enter" || event.code === "Space") &&
      gameState.selectionIndex < gameState.unlockedLevel
    ) {
      loadLevel(gameState.selectionIndex);
    } else if (event.code === "Escape") {
      gameState.mode = "title";
      keys.clear();
    }
    return;
  }

  if (gameState.mode === "paused") {
    if (event.code === "Escape" || event.code === "KeyP" || event.code === "Enter") {
      gameState.mode = "playing";
      keys.clear();
    } else if (event.code === "KeyR") {
      resetLevel();
    } else if (event.code === "KeyL") {
      enterLevelSelection();
    }
    return;
  }

  if (gameState.mode === "playing") {
    if (event.code === "Escape" || event.code === "KeyP") {
      gameState.mode = "paused";
      keys.clear();
    } else if (event.code === "KeyR") {
      resetLevel();
    } else if (event.code === "KeyL") {
      enterLevelSelection();
    } else if (event.code.startsWith("Digit")) {
      const index = Number(event.code.slice(5)) - 1;
      if (index >= 0 && index < gameState.unlockedLevel) {
        loadLevel(index);
      }
    }
    return;
  }

  if (gameState.mode === "level_complete") {
    if (event.code === "KeyR") {
      resetLevel();
    } else if (event.code === "KeyL") {
      enterLevelSelection();
    } else if (
      event.code === "KeyN" ||
      event.code === "Enter" ||
      event.code === "Space"
    ) {
      if (gameState.currentLevelIndex + 1 < LEVELS.length) {
        loadLevel(gameState.currentLevelIndex + 1);
      } else {
        resetLevel();
      }
    }
    return;
  }

  if (gameState.mode === "level_failed") {
    if (event.code === "KeyR" || event.code === "Enter" || event.code === "Space") {
      resetLevel();
    } else if (event.code === "KeyL") {
      enterLevelSelection();
    }
  }
}

function updatePointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  gameState.input.pointer.x = (event.clientX - rect.left) * (gameState.width / rect.width);
  gameState.input.pointer.y = (event.clientY - rect.top) * (gameState.height / rect.height);
}

function initInput() {
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", (event) => {
    gameState.input.keys.delete(event.code);
  });

  for (const button of levelHud.querySelectorAll("button[data-action]")) {
    button.addEventListener("click", () => {
      if (gameState.soundEnabled) wakeAudio();
      activateUiAction(button.dataset.action);
    });
  }

  canvas.addEventListener("pointermove", updatePointerPosition);
  canvas.addEventListener("pointerdown", (event) => {
    gameState.input.pointer.down = true;
    updatePointerPosition(event);
    if (gameState.soundEnabled) wakeAudio();
    const pointer = gameState.input.pointer;
    const button = gameState.uiButtons
      .slice()
      .reverse()
      .find(
        (candidate) =>
          !candidate.disabled &&
          pointer.x >= candidate.x &&
          pointer.x <= candidate.x + candidate.width &&
          pointer.y >= candidate.y &&
          pointer.y <= candidate.y + candidate.height
      );
    if (button) activateUiAction(button.id);
  });

  window.addEventListener("pointerup", () => {
    gameState.input.pointer.down = false;
  });
}

function init() {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  initInput();
  initEnvironmentParticles();
  loadLevel(0);
  gameState.mode = "title";
  requestAnimationFrame(gameLoop);
}

init();
