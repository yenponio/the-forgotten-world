// Step-by-step gameplay tutorial shown in the corner while you play.
// Each step finishes when the matching game event happens.
export const TUTORIAL = [
  { ev: 'move', title: 'Good morning!', text: 'Use W A S D or the arrow keys to walk around your house.' },
  { ev: 'exit', title: 'Head outside', text: 'Walk through the door at the bottom of the room.' },
  { ev: 'cast', title: 'Cast your line', text: 'Walk to the pond and face the water. HOLD SPACE to charge, then let go to cast.' },
  { ev: 'catch', title: 'Catch a fish', text: 'When "!" appears press SPACE. Then HOLD SPACE to keep the fish inside the green bar until the meter fills.' },
  { ev: 'chop', title: 'Chop a tree', text: 'Press 2 for the Axe. Face a tree and press SPACE. Trees give wood.' },
  { ev: 'mine', title: 'Break a rock', text: 'Press 3 for the Pickaxe. Face a rock and press SPACE for stone.' },
  { ev: 'bag', title: 'Your backpack', text: 'Press B (or the bag button in the hotbar) to see everything you carry.' },
  { ev: 'craft', title: 'Crafting', text: 'Press C (or the hammer button) to craft chests, campfires and more.' },
  { ev: 'talk', title: 'Meet the villagers', text: 'Walk up to a villager and press SPACE. A "!" above them means they have a quest.' },
  { ev: 'done', title: 'You\'re ready!', text: 'At night, go home and click your bed (or press SPACE next to it) to sleep and save.' },
];

export default function Tutorial({ step, onSkip, onFinish }) {
  const s = TUTORIAL[step];
  if (!s) return null;
  const last = s.ev === 'done';
  return (
    <div className="tutorial panel">
      <div className="tut-head">
        <span>Tutorial {step + 1}/{TUTORIAL.length}</span>
        {!last && <button className="mini" onClick={onSkip}>Skip</button>}
      </div>
      <div className="tut-title">{s.title}</div>
      <div className="tut-text">{s.text}</div>
      <div className="tut-dots">
        {TUTORIAL.map((_, i) => <span key={i} className={i < step ? 'done' : i === step ? 'now' : ''} />)}
      </div>
      {last && <button onClick={onFinish}>Got it!</button>}
    </div>
  );
}
