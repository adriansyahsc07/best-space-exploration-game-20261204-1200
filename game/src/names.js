// names.js — the cartographer's word-hoard.
// Star names, world names and the 36 wonders of the Meridian Reach are all
// coined here, in this fiction, by hand. Nothing is borrowed from any other
// game's sky.

// Star name pieces: prefix + suffix, e.g. "Vey" + "lora" = Veylora.
export const STAR_HEADS = [
  'Vey', 'Ost', 'Kel', 'Mir', 'Tha', 'Zor', 'Ael', 'Nun', 'Cor', 'Is', 'Bel', 'Rha',
  'Ond', 'Sel', 'Vir', 'Kas', 'Elo', 'Dur', 'Fen', 'Hal', 'Ith', 'Lor', 'Mae', 'Nyx',
];
export const STAR_TAILS = [
  'lora', 'akis', 'une', 'ora', 'eth', 'ira', 'ossa', 'ande', 'iris', 'ume',
  'ath', 'essa', 'orin', 'ava', 'ek', 'indra', 'os', 'une', 'ar', 'il',
];

export const WORLD_TAILS = [
  'Prime', 'Minor', 'Major', 'the Quiet', 'the Loud', 'Verge', 'Rest', 'Fall',
  'Crown', 'Deep', 'Shallows', 'Gate', 'Ember', 'Veil', 'Anchor', 'Drift',
];

// Planet classes: how a world reads in one frame — colour, banding, character.
export const WORLD_CLASSES = [
  { id: 'verdant', name: 'Verdant World', base: '#3f9e58', shade: '#1d5c33', accent: '#a8e063' },
  { id: 'ocean', name: 'Ocean World', base: '#2f6fd0', shade: '#173f7d', accent: '#9fd8ff' },
  { id: 'ember', name: 'Ember World', base: '#c65a21', shade: '#6e2a0e', accent: '#ffb347' },
  { id: 'frost', name: 'Frost World', base: '#bcd8ea', shade: '#5f87a8', accent: '#ffffff' },
  { id: 'barren', name: 'Barren World', base: '#9a8a76', shade: '#57493a', accent: '#d8c9ae' },
  { id: 'giant', name: 'Gas Giant', base: '#c9a35c', shade: '#7d5f28', accent: '#f2dfa8' },
  { id: 'crystal', name: 'Crystal World', base: '#8f7fe8', shade: '#4a3a9e', accent: '#e3dcff' },
  { id: 'fungal', name: 'Fungal World', base: '#7a4fd0', shade: '#3d1f74', accent: '#7dffce' },
];

// The 36 wonders of the Reach. Each is a codex entry: find it, and the atlas
// gains a page. kind: life | ruin | anomaly | wonder. science: what the
// discovery is worth to the fabricator.
export const WONDERS = [
  { id: 'singing-reef', kind: 'life', name: 'The Singing Reef', blurb: 'A coral the size of a continent hums in chords when the tide turns. It is humming your engine note back at you.' },
  { id: 'glass-choir', kind: 'life', name: 'Choir of Glass Trees', blurb: 'Trees of living glass ring in the wind, each tuned a semitone from its neighbour. The forest is playing something slow.' },
  { id: 'dark-garden', kind: 'life', name: 'A Garden That Faces the Dark', blurb: 'Flowers that open only at night, all turned away from their sun, watching the space between stars.' },
  { id: 'walking-dunes', kind: 'life', name: 'The Walking Dunes', blurb: 'The dunes migrate against the wind, a metre a year, in a pattern too regular to be weather.' },
  { id: 'mother-of-pearls', kind: 'life', name: 'The Mother of Pearls', blurb: 'A clam the mass of a city block, filtering an ocean, growing one pearl per century. The pearl is warm.' },
  { id: 'sky-whales', kind: 'life', name: 'The Sky Whales', blurb: 'Balloons of living tissue ride the jet stream of a gas giant, singing pressure-songs to each other.' },
  { id: 'mirror-moths', kind: 'life', name: 'Mirror Moths', blurb: 'Moths with wings of polished chitin. They gather on the hull and turn it into a second, dimmer sky.' },
  { id: 'the-patient-fern', kind: 'life', name: 'The Patient Fern', blurb: 'A fern that grows one frond every eleven years. The oldest frond predates the star charts of three civilisations.' },
  { id: 'tide-saints', kind: 'life', name: 'The Tide Saints', blurb: 'Stone figures on a drowned shore, carved by no one the tide admits to. The waterline treats them as crew.' },
  { id: 'ninth-archive', kind: 'ruin', name: 'The Ninth Archive', blurb: 'A library vault on a dead world. Eight archives were looted. The ninth was locked from the inside.' },
  { id: 'first-cartographer', kind: 'ruin', name: 'Tomb of the First Cartographer', blurb: 'A grave under glass: a skeleton, a brass astrolabe, and a chart of this sector — drawn wrong in exactly the places you have not been.' },
  { id: 'empty-throne', kind: 'ruin', name: 'The Empty Throne', blurb: 'A throne room in vacuum, the air let out politely, the crown set down square in the middle of the floor.' },
  { id: 'bell-foundry', kind: 'ruin', name: 'The Bell Foundry', blurb: 'A foundry that cast one bell, nine kilometres wide. Nobody has found the bell.' },
  { id: 'frozen-fleet', kind: 'ruin', name: 'The Frozen Fleet', blurb: 'Forty ships in perfect formation, crews at their posts, ice in the corridors, engines cold for nine thousand years.' },
  { id: 'paper-city', kind: 'ruin', name: 'The Paper City', blurb: 'A city folded from a single sheet of metal-foil, a kilometre across. The creases are the streets. Someone lived in the folds.' },
  { id: 'last-lighthouse', kind: 'ruin', name: 'The Last Lighthouse', blurb: 'A beacon tower on a airless rock, still sweeping its light across the dark, still warning ships away from a shore that is no longer there.' },
  { id: 'prime-star', kind: 'anomaly', name: 'A Star That Blinks in Primes', blurb: 'Two. Three. Five. Seven. Eleven. The star is counting. It has not repeated itself in forty years of records.' },
  { id: 'slow-rain', kind: 'anomaly', name: 'The Slow Rain', blurb: 'Rain that falls upward at one metre per hour, into a sky that keeps it. The ground is perfectly dry.' },
  { id: 'echo-planet', kind: 'anomaly', name: 'The Echo Planet', blurb: 'Every signal sent to this world returns eleven seconds later, in your own voice, slightly better phrased.' },
  { id: 'borrowed-moon', kind: 'anomaly', name: 'The Borrowed Moon', blurb: 'A moon in an orbit it cannot have, around a planet that cannot hold it, shining with light from a star that is not this one.' },
  { id: 'quiet-zone', kind: 'anomaly', name: 'The Quiet Zone', blurb: 'A sphere of space, forty kilometres wide, where no sound, signal or thought arrives. The instruments refuse to describe the middle.' },
  { id: 'twin-suns', kind: 'anomaly', name: 'The Twin Suns That Trade Places', blurb: 'Every nine years the two stars exchange orbits in a single night, and everything on the worlds below politely pretends not to notice.' },
  { id: 'grandfather-clock', kind: 'anomaly', name: 'The Grandfather Clock', blurb: 'A pulsar whose tick drifts by exactly one second per century — as if it were losing time on purpose.' },
  { id: 'velvet-deep', kind: 'wonder', name: 'The Velvet Deep', blurb: 'An ocean trench so dark the water itself is a rumour. Something down there is bioluminescent and patient.' },
  { id: 'aurora-falls', kind: 'wonder', name: 'Aurora Falls', blurb: 'A waterfall of charged mist pours off a cliff into a canyon of light. The sound is a held chord.' },
  { id: 'the-long-stair', kind: 'wonder', name: 'The Long Stair', blurb: 'A staircase cut into a mountainside, eleven thousand steps, going up to a door in the sky that has never been open.' },
  { id: 'salt-cathedral', kind: 'wonder', name: 'The Salt Cathedral', blurb: 'A cavern of white spires where the dripping water keeps time like a metronome set to a heartbeat.' },
  { id: 'ember-sea', kind: 'wonder', name: 'The Ember Sea', blurb: 'A sea of slow lava lakes joined by black glass causeways. Ferrymen of stone glide between the islands.' },
  { id: 'cloud-orchard', kind: 'wonder', name: 'The Cloud Orchard', blurb: 'Fruit trees rooted in a floating reef of stone above the clouds. The fruit falls up, into the blue.' },
  { id: 'the-white-desert', kind: 'wonder', name: 'The White Desert', blurb: 'A desert of powdered glass that sings under the wind in a note so low you feel it in your ribs.' },
  { id: 'hollow-mountain', kind: 'wonder', name: 'The Hollow Mountain', blurb: 'A mountain that is a shell: inside, a lake, a forest, and weather of its own, all lit by a seam of glowing ore.' },
  { id: 'river-of-stars', kind: 'wonder', name: 'The River of Stars', blurb: 'A comet stream so dense it reads as a river across the system, and the locals of three worlds all named it the same word.' },
  { id: 'the-nursery', kind: 'wonder', name: 'The Nursery', blurb: 'A nebula where new stars are condensing out of rose-coloured gas. It smells, the sensors insist, faintly of rain.' },
  { id: 'ironwood-reach', kind: 'wonder', name: 'The Ironwood Reach', blurb: 'Trees with trunks of living iron, ringing like bells when the ground shakes. The forest is an instrument the planet plays.' },
  { id: 'pearl-shoals', kind: 'wonder', name: 'The Pearl Shoals', blurb: 'Shallows of nacre sand under green water, bright enough to read by at midnight from orbit.' },
  { id: 'the-listening-stones', kind: 'wonder', name: 'The Listening Stones', blurb: 'A ring of stones that lean, very slightly, toward whoever is speaking. They are leaning toward you now.' },
];
