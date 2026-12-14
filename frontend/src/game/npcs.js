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
    id: 'mae', name: 'Mae', home: [26, 30], radius: 2,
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
    id: 'theo', name: 'Theo', home: [76, 31], radius: 3,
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
  {
    id: 'nora', name: 'Captain Nora', home: [66, 31], radius: 3,
    look: { body: 0, hairStyle: 18, hairColor: 7, skin: 3, shirt: 6, pants: 0, shoes: 0 },
    intro: [
      "Ahoy there, landlubber! Captain Nora, retired. Forty years on the open sea, now I just watch it from my porch.",
      "Your grandpa and I used to race our boats out past Coral Cove. He never won. Not once!",
    ],
    quests: {
      q_nora: {
        offer: ["I miss the taste of the deep sea. Bring me a Red Snapper from the ocean and I'll pay you well!"],
        waiting: ["Red Snapper swim in deeper ocean water. Cast far off the end of the pier!"],
        thanks: ["Now THAT'S a snapper! Smells just like the old days. Here, take this, sailor."],
      },
    },
    chatter: ["Red sky at night, sailor's delight!", "The sea gives, and the sea takes. Mostly it takes my hat.", "Watch the weather. Storms bring strange fish."],
  },
  {
    id: 'kai', name: 'Kai', home: [71, 31], radius: 4,
    look: { body: 1, hairStyle: 3, hairColor: 2, skin: 4, shirt: 2, pants: 0, shoes: 1 },
    intro: [
      "Whoa, are you the new fisher?! I'm Kai! I'm gonna be the BEST fisher in the whole valley someday!",
      "...I've only caught one boot so far. But it was a really nice boot.",
    ],
    quests: {
      q_kai: {
        offer: ["Can you teach me? Catch 10 fish and I'll watch everything you do!"],
        waiting: ["I'm taking notes! Hold SPACE to cast... wait for the '!'... got it!"],
        thanks: ["TEN fish! You're amazing! I saved up my allowance, here. You earned it, teacher!"],
      },
    },
    chatter: ["I practiced casting all morning! I hit a duck. It was fine.", "Someday I'll catch a legendary fish. You'll see!", "Mom says I smell like a pond. Thanks, Mom!"],
  },
  {
    id: 'ivy', name: 'Ivy', home: [61, 31], radius: 3,
    look: { body: 0, hairStyle: 1, hairColor: 9, skin: 0, shirt: 7, pants: 2, shoes: 2 },
    intro: [
      "...Oh. A visitor. I'm Ivy. I make remedies from plants and mushrooms.",
      "Most people find the swamp creepy. I find it peaceful. The frogs don't ask questions.",
    ],
    quests: {
      q_ivy: {
        offer: ["I need 2 Forest Mushrooms for a tonic. They grow in Eastwood and the swamp. Bring them to me?"],
        waiting: ["Mushrooms appear in shady places every morning. Look under the big trees."],
        thanks: ["Perfect specimens. This tonic will help Old Ben's knees. Thank you... truly."],
      },
    },
    chatter: ["The swamp is quietest just before dawn.", "Some say the Ancient Gar only rises on rainy nights. I believe them.", "Eat what you forage. Nature knows best."],
  },
];

// Stories: each time you ask, a villager tells you the next chapter.
export const STORIES = {
  rosa: [
    ["When I was young, this village was just three houses and a muddy road.", "Your grandpa built the first dock on Meadow Pond with his own two hands. Everyone thought he was silly."],
    ["Then one summer, he caught the Golden Koi right off that dock. The whole valley came to see it!", "That fish brought visitors, and visitors brought the shop, the bakery... the whole village grew from that one catch."],
    ["Before he passed, he told me: 'Someone will come who loves the water like I do.'", "I think he meant you."],
  ],
  mae: [
    ["I moved here from the city five years ago. I burned my first loaf of bread so badly the whole street smelled like smoke!", "Mayor Rosa bought it anyway. Said it was 'rustic'."],
    ["My secret ingredient? A pinch of sea salt from Sunny Beach. Don't tell anyone!"],
  ],
  lily: [
    ["The Flower Fields used to be bare dirt. I planted the first daffodil there when I was six.", "Every spring I plant a few more. Now look at them!"],
    ["Sometimes I talk to the flowers. Kai says that's weird.", "But the flowers never interrupt me, so who's weird now?"],
  ],
  ben: [
    ["I've fished Willow River for sixty years. Your grandpa was my best friend and my worst rival.", "We once argued for a whole week about whether a trout was 30 or 31 centimeters."],
    ["It was 31. I measured it again after he left. I never told him.", "...Maybe I should have."],
  ],
  pip: [
    ["I found a message in a bottle on the beach once! It said 'Hello from far away.'", "I wrote back and threw it in the ocean. I'm still waiting for an answer!"],
    ["Captain Nora says the ocean takes a long time to deliver mail.", "That's okay. I'm patient. Mostly."],
  ],
  theo: [
    ["I built every bridge across Willow River. The middle one took me a whole year!", "A storm washed the first version away. So I built it again, stronger."],
    ["Woodworking teaches you patience. Measure twice, cut once.", "Or in my case, measure five times, cut once, then say a little prayer."],
  ],
  grit: [
    ["I came to the Rocky Peaks looking for gold. Found copper instead.", "Turns out I like copper better. Less shiny, more honest."],
    ["Deep in the Crystal Cave there's a pool that glows at night.", "The fish there have never seen the sun. Sometimes I sit and watch them glow. Don't tell the others I'm sentimental."],
  ],
  nora: [
    ["I once sailed through a storm so big the waves were taller than the lighthouse.", "And in the lightning I saw it: a marlin as long as my boat, glowing silver. The Storm Marlin."],
    ["Your grandpa didn't believe me. So the next storm, we went out together.", "We didn't catch it. But we saw it jump, right over our bow. He laughed the whole way home."],
    ["I'm too old to chase it now.", "But you... you've got the look. Fish the ocean on a rainy day, sailor. It's out there."],
  ],
  kai: [
    ["My dad was a fisher too. He moved to the city for work.", "He sends me letters. I'm gonna send him a picture of my first BIG fish!"],
    ["Wanna know a secret? I named that boot I caught. His name is Sir Bootington.", "He lives on my windowsill now. He's very brave."],
    ["Thanks for teaching me. When I catch a legendary fish, I'll tell everyone YOU taught me!"],
  ],
  ivy: [
    ["People in town used to call me a witch. Because I live alone, near the swamp, and make potions.", "Then Old Ben's knees got bad, and my tea helped. Now they just call me 'Ivy'. I prefer that."],
    ["My grandmother taught me every plant in this valley.", "She said the forest gives you exactly what you need, if you know how to look."],
    ["You know... you're the first person who's visited me just to talk.", "Come by anytime. I'll make tea."],
  ],
};
for (const n of NPCS) n.story = STORIES[n.id] || [];

export const NPC_BY_ID = Object.fromEntries(NPCS.map((n) => [n.id, n]));
