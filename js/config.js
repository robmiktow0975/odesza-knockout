import { familyMember } from './family.js';

// Personal settings. The player's name and the defaults can be changed here,
// and most of them can also be changed in the game's MY BOXER and SETTINGS screens.

export const PLAYER_NAME = 'ODESZA';
export const DEFAULT_COACH = 'PAPA TOWNSEND';
export const HOME_GYM = 'TOWNSEND GYM';

// The match relay for the online 2-player modes (see relay/ in this folder).
export const RELAY_URL = 'wss://play.odeszaknockout.com';

export const NICKNAMES = ['THE COMET', 'THE STORM', 'LIGHTNING FIST', 'THE PHOENIX', 'FIREWORK', 'THE HURRICANE', 'SUPERNOVA', 'THE ROCKET', 'NO NICKNAME'];
export const COACH_NAMES = ['PAPA TOWNSEND', 'BUBBIE', 'MOM', 'DAD', 'GRANDPA', 'COACH'];
export const SKIN_TONES = ['#f6d3b3', '#eab48e', '#d39a6c', '#b57a4e', '#8d5a3b', '#5e3b26'];
export const HAIR_COLORS = [
  ['DARK BROWN', '#4a2c1a'], ['BLACK', '#1c1414'], ['BROWN', '#7a4a26'], ['AUBURN', '#9a3a1c'], ['RED', '#c8431c'],
  ['BLONDE', '#e8c060'], ['PINK', '#ff6fb5'], ['PURPLE', '#9b4dff'], ['BLUE', '#2f7bff'], ['TEAL', '#1fbfb0'],
];
export const HAIR_STYLES = [['PONYTAIL', 'ponytail'], ['BUN', 'bun'], ['BRAIDS', 'braids'], ['LONG', 'long'], ['SHORT', 'short']];
export const OUTFITS = [
  ['PURPLE', '#8a3dff'], ['TEAL', '#12b5a6'], ['HOT PINK', '#ff3d97'], ['RED', '#e0283c'], ['BLUE', '#2a62e8'], ['GOLD', '#e0a91a'], ['BLACK', '#202030'], ['GREEN', '#2fb04a'],
];
export const GLOVES = [
  ['RED', '#e8283c'], ['PINK', '#ff5fb0'], ['PURPLE', '#9b4dff'], ['TEAL', '#14c8b8'], ['BLUE', '#2f7bff'], ['GOLD', '#f0c030'], ['WHITE', '#f2f2f2'], ['BLACK', '#2a2a2a'],
];

export const DEFAULT_SETTINGS = {
  family: '',      // a FAMILY member id (family.js) to box as, or '' for a custom boxer
  name: PLAYER_NAME,
  spokenName: 'Odesza',
  nickIndex: 0,
  coachName: DEFAULT_COACH,
  skin: 2,
  hairColor: 0,
  hairStyle: 0,
  outfit: 0,
  gloves: 0,
  difficulty: 'NORMAL',
  roundSecs: 90,
  hints: true,
  tvMode: false,
  sensitivity: 1,
  showCam: true,
  music: true,
  sfx: true,
  voice: true,
};

export function makeLook(st) {
  const fam = st.family && familyMember(st.family);
  if (fam) return { ...fam.look, short: fam.short };
  const outfit = OUTFITS[st.outfit % OUTFITS.length][1];
  const gloves = GLOVES[st.gloves % GLOVES.length][1];
  const hair = HAIR_COLORS[st.hairColor % HAIR_COLORS.length][1];
  return {
    skin: SKIN_TONES[st.skin % SKIN_TONES.length],
    hair,
    hairStyle: HAIR_STYLES[st.hairStyle % HAIR_STYLES.length][1],
    outfit,
    gloves,
    // front-view fields (portraits)
    top: 'tank', slim: true, topColor: outfit, topColor2: '#ffffff',
    trunks: outfit, trunks2: '#ffffff',
    lashes: true, lips: '#a0405a', blush: '#f0a0a0',
    browColor: '#2a1a10',
  };
}

export const COACH_LOOK = {
  skin: '#e6b48a', hair: '#e8e8e8', hairStyle: 'short', browColor: '#bbbbbb', bigNose: true,
  top: 'tank', topColor: '#2a4aa0', topColor2: '#ffd84a', topText: 'COACH',
  trunks: '#2a4aa0', gloves: '#ffd84a', gloveTrim: '#2a4aa0', headRy: 16, mustache: '#dddddd',
};
