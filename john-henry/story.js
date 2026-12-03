export const ROUNDS = 8;
export const MACHINE_STEP = 56.5;
export const HITS = 8;

export const efforts = {
  hard: { label: 'Swing harder', depth: 9, cost: 23 },
  steady: { label: 'Keep the rhythm', depth: 6, cost: 6 },
  rest: { label: 'Rest', recovery: 15 },
};

export function outcome({ depth, machine, strength, pride, trust }) {
  if (depth > machine) {
    if (strength <= 0) return pride >= 2 || trust < 0 ? 'hollow' : 'legend';
    return 'standing';
  }
  return strength <= 0 ? 'spent' : 'road';
}

export const endings = {
  legend: ['The Legend', 'Your hole is deeper. The crew catches you as your heart gives out. Your hand stays closed around the hammer.'],
  hollow: ['The Hollow Win', 'You beat the drill. Your heart gives out. The crew remembers a man who stood alone. By dawn, the drill is running again.'],
  standing: ['Still Standing', 'Your hole is deeper. You walk out with Bill. The foreman keeps the drill. The crew makes him hear them out.'],
  spent: ['The Cost', 'Your heart gives out before the last mark. The drill keeps cutting. Bill sets your hammer beside the rail.'],
  road: ['The Long Road', 'The drill takes the race. You walk out with Bill. When the foreman calls for the next shift, the crew asks for fair terms together.'],
};
