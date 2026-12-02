/**
 * CHAMPION BRAIN: what makes a champion's fight more than "a bigger
 * monster". It wraps the brain of the champion's species (brains.ts) and,
 * in between that brain's own attacks, plays SIGNATURE MOVES
 * (championMoves.ts), each with a clear warning and a short rest after it:
 *
 *   species brain ──(every few seconds, when it is not mid-attack)──►
 *     windup (it trembles, the floor shows the warning) ──► act (the move)
 *     ──► rest (dizzy: free hits) ──► species brain …
 *
 * The fight has three phases, by the champion's health
 * (GAME_CONFIG.champions):
 *
 *   fresh    two signature moves take turns
 *   riled    below `riledBelow`: a third move joins and they come sooner
 *   enraged  below `enragedBelow`: a roar and a red flash; moves throw
 *            extras (see each move), come sooner still, and hits no longer
 *            pause it
 *
 * Which move a champion opens with depends on its finding, so two
 * champions of one species do not fight the same way.
 */
import { GAME_CONFIG } from "@/game.config";
import type { Brain, MonsterWorld, Pose } from "./brain";
import type { BossMove, MovePhase } from "./boss";
import { CrownBurstMove, HuntingMarksMove } from "./championMoves";
import { DashMove } from "./keyThief";
import type { Monster } from "./monster";
import { jitter, StateClock } from "./stateClock";

const RULES = GAME_CONFIG.champions;
/** Its first signature move comes this soon after it notices the hero. */
const FIRST_SIGNATURE_SEC = 2.5;
/** A champion's rest after a signature move is this share of the move's own (a boss's) rest. */
const REST_SHARE = 0.6;
/** While fresh it only uses this many of its moves; the rest join when it is riled. */
const FRESH_MOVES = 2;
const ROAR_SHAKE = 0.3;
const ENRAGE_FLASH_COLOR = "#ff4d6d";

/** "species" = the wrapped brain is in charge; the other three are a signature move. */
type State = "species" | "windup" | "act" | "rest";
type Phase = "fresh" | "riled" | "enraged";

export class ChampionBrain implements Brain {
  private readonly clock = new StateClock<State>("species");
  private readonly moves: BossMove[];
  private moveIndex = 0;
  /** Seconds until the next signature move may start. */
  private signatureIn = FIRST_SIGNATURE_SEC;
  private phase: Phase = "fresh";

  /** `inner` is the species' own brain; `seed` (from the finding) picks which move comes first. */
  constructor(
    private readonly inner: Brain,
    seed = 0,
  ) {
    const all: BossMove[] = [new CrownBurstMove(), new HuntingMarksMove(), new DashMove()];
    const first = seed % all.length;
    this.moves = [...all.slice(first), ...all.slice(0, first)];
  }

  // The species decides how it notices, chases and looks.
  get noticeRadius(): number {
    return this.inner.noticeRadius;
  }
  get pursues(): boolean {
    return this.inner.pursues;
  }
  get facesMovement(): boolean {
    return this.inner.facesMovement;
  }

  private get move(): BossMove {
    const usable = this.phase === "fresh" ? Math.min(FRESH_MOVES, this.moves.length) : this.moves.length;
    return this.moves[this.moveIndex % usable];
  }

  private get signature(): boolean {
    return !this.clock.is("species");
  }

  update(m: Monster, world: MonsterWorld, dt: number): void {
    this.clock.tick(dt);
    if (!m.engaged) {
      if (this.signature) this.backToSpecies(m);
      this.inner.update(m, world, dt);
      return;
    }
    this.checkPhase(m, world);
    switch (this.clock.state) {
      case "species":
        this.inner.update(m, world, dt);
        this.signatureIn -= dt;
        if (this.signatureIn <= 0 && this.mayStart(m, world)) this.startWindup(m, world);
        break;
      case "windup":
        m.stop();
        m.shiver = true;
        if (this.clock.done) {
          m.shiver = false;
          this.clock.go("act", this.move.act);
          this.move.release(m, world, this.phase === "enraged");
        }
        break;
      case "act":
        if (this.move.step?.(m, world, dt) || this.clock.done) this.startRest(m);
        break;
      case "rest":
        m.stop();
        if (this.clock.done) this.finishSignature(m, world);
        break;
    }
  }

  reset(m: Monster): void {
    this.backToSpecies(m);
    this.moveIndex = 0;
    this.signatureIn = FIRST_SIGNATURE_SEC;
    this.phase = "fresh";
    for (const move of this.moves) move.reset?.();
    this.inner.reset(m);
  }

  /** During a signature move only the charge hurts on contact; otherwise the species decides. */
  harmful(m: Monster): boolean {
    if (!this.signature) return this.inner.harmful(m);
    return this.clock.is("act") && this.move instanceof DashMove;
  }

  /** A signature move always plays out, and an enraged champion is never paused by a hit. */
  committed(m: Monster): boolean {
    return this.clock.is("windup", "act") || this.phase === "enraged" || (this.inner.committed?.(m) ?? false);
  }

  onNotice(m: Monster, world: MonsterWorld): void {
    this.inner.onNotice?.(m, world);
  }

  onHit(m: Monster, world: MonsterWorld): void {
    this.inner.onHit?.(m, world);
  }

  pose(m: Monster): Pose | null {
    return this.inner.pose?.(m) ?? null;
  }

  disguised(m: Monster): boolean {
    return this.inner.disguised?.(m) ?? false;
  }

  drawFloor(g: CanvasRenderingContext2D, m: Monster): void {
    if (this.clock.is("windup", "act")) this.move.drawFloor?.(g, m, this.clock.state as MovePhase, this.clock.progress);
    else this.inner.drawFloor?.(g, m);
  }

  drawBehind(g: CanvasRenderingContext2D, m: Monster): void {
    this.inner.drawBehind?.(g, m);
  }

  /**
   * A signature move never cuts into an attack of the species' brain (a
   * warned attack always happens): it starts when that brain is not
   * committed, with the champion on the ground, fully visible and not
   * hiding, and with the hero in sight (and not in a safe moment,
   * `mayAttack`). It may start while the champion is still dizzy from its
   * own attack: a champion shakes that off early.
   */
  private mayStart(m: Monster, world: MonsterWorld): boolean {
    const busy = (this.inner.committed?.(m) ?? false) || m.z > 0 || m.alpha < 1 || !m.targetable;
    const hiding = this.inner.disguised?.(m) ?? false;
    return world.mayAttack && !busy && !hiding && world.canSee(m.x, m.y, world.hero.x, world.hero.y);
  }

  private startWindup(m: Monster, world: MonsterWorld): void {
    m.stop();
    m.dizzy = false;
    this.clock.go("windup", this.move.windup);
    this.move.begin(m, world, this.phase === "enraged");
  }

  private startRest(m: Monster): void {
    m.stop();
    m.dizzy = true;
    this.clock.go("rest", this.move.rest * REST_SHARE);
  }

  /** The rest is over: the next move takes its turn later, and the species' brain carries on. */
  private finishSignature(m: Monster, world: MonsterWorld): void {
    this.moveIndex++;
    this.backToSpecies(m);
    const [min, max] = this.phase === "fresh" ? RULES.signatureEverySec : this.phase === "riled" ? RULES.riledSignatureEverySec : RULES.enragedSignatureEverySec;
    this.signatureIn = jitter(min, max, world.random);
  }

  private backToSpecies(m: Monster): void {
    this.clock.go("species");
    m.shiver = m.dizzy = false;
  }

  /** Announces the first time its health drops into the riled and the enraged phase. */
  private checkPhase(m: Monster, world: MonsterWorld): void {
    const share = m.hp / m.maxHp;
    const now: Phase = share <= RULES.enragedBelow ? "enraged" : share <= RULES.riledBelow ? "riled" : "fresh";
    if (now === this.phase || this.phase === "enraged") return;
    this.phase = now;
    m.stretch = 0.35;
    m.alert = 0.8;
    world.fx.sfx("bossRoar", { pitch: now === "enraged" ? 1.15 : 1.45, volume: now === "enraged" ? 1 : 0.6 });
    world.fx.shake(ROAR_SHAKE);
    world.fx.floatText(m.x, m.y - m.radius - 18, now === "enraged" ? "ENRAGED!" : "RILED!");
    if (now === "enraged") world.fx.flash(ENRAGE_FLASH_COLOR, 0.25, 0.3);
    // The next signature move comes soon after the roar.
    this.signatureIn = Math.min(this.signatureIn, 1.2);
  }
}
