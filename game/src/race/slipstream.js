// Slipstream: a car tucked in close behind another at speed punches a smaller hole in the air, so it
// gets less drag and a little more top speed. Strength falls off with the gap and with lateral offset,
// which is what makes a following car able to pull out and pass at the end of a straight.

const NEAR = 4;    // metres: closer than this is contact, not draft
const FAR = 30;    // metres: beyond this there is no tow
const LANE = 2.4;  // metres of lateral offset still in the wake
const MIN_SPEED = 22;

/** Update every car's `draft` (0..1) from the cars ahead of it on the track. */
export function updateSlipstream(race, dt) {
  const { cars, track } = race;
  for (const car of cars) {
    let target = 0;
    const speed = Math.abs(car.u);
    if (speed > MIN_SPEED) {
      for (const other of cars) {
        if (other === car) continue;
        let gap = other.lapDistance - car.lapDistance;
        if (gap < -track.length / 2) gap += track.length;
        if (gap < NEAR || gap > FAR) continue;
        const lateral = Math.abs(other.lateral - car.lateral);
        if (lateral > LANE) continue;
        const strength = (1 - (gap - NEAR) / (FAR - NEAR)) * (1 - lateral / LANE);
        target = Math.max(target, strength);
      }
    }
    car.draft += (target - car.draft) * Math.min(1, dt * 3);
  }
}
