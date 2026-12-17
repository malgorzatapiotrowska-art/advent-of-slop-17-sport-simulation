export const topSpeed = 58 / 3.6;
export const finish = 259;
export const buoyWidth = 11.5;
export const gateWidth = 1.15;
export const buoyPositions = [27, 68, 109, 150, 191, 232];
export const lines = [
  { length: 18.25, off: 15, color: '#f5e8ce' },
  { length: 16, off: 22, color: '#f39454' },
  { length: 14.25, off: 28, color: '#f3dc61' },
  { length: 13, off: 32, color: '#a2e696' },
  { length: 12, off: 35, color: '#6ecbfa' },
  { length: 11.25, off: 38, color: '#ba9efa' },
  { length: 10.75, off: 39.5, color: '#f7e4c4' },
  { length: 10.25, off: 41, color: '#ff9fa4' },
] as const;

export type Phase = 'ready' | 'tow' | 'approach' | 'course' | 'clear' | 'over' | 'won';
export const standMin = .43;
export const standMax = .75;
const acceleration = 3.95;

export class Slalom {
  phase: Phase = 'ready';
  pass = 0;
  count = 0;
  speed = 0;
  boat = -44;
  x = 0;
  velocity = 0;
  extension = 0;
  progress = -62.25;
  result = '';

  get line() { return lines[this.pass] ?? lines[0]; }

  act() {
    if (this.phase === 'ready') this.phase = 'tow';
    else if (this.phase === 'tow') {
      this.phase = 'approach';
      const fraction = this.speed / topSpeed;
      if (fraction < standMin) this.fail('You stood up before the ski was on plane.');
      if (fraction > standMax) this.fail('The boat pulled you over. Stand a little sooner.');
    } else if (this.phase === 'clear') {
      this.pass++;
      this.count = 0;
      this.x = 0;
      this.velocity = 0;
      this.extension = 0;
      this.boat = -45;
      this.progress = this.boat - this.line.length;
      this.phase = 'approach';
    }
  }

  private fail(result: string) {
    this.result = result;
    this.phase = 'over';
  }

  step(dt: number, edge: number) {
    if (this.phase === 'tow') {
      this.speed = Math.min(topSpeed, this.speed + acceleration * dt);
      this.boat += this.speed * dt;
      this.progress = this.boat - this.line.length;
      if (this.speed > topSpeed * .86) this.fail('You missed the deep-water start. Stand while the meter is green.');
      return;
    }
    if (this.phase !== 'approach' && this.phase !== 'course') return;

    this.speed = Math.min(topSpeed, this.speed + acceleration * dt);
    this.boat += this.speed * dt;

    // Steering loads the ski progressively. As the skier leans out, their
    // feet can extend past the handle, which stays on the towline's arc.
    const shortLine = Math.max(0, 14.25 - this.line.length);
    const reach = Math.min(13.15, this.line.length + 2.3);
    const target = edge * reach;
    const previousX = this.x;
    const previousProgress = this.progress;
    this.velocity += ((target - this.x) * (15 - shortLine * .45) - this.velocity * 7.5) * dt;
    this.x = Math.max(-reach, Math.min(reach, this.x + this.velocity * dt));

    const handleX = this.handleX();
    this.extension = this.x - handleX;
    const behind = Math.sqrt(Math.max(0, this.line.length ** 2 - handleX ** 2));
    this.progress = this.boat - behind;
    const at = (position: number) => previousProgress < position && this.progress >= position;
    const crossX = (position: number) => previousX + (this.x - previousX)
      * (position - previousProgress) / (this.progress - previousProgress);

    if (this.phase === 'approach' && at(0)) {
      if (Math.abs(crossX(0)) > gateWidth) this.fail('You missed the entrance gate. Cross between the red markers.');
      else this.phase = 'course';
    }
    if (this.phase !== 'course') return;

    const next = buoyPositions[this.count];
    if (next !== undefined && at(next)) {
      const side = this.count % 2 === 0 ? 1 : -1;
      if (crossX(next) * side < buoyWidth + .18) {
        this.fail('You missed buoy ' + (this.count + 1) + '. Pass outside the orange marker.');
        return;
      }
      this.count++;
    }
    if (at(finish)) {
      if (Math.abs(crossX(finish)) > gateWidth) this.fail('You missed the exit gate. Come back to centre after buoy six.');
      else this.phase = this.pass === lines.length - 1 ? 'won' : 'clear';
    }
  }

  handleX() {
    const lean = Math.min(2.28, Math.max(0, Math.abs(this.x) - 2) * .225);
    return Math.sign(this.x) * Math.min(this.line.length * .997, Math.abs(this.x) - lean);
  }
}
