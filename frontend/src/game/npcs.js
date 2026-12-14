// Villagers: where they live, how they look, and what they say.
// look indices refer to OPTIONS in character.js
export const NPCS = [
  {
    id: 'rosa', name: 'Mayor Rosa', home: [21, 30], radius: 3,
    look: { body: 0, hairStyle: 4, hairColor: 1, skin: 2, shirt: 4, pants: 1, shoes: 1 },
    intro: [
      "Oh! You must be the new owner of the old cabin by the pond. Welcome to Willow Village!",
      "I'm Rosa, the mayor. Your grandpa was my dearest friend. He fished these waters every single day.",
      "He used to say four legendary fish hide around here: the Golden Koi, the Storm Marlin, the Ancient Gar, and the Crystal Angler.",
      "Nobody has caught one in years... but maybe you will.",
    ],
    quests: {
      q_first: {
        offer: ["Why don't you start small? Catch 3 fish anywhere and come tell me how it went!"],
        waiting: ["Keep at it! Cast farther out for bigger fish."],
        thanks: ["Three fish already? You really are your grandpa's grandkid! Here, a little welcome gift."],
      },
      q_legend: {
        offer: [
          "Now for the real challenge. Catch one of the four legendary fish.",
          "The Koi likes deep pond water on sunny days. The others... you'll have to find out. Check your journal!",
        ],
        waiting: ["No legend yet? They're tricky. Try a better rod from the shop, and fish in the right season and weather."],
        thanks: [
          "You... you actually caught a legend! Grandpa's old stories were true!",
          "The whole village will hear about this. Please, take this reward. You've earned it.",
        ],
      },
    },
    chatter: [
      "The village feels livelier since you arrived.",
      "Have you visited every corner of the map? Press M if you get lost!",
      "Grandpa's cabin suits you.",
    ],
  },
  {
    id: 'mae', name: 'Mae', home: [24, 30], radius: 2,
    look: { body: 0, hairStyle: 1, hairColor: 3, skin: 1, shirt: 0, pants: 1, shoes: 0 },
    intro: ["Hi there! I'm Mae, the village baker. Smell that? Fresh bread every morning!"],
    quests: {
      q_stone: {
        offer: ["My old oven is cracking apart. Could you bring me 15 stone? Use a pickaxe on rocks."],
        waiting: ["Still need that stone! Rocks are all over, and there are lots up in the Rocky Peaks."],
        thanks: ["Perfect! My new oven will bake the fluffiest bread in the valley. Thank you!"],
      },
    },
    chatter: ["The shop sells my Fresh Bread. Great for energy!", "Mmm, I'm thinking of trying fish pie next..."],
  },
  {
    id: 'lily', name: 'Lily', home: [38, 35], radius: 3,
    look: { body: 0, hairStyle: 2, hairColor: 4, skin: 0, shirt: 3, pants: 3, shoes: 3 },
    intro: ["Oh, hello! I'm Lily. I take care of the Flower Fields. Aren't they lovely?"],
    quests: {
      q_forage: {
        offer: ["I'm making a nature collection. Could you bring me any 3 forage items? Shells, berries, mushrooms, anything!"],
        waiting: ["Forage pops up all over the map every morning. Just walk over it to pick it up!"],
        thanks: ["These are wonderful! Nature really is full of gifts. Here's something for your trouble."],
      },
    },
    chatter: ["Each season brings different flowers.", "Butterflies love the fields on sunny days!"],
  },
  {
    id: 'ben', name: 'Old Ben', home: [28, 50], radius: 2,
    look: { body: 1, hairStyle: 0, hairColor: 0, skin: 3, shirt: 2, pants: 4, shoes: 4 },
    intro: [
      "Ahoy! Name's Ben. Been fishing this coast for fifty years.",
      "Your grandpa and I used to race to see who'd catch the biggest fish. He usually won.",
    ],
    quests: {
      q_trout: {
        offer: ["I've got a craving for Rainbow Trout, but my knees can't handle the river anymore. Catch me one?"],
        waiting: ["Trout live in the river on sunny days, in spring and fall. Cast toward the middle!"],
        thanks: ["Now THAT'S a beauty! Just like the ones your grandpa used to bring me. Thank you, kid."],
      },
    },
    chatter: ["Tip: if you never let the fish escape the green bar, it's a PERFECT catch. Worth more!", "The Storm Marlin only shows up when it rains... far, far past the pier."],
  },
  {
    id: 'pip', name: 'Pip', home: [29, 12], radius: 3,
    look: { body: 1, hairStyle: 3, hairColor: 2, skin: 1, shirt: 1, pants: 3, shoes: 2 },
    intro: ["Whoa, a new person! I'm Pip! I'm gonna be the best explorer EVER."],
    quests: {
      q_shell: {
        offer: ["I'm starting a treasure collection! Can you find me a Spiral Shell? They wash up on the beach!"],
        waiting: ["The beach is way down south. Follow the road!"],
        thanks: ["WOW! It's perfect! You can hear the ocean in it! Here, take my allowance!"],
      },
    },
    chatter: ["I heard there's a glowing fish in the cave! Spooky!", "Race you to the beach! ...Okay, maybe later."],
  },
  {
    id: 'theo', name: 'Theo', home: [67, 31], radius: 3,
    look: { body: 1, hairStyle: 0, hairColor: 1, skin: 4, shirt: 1, pants: 0, shoes: 0 },
    intro: ["Hey. Theo. Carpenter. I built most of the bridges and docks around here."],
    quests: {
      q_wood: {
        offer: ["The river bridges are getting old. I need 30 wood for repairs. Chop some trees with an axe?"],
        waiting: ["Eastwood forest has plenty of trees. Stumps sometimes grow back overnight."],
        thanks: ["Good, solid wood. The bridges will be safe for years. Thanks, neighbor."],
      },
    },
    chatter: ["Measure twice, cut once.", "If you ever want a bigger cabin... well, I'm still working on that."],
  },
  {
    id: 'grit', name: 'Grit', home: [76, 13], radius: 2,
    look: { body: 1, hairStyle: 3, hairColor: 1, skin: 2, shirt: 3, pants: 2, shoes: 1 },
    intro: ["Ha! A visitor! I'm Grit. I mine the Crystal Cave up in the peaks."],
    quests: {
      q_ore: {
        offer: ["Copper's my business. Bring me 5 copper ore, the rocks with orange specks, and I'll pay you well."],
        waiting: ["Copper ore hides in the boulder field and inside the cave. Bring a pickaxe!"],
        thanks: ["Shiny! You've got the eye of a real miner. Here's your pay."],
      },
    },
    chatter: ["The cave pool has fish that have never seen sunlight.", "Watch your energy when you're mining!"],
  },
];

export const NPC_BY_ID = Object.fromEntries(NPCS.map((n) => [n.id, n]));
