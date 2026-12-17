// Original background loop and celebration settings from the supplied birthday page.
const blessingSets = [
  ["平安喜乐", "万事胜意", "日日有光"],
  ["自在闪耀", "心愿成真", "好运常在"],
  ["被爱包围", "勇敢热烈", "岁岁欢愉"],
];

const chordProgression = [
  [261.63, 329.63, 392],
  [196, 246.94, 392],
  [220, 261.63, 329.63],
  [174.61, 220, 349.23],
];

const melody = [
  523.25, 659.25, 783.99, 659.25,
  493.88, 587.33, 783.99, 587.33,
  440, 523.25, 659.25, 523.25,
  392, 523.25, 698.46, 659.25,
];

const celebrationPieces = Array.from({ length: 30 }, (_, index) => ({
  "--piece": index,
  "--angle": `${index * 12}deg`,
  "--distance": `${140 + (index % 6) * 34}px`,
  "--piece-delay": `${(index % 10) * 42}ms`,
})                 );

function schedulePadNote(
  context              ,
  destination           ,
  frequency        ,
  start        ,
  duration        ,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, start);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1500, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.046, start + 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.08);
}

function scheduleBell(
  context              ,
  destination           ,
  frequency        ,
  start        ,
) {
  const fundamental = context.createOscillator();
  const overtone = context.createOscillator();
  const fundamentalGain = context.createGain();
  const overtoneGain = context.createGain();

  fundamental.type = "sine";
  overtone.type = "sine";
  fundamental.frequency.setValueAtTime(frequency, start);
  overtone.frequency.setValueAtTime(frequency * 2.01, start);

  fundamentalGain.gain.setValueAtTime(0.0001, start);
  fundamentalGain.gain.exponentialRampToValueAtTime(0.064, start + 0.025);
  fundamentalGain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);
  overtoneGain.gain.setValueAtTime(0.0001, start);
  overtoneGain.gain.exponentialRampToValueAtTime(0.019, start + 0.02);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);

  fundamental.connect(fundamentalGain);
  overtone.connect(overtoneGain);
  fundamentalGain.connect(destination);
  overtoneGain.connect(destination);
  fundamental.start(start);
  overtone.start(start);
  fundamental.stop(start + 1.5);
  overtone.stop(start + 0.8);
}

function scheduleWarmPhrase(context              , destination           ) {
  const phraseStart = context.currentTime + 0.08;

  chordProgression.forEach((chord, chordIndex) => {
    const chordStart = phraseStart + chordIndex * 3;
    chord.forEach((frequency) => {
      schedulePadNote(context, destination, frequency / 2, chordStart, 3.8);
    });
  });

  melody.forEach((frequency, index) => {
    scheduleBell(context, destination, frequency, phraseStart + index * 0.75);
  });
}
