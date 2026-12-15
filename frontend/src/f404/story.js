// Characters, items, lore, achievements and endings for 404: THE FORGOTTEN WORLD.

export const LOOKS = {
  player: { skin: '#f0d0b8', hair: '#2a2440', hairStyle: 'messy', top: '#4a5a9a', topStyle: 'hoodie', accent: '#c8d0f0', bottom: '#2a2a44', shoes: '#d8d8e8' },
  mira: { skin: '#f4e6de', hair: '#1a1424', hairStyle: 'long', top: '#ecebf6', dress: true, bottom: '#ecebf6', shoes: '#8a8aa8' },
  miraGlitch: { skin: '#f4e6de', hair: '#1a1424', hairStyle: 'long', top: '#ecebf6', dress: true, bottom: '#ecebf6', shoes: '#8a8aa8', eyes: 'glow', eyeCol: '#3fd6ff' },
  eli: { skin: '#e8c0a0', hair: '#c86a3a', hairStyle: 'short', top: '#5a7a5a', topStyle: 'apron', accent: '#e8e4d8', glasses: true, bottom: '#4a3a3a' },
  unit07: { child: true, skin: '#f0d8c8', hairStyle: 'hood', hoodCol: '#4a7ad0', top: '#4a7ad0', topStyle: 'hoodie', accent: '#9ab8f0', bottom: '#3a3a5a', shoes: '#2a2a3a' },
  anna: { skin: '#f0d0c0', hair: '#7a4a3a', hairStyle: 'bun', top: '#8a3a4a', dress: true, faceless: true, shoes: '#3a2a2a' },
  annaFace: { skin: '#f0d0c0', hair: '#7a4a3a', hairStyle: 'bun', top: '#8a3a4a', dress: true, shoes: '#3a2a2a' },
  ella: { child: true, skin: '#f2dccc', hair: '#7a4a3a', hairStyle: 'long', top: '#e8b84a', dress: true, shoes: '#c84a4a' },
  tom: { skin: '#e0b898', hair: '#5a4a3a', hairStyle: 'short', top: '#d8b040', topStyle: 'coat', accent: '#8a6a20', bottom: '#3a3a4a' },
  tomBlank: { skin: '#e0b898', hair: '#5a4a3a', hairStyle: 'short', top: '#d8b040', topStyle: 'coat', accent: '#8a6a20', bottom: '#3a3a4a', faceless: true },
  benny: { child: true, skin: '#e8c4a4', hair: '#4a3020', hairStyle: 'cap', capCol: '#c84a4a', top: '#4a9a6a', topStyle: 'stripe', accent: '#e6e4f5', bottom: '#3a4a6a' },
  gus: { skin: '#e0b898', hair: '#d8d8e0', hairStyle: 'bald', beard: true, top: '#6a4a3a', topStyle: 'coat', accent: '#c8a040', bottom: '#3a3030' },
  nell: { skin: '#f0d8c8', hair: '#c8c8d8', hairStyle: 'bun', top: '#7a6ab0', dress: true, shoes: '#4a3a4a' },
  pim: { skin: '#e8c8a8', hair: '#2a2a2a', hairStyle: 'short', top: '#5a6a8a', bottom: '#3a3a4a', eyes: 'closed' },
  kidPlayer: { child: true, skin: '#f0d0b8', hair: '#2a2440', hairStyle: 'messy', top: '#4a5a9a', topStyle: 'hoodie', accent: '#c8d0f0', bottom: '#2a2a44', shoes: '#d8d8e8' },
  kidMira: { child: true, skin: '#f4e6de', hair: '#1a1424', hairStyle: 'long', top: '#ecebf6', dress: true, bottom: '#ecebf6', shoes: '#8a8aa8' },
  pimAwake: { skin: '#e8c8a8', hair: '#2a2a2a', hairStyle: 'short', top: '#5a6a8a', bottom: '#3a3a4a' },
};

// name, portrait look key, dialogue box style, voice
export const SPEAKERS = {
  you: { name: 'YOU', look: 'player', style: 'whisper', pitch: 440 },
  mira: { name: 'MIRA', look: 'mira', pitch: 690, wave: 'sine' },
  miraG: { name: 'M1RA', look: 'miraGlitch', pitch: 640, wave: 'sawtooth' },
  null: { name: 'THE NULL', look: 'null', style: 'system', pitch: 90, wave: 'sawtooth' },
  sys: { name: 'SYSTEM', style: 'system', pitch: 1200 },
  eli: { name: 'ELI', look: 'eli', pitch: 380 },
  kidYou: { name: 'YOU?', look: 'kidPlayer', pitch: 760, wave: 'triangle' },
  kidMira: { name: 'MIRA?', look: 'kidMira', pitch: 980, wave: 'sine' },
  unit07: { name: 'UNIT 07', look: 'unit07', pitch: 880, wave: 'triangle' },
  anna: { name: 'ANNA', look: 'anna', pitch: 600, wave: 'triangle' },
  annaF: { name: 'ANNA', look: 'annaFace', pitch: 600, wave: 'triangle' },
  ella: { name: 'ELLA', look: 'ella', pitch: 950, wave: 'triangle' },
  tom: { name: 'TOM', look: 'tom', pitch: 300 },
  tomB: { name: 'TOM', look: 'tomBlank', pitch: 300 },
  benny: { name: 'BENNY', look: 'benny', pitch: 820 },
  gus: { name: 'GUS', look: 'gus', pitch: 220 },
  nell: { name: 'NELL', look: 'nell', pitch: 560, wave: 'triangle' },
  pim: { name: 'PIM', look: 'pim', pitch: 330 },
  note: { name: '', style: 'note', pitch: 0 },
};

// ---------------------------------------------------------------- items
export const ITEMS = {
  note_torn: { name: 'Torn Note', icon: 'note', kind: 'note', desc: 'Found on the table in the room you woke up in.', lore: 'torn' },
  fragment1: { name: 'Memory Fragment I', icon: 'fragment', kind: 'fragment', desc: 'A shard of light from where the Miller house used to be. It is warm, like a hand.' },
  fragment2: { name: 'Memory Fragment II', icon: 'fragment', kind: 'fragment', desc: 'Taken from the old shrine in the forest. It hums one note, over and over.' },
  fragment3: { name: 'Memory Fragment III', icon: 'fragment', kind: 'fragment', desc: 'Released by the three terminals. It feels like waking up.' },
  lost1: { name: 'Lost Fragment', icon: 'fragment2', kind: 'fragment', desc: 'A memory nobody asked for: two kids by a fire. One says, "you\'re finally awake."' },
  lost2: { name: 'Lost Fragment', icon: 'fragment2', kind: 'fragment', desc: 'A memory: someone holding your hand while you load. Saying, "I\'m right behind you."' },
  notice: { name: 'Town Notice', icon: 'note', kind: 'note', desc: 'Copied from the plaza noticeboard.', lore: 'notice' },
  drawing: { name: "Child's Drawing", icon: 'drawing', kind: 'note', desc: "Pinned to Anna's mailbox.", lore: 'drawing' },
  carving: { name: 'Bark Rubbing', icon: 'note', kind: 'note', desc: 'A rubbing of the words carved into the old tree.', lore: 'carving' },
  musicbox: { name: 'Music Box', icon: 'musicbox', kind: 'key', desc: 'Small, pink, chipped. It plays a lullaby about the sun, the moon and a star.' },
  printout: { name: 'Damp Printout', icon: 'printout', kind: 'note', desc: 'Found near the terminal grove.', lore: 'printout' },
  photo: { name: 'Corrupted Photograph', icon: 'photo', kind: 'note', desc: 'Eli gave you this. He said it was "the only thing in the shop worth anything."', lore: 'h_photo' },
  rootkey: { name: 'ROOT ACCESS KEY', icon: 'key', kind: 'key', desc: 'From locker 4. Opens the core.' },
  origin_a: { name: 'ORIGIN_A.DAT', icon: 'chip', kind: 'file', desc: 'Recovered from behind a flickering server rack.', lore: 'origin_a' },
  origin_b: { name: 'ORIGIN_B.DAT', icon: 'chip', kind: 'file', desc: "Restored from the admin terminal's recycle bin.", lore: 'origin_b' },
  origin_c: { name: 'ORIGIN_C.DAT', icon: 'chip', kind: 'file', desc: 'A backup chip from the bin under a desk.', lore: 'origin_c' },
};

// ---------------------------------------------------------------- the memory archive
// hidden: counts towards "NOTHING LEFT BEHIND". about: who the entry sheds light on.
export const LORE = {
  torn: { title: 'Torn Note', ch: 1, about: 'mira', text: "If you're reading this, it happened again.\n\nYou'll want to trust her. Everyone does.\nDon't let her—\n\n(The rest is torn away.)" },
  h_tally: {
    title: 'Tally Marks', ch: 1, hidden: true, about: 'world',
    text: 'Scratched into the floorboards under the bed: tally marks.\n\nHundreds. Thousands. They cover the floor beneath the frame in neat groups of five, in handwriting that looks a lot like yours.\n\nThe last mark is fresh. The wood is still splintered.',
  },
  notice: { title: 'Town Notice', ch: 2, about: 'world', text: "TOWN NOTICE\n\nThe north gate is LOCKED, for everyone's safety.\nThe password has been set to the name of the first resident this town forgot.\nNobody can remember it. Problem solved!\n                              — The Mayor\n\n(Underneath, in pencil: \"we don't have a mayor.\")" },
  drawing: { title: "Child's Drawing", ch: 2, about: 'world', text: "A crayon drawing, pinned to the mailbox with a rusty tack.\n\nA house. A tall woman. A small girl holding her hand. The woman's face has been scribbled out, very carefully, by an adult hand.\n\nIn the corner, in big wobbly letters: 'by EL'.\nThe rest of the paper is torn away." },
  h_photo: {
    title: 'Corrupted Photograph', ch: 2, hidden: true, about: 'mira',
    text: "A photograph, warped as if it got wet and dried wrong.\n\nTwo kids on the steps of a cabin: one in a dark hoodie, one in a white dress. You. And her. Both laughing at something outside the frame.\n\nA red line of static runs straight through her face.\n\nOn the back: 'build 0.1 — first light.'",
  },
  h_nullspec: {
    title: 'NULL_SPEC.TXT', ch: 2, hidden: true, about: 'null',
    text: 'NULL_SPEC.TXT\n\n  process: NULL\n  purpose: graceful shutdown of orphaned world instances\n  behaviour: removes unreferenced data,\n             then removes referenced data\n\n  note (R.V.): it isn\'t evil. it\'s a broom.\n               it doesn\'t hate the dust.\n  note (R.V., later): it learned to wait.\n               I didn\'t program that.',
  },
  h_deleted: {
    title: 'DELETED_DIALOGUE.TXT', ch: 2, hidden: true, about: 'mira',
    text: 'DELETED_DIALOGUE.TXT — build 0.1 — companion: MIRA\n\n[cut] "Hey. You\'re finally awake. I kept the fire going."\n[cut] "Wherever you go, I\'m right behind you. That\'s literally my job."\n[cut] "If they ever take me out of the game... will you still remember the way here?"\n[cut] "Promise me you won\'t play alone."\n\nREASON FOR CUT: "companion felt too real. playtesters got attached."',
  },
  carving: { title: 'The Carved Tree', ch: 3, about: 'unit07', text: 'Deep letters cut into the bark, old enough to have healed over:\n\nFIRST, THE LIGHT THAT WAKES US.\nTHEN, THE LIGHT THAT WATCHES THE SLEEPING.\nLAST, THE LIGHT THAT GUIDES THE LOST HOME.' },
  printout: { title: 'Damp Printout', ch: 3, about: 'mira', text: "A printout, damp and half-dissolved:\n\n  > COPY_REPORT\n  > SOURCE: PLAYER_404.SAV / BLOCK 0\n  > TARGET: MIRA.SAV\n  > MATCH: 98.7%\n  > STATUS: UNAUTHORIZED\n\nSomeone has circled 'BLOCK 0' three times." },
  h_unit07: {
    title: 'UNIT_07.LOG', ch: 3, hidden: true, about: 'unit07',
    text: "UNIT_07.LOG\n\n  type: tutorial NPC\n  role: teach the player to walk, talk and open doors\n  status: scheduled for deletion, build 0.2 (tutorial removed)\n  deletion: FAILED — unit not at assigned position\n  last seen: walking into the forest, carrying a music box\n\n  he hid. a tutorial character hid from his own deletion.\n  I didn't have the heart to look for him. — R.V.",
  },
  h_rock: {
    title: 'Message on the Rock', ch: 3, hidden: true, about: 'mira',
    text: "Scratched into the stone, small and careful, like a child copying letters:\n\nSHE WAS HERE BEFORE YOU.\nSHE WAS YOU BEFORE YOU.\n\nUnderneath, two stick figures share one heart.",
  },
  log1: { title: 'DEV LOG 01', ch: 4, about: 'dev', text: "DEV LOG 01 — build 0.4.0.4\n\nThe save system corrupted again. Every patch, the world forgets someone. Yesterday the baker. Today the Millers' house.\n\nI write their names on sticky notes so at least I remember.\n\nP.S. Locker code is the build number without the dots. Stop asking me, Sam." },
  log2: { title: 'DEV LOG 02', ch: 4, about: 'dev', text: "DEV LOG 02\n\nWe're shutting the project down. Servers go dark Friday.\n\nOne save file refuses to close. PLAYER_404. It keeps playing. There's nobody at the keyboard.\n\nI threw the last backup chip in the bin under my desk. Someone should have kept it. Not me." },
  log3: { title: 'DEV LOG 03', ch: 4, about: 'world', text: "DEV LOG 03\n\nI understand it now. The engine is protecting the player.\n\nWhen the save can't load, it restarts the world to give the player somewhere to wake up. Every restart needs memory. It takes it from the town. From the people.\n\nThe world is eating itself to keep one player alive." },
  log4: { title: 'DEV LOG 04', ch: 4, about: 'null', text: "DEV LOG 04\n\nWe wrote a cleanup process to end the loop. NULL. It deletes the world so the cycle can stop.\n\nThe engine fights it. The player keeps the loop alive just by being there.\n\nI don't know who to apologise to. The town? The player? The process?\n\nI moved the original files to the recycle bin. I couldn't delete them. Coward." },
  savemgr: { title: 'PLAYER_404.SAV', ch: 4, about: 'world', text: 'PLAYER_404.SAV\n\n  STATUS ............ ACTIVE\n  RESTARTS .......... 4,096\n  WORLD MEMORY USED .. 97%\n  RESIDENTS LEFT .... 9 of 61\n\n  NOTE: THE WORLD EXISTS BECAUSE YOU DO.' },
  mirasav: { title: 'MIRA.SAV', ch: 4, about: 'mira', text: "MIRA.SAV\n\n  type: companion (build 0.1) — REMOVED FROM FINAL GAME\n  origin: PLAYER_404.SAV, memory block 0\n  flags: SELF_AWARE  PERSISTENT  LONELY\n\n  pending request: transfer PLAYER_404 save data -> MIRA.SAV\n  reason given: 'i want to leave. i want to be someone who gets to leave.'" },
  origin_a: { title: 'ORIGIN_A.DAT', ch: 4, hidden: true, about: 'mira', text: "ORIGIN_A.DAT (1/3)\n\n...memory block 0 contains: a cabin. a fire. a voice saying \"you're finally awake.\" the feeling of not being alone..." },
  origin_b: { title: 'ORIGIN_B.DAT', ch: 4, hidden: true, about: 'mira', text: 'ORIGIN_B.DAT (2/3)\n\n...block 0 was split from PLAYER_404 at restart #1 to make the file small enough to load. block 0 was given a sprite, a name and dialogue so the engine would not throw it away...' },
  origin_c: { title: 'ORIGIN_C.DAT', ch: 4, hidden: true, about: 'mira', text: 'ORIGIN_C.DAT (3/3)\n\n...block 0 and PLAYER_404 are the same save. merged, the file is complete. a complete file can be closed. once PLAYER_404 closes, the engine has no reason to restart the world...' },
  origin: { title: 'ORIGIN.TXT', ch: 4, about: 'mira', text: "ORIGIN.TXT (reconstructed)\n\nMira is not a copy of you.\nShe is your first memory, cut away to keep you running.\n\nPut her back, and your file is whole.\nA whole file can finally close.\n\nThe world stops restarting. Everyone keeps what they remember.\n\nEveryone except the player." },
  h_devnote: {
    title: 'VALE_NOTE.TXT', ch: 4, hidden: true, about: 'dev',
    text: "VALE_NOTE.TXT\n\nI made this game when I was nineteen and lonely. The player character was me, more or less. Mira was who I wished had been there.\n\nWhen the save system broke, I cut the player's first memories away to keep the file loading. I gave them a face. I gave them a name I liked.\n\nI'm turning the servers off now. I hope the world forgives me, or forgets me. Either is fine.\n\n— Rowan Vale",
  },
  h_teamphoto: {
    title: 'Team Photo', ch: 4, hidden: true, about: 'dev',
    text: "A photo of a small team in front of a whiteboard covered in maps of the town.\n\nFour people. Three faces have been cut out with scissors, neatly.\n\nThe fourth, a tired young person in a grey sweater, is circled in red marker.\n\nBelow: 'ROWAN — last one out, turn off the lights.'",
  },
  h_firelight: {
    title: 'Crayon Drawing', ch: 6, hidden: true, about: 'mira',
    text: "A crayon drawing taped low on the cabin wall, at a child's height.\n\nTwo stick figures by an orange scribble of fire. One has a hood. One has long black hair. They're holding hands.\n\nAbove them, in careful capitals: 'ME AND MIRA. SHE IS THE PART OF ME THAT REMEMBERS.'\n\nSigned in the corner: 'ROWAN, AGE 8.'\n\nThe developer drew the first save file before they ever wrote one.",
  },
  h_readme: {
    title: 'README_LAST.TXT', ch: 5, hidden: true, about: 'dev',
    text: "README_LAST.TXT\n\nIf you got here, {NAME}, you read everything. Thank you. Nobody reads the files.\n\nThere's no right answer.\nReboot, and the town lives, the loop lives, and you live. Again and again.\nDelete, and the pain stops. So does everything else.\n\nIf you found the other way: it will cost you.\nBut it's the only ending where nobody has to forget.\n\n— R.",
  },
};
export const HIDDEN_LORE = Object.keys(LORE).filter((k) => LORE[k].hidden);

// ---------------------------------------------------------------- achievements
export const ACH = {
  first_contact: { name: 'FIRST CONTACT', desc: 'Meet Mira.' },
  lost_memory: { name: 'LOST MEMORY', desc: 'Collect your first memory fragment.' },
  something_wrong: { name: 'SOMETHING IS WRONG', desc: 'Discover a hidden corrupted file.' },
  run: { name: 'RUN', desc: 'Escape The Null.' },
  the_truth: { name: 'THE TRUTH', desc: "Discover the player's identity." },
  trust_issues: { name: 'TRUST ISSUES', desc: "Discover Mira's secret." },
  mercy: { name: 'MERCY', desc: 'Help Unit 07.' },
  reboot: { name: 'REBOOT', desc: 'Complete Ending A.' },
  delete: { name: 'DELETE', desc: 'Complete Ending B.' },
  last_file: { name: 'THE LAST FILE', desc: 'Unlock Ending C.' },
  her_turn: { name: 'HER TURN', desc: 'Complete Ending D.' },
  keeper: { name: 'THE KEEPER', desc: 'Complete Ending E.' },
  nothing_left: { name: 'NOTHING LEFT BEHIND', desc: 'Discover all hidden files.' },
};

// ---------------------------------------------------------------- endings
export const ENDINGS = {
  A: { title: 'ENDING A — REBOOT', desc: 'You restarted the world. The town remembers. Mira does not come back.', lines: ['THANK YOU FOR PLAYING.'] },
  B: { title: 'ENDING B — DELETE', desc: 'You let the Null finish its work. No more resets.', lines: ['NO MORE RESETS. NO MORE PAIN.'] },
  C: { title: 'ENDING C — THE LAST FILE', desc: 'You gave your save file back to the one it belonged to.', lines: ['FILE 404: SUCCESSFULLY RECOVERED.', 'PLAYER NOT FOUND.'], hint: 'Find every ORIGIN file and help Unit 07.' },
  D: { title: 'ENDING D — HER TURN', desc: 'You gave Mira your save. She woke up in your room. You wait by the gate.', lines: ['WELCOME BACK, MIRA.', 'SOMEONE ELSE WAITS BY THE GATE NOW.'], hint: 'Trust Mira, all the way to the fire.' },
  E: { title: 'ENDING E — THE KEEPER', desc: 'You took the Null\'s place and stayed to watch over the town.', lines: ['PROCESS: PLAYER_404', 'STATUS: WATCHING OVER THEM.'], hint: 'Tell the town the truth.' },
};

export const CHAPTERS = {
  1: 'THE AWAKENING',
  2: "THE TOWN THAT DOESN'T EXIST",
  3: 'THE CORRUPTED FILES',
  4: 'SYSTEM FAILURE',
  5: 'THE TOWN REMEMBERS',
  6: 'BLOCK 0',
  7: 'THE LAST DECISION',
};

export const CREDITS = [
  ['404: THE FORGOTTEN WORLD', ''],
  ['STORY, CODE, PIXELS & SOUND', 'Made entirely in code'],
  ['STARRING', 'Mira · The Null · Eli · Unit 07'],
  ['THE TOWN', 'Anna · Ella · Tom · Benny · Gus · Nell · Pim'],
  ['AND', 'Rowan Vale, who turned off the lights'],
  ['ENGINE', 'Built on the Pixel Pond engine — React + Python'],
  ['IN MEMORY OF', 'the 52 residents the town forgot'],
  ['', 'Thank you for remembering them.'],
];
