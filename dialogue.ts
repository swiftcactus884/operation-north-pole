import { toast } from "./ui";
import * as T from "three";

const lines = {
  street: [
    "Couldn't you have just used a dictionary?",
    "This could have been five lines of Python.",
    "Who approved the railway budget?",
    "It works on my sleigh.",
    "We're still waiting for the production deployment.",
    "I was told this was a spreadsheet job.",
    "The train is O(n). The paperwork is O(no).",
    "I asked for a branch. They sent a whole tree.",
    "The hot chocolate machine takes pull requests.",
    "Have you tried turning Christmas off and on again?",
    "One more meeting and I'm joining the reindeer.",
    "Every time you press Save, a train leaves.",
    "We used to count these by hand.",
    "Management wants the snow in alphabetical order.",
    "The sleigh runs on cookies. So does the website.",
    "The last intern sorted the snowflakes by hand.",
  ],
  fight: [
    "I'm reporting this to Elf Resources!",
    "That's coming out of your Christmas bonus!",
    "I hope your code has a memory leak.",
    "Consider this a breaking change.",
    "Who merged friendly fire?",
    "That was my good hat!",
    "Your pull request has been rejected.",
    "Deploying a hotfix. Well, a cold one.",
    "Snowball fight? I booked this room for stand-up.",
    "There's a snowball in my boot.",
    "Error 404. Mercy not found.",
    "Can we roll back the last ten seconds?",
  ],
  gift: [
    "Careful! This one's fragile.",
    "I've got 47 more deliveries today.",
    "Please don't make me drop production.",
    "This box is full of spare semicolons.",
    "I'm on package delivery. Again.",
    "Somebody ordered a single USB cable.",
    "Do you know how long this bow took?",
    "This one's marked DO NOT SHAKE.",
    "Express delivery. On foot.",
    "These are the dependencies you requested.",
    "I wrapped this one myself!",
    "One more parcel and I get a biscuit.",
  ],
  warning: [
    "Oh dear. He's checked the list twice.",
    "I'd update your CV if I were you.",
    "Santa just asked for your employee number.",
    "Is that sleigh parked outside for you?",
    "Elf Resources is warming up the stamp.",
    "You're on the last page of the nice list.",
    "I think I hear the big boots.",
    "He's bringing wrapping paper. Lots of it.",
    "Quick, look busy!",
    "Who's going to tell Santa?",
  ],
};
type Context = keyof typeof lines;
const decks = new Map<Context, string[]>();
function nextLine(key: Context) {
  let deck = decks.get(key);
  if (!deck) {
    deck = [...lines[key]];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    decks.set(key, deck);
  }
  const line = deck.shift()!;
  deck.push(line);
  return line;
}
type Speaker = {
  p: T.Vector3;
  actor: { obj: T.Object3D };
  gift: T.Object3D;
  angry: boolean;
  down: number;
  stun: number;
};
export function dialogue(
  people: Speaker[],
  pos: T.Vector3,
  clear: (from: T.Vector3, to: T.Vector3) => boolean,
) {
  const bubble = document.getElementById("speech")!,
    point = new T.Vector3();
  let talking: Speaker | undefined,
    remaining = 0,
    wait = 3,
    manual = false;
  function reset() {
    talking = undefined;
    bubble.hidden = true;
    wait = 3;
    manual = false;
  }
  function eligible(n: Speaker, distance: number) {
    return (
      n.actor.obj.visible &&
      !n.down &&
      !n.stun &&
      n.p.distanceToSquared(pos) < distance * distance
    );
  }
  function speak(n: Speaker, warning: boolean) {
    talking = n;
    remaining = 3.6;
    wait = 9 + Math.random() * 5;
    bubble.textContent = nextLine(
      warning
        ? "warning"
        : n.gift.visible
          ? "gift"
          : n.angry
            ? "fight"
            : "street",
    );
  }
  function place(n: Speaker, cam: T.Camera) {
    point.copy(n.p);
    point.y += 2.46;
    if (!clear(cam.position, point)) return false;
    point.project(cam);
    if (
      Math.abs(point.x) > 0.96 ||
      Math.abs(point.y) > 0.86 ||
      Math.abs(point.z) > 1
    )
      return false;
    const x = ((point.x + 1) * innerWidth) / 2,
      y = ((1 - point.y) * innerHeight) / 2;
    if (y < 100 || (y < 220 && (x < 330 || x > innerWidth - 265))) return false;
    const center = T.MathUtils.clamp(x, 132, innerWidth - 132);
    bubble.style.left = center + "px";
    bubble.style.top = y + "px";
    bubble.style.setProperty("--tail", x - center + "px");
    return true;
  }
  function tick(cam: T.Camera, dt: number, warning: boolean) {
    cam.updateMatrixWorld();
    wait -= dt;
    remaining -= dt;
    if (
      talking &&
      (remaining <= 0 || !eligible(talking, 14) || !place(talking, cam))
    )
      talking = undefined;
    if (manual || (!talking && wait <= 0)) {
      const candidates = people
        .filter((n) => eligible(n, manual ? 9 : 12))
        .sort(
          (a, b) => a.p.distanceToSquared(pos) - b.p.distanceToSquared(pos),
        );
      const selected = candidates.find((n) => place(n, cam));
      if (selected) speak(selected, warning);
      else {
        if (manual) toast("Face a nearby elf to chat.");
        wait = 1;
      }
      manual = false;
    }
    bubble.hidden = !talking;
  }
  return {
    tick,
    reset,
    request() {
      manual = true;
    },
  };
}
