// Getting a car back into the race: put it on the centre line pointing the right way (R key), and spot a
// car driving the wrong way round so the HUD can warn about it.

/** Place `car` on the track centre at its current lap position, facing forward and at rest. */
export function resetToTrack(race, car) {
  const t = race.track;
  const i = car.trackIndex < 0 ? 0 : car.trackIndex;
  car.x = t.xs[i];
  car.y = t.ys[i];
  car.heading = Math.atan2(t.ty[i], t.tx[i]);
  car.u = car.v = car.yawRate = car.steer = 0;
  car.scrape = 0;
}

/** True while `car` is moving against the direction of the lap. */
export function isWrongWay(race, car) {
  const t = race.track;
  const i = car.trackIndex < 0 ? 0 : car.trackIndex;
  const along = Math.cos(car.heading) * t.tx[i] + Math.sin(car.heading) * t.ty[i];
  return along < -0.35 && Math.abs(car.u) > 3;
}
