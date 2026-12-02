(() => {
  const byId = id => document.getElementById(id);
  const pickers = document.querySelectorAll("[data-game]");
  const answers = byId("puzzle-answers");
  const feedback = byId("puzzle-feedback");
  const next = byId("puzzle-next");
  const hint = byId("puzzle-hint");
  const random = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
  let game = "bluff";
  let showHint;
  let lastKind = -1;

  function button(label, action) {
    const key = document.createElement("button");
    key.type = "button";
    key.textContent = label;
    key.addEventListener("click", action);
    answers.append(key);
  }

  function finish(message, happy) {
    feedback.textContent = message;
    byId("puzzle-face").textContent = happy ? "⌒‿⌒" : "•ᴗ•";
    next.focus({ preventScroll: true });
    for (const key of answers.children) key.disabled = true;
    hint.disabled = true;
  }

  function bluff() {
    const a = random(2, 9), b = random(2, 8);
    const claims = [
      [`(${a} + ${b})²`, (a+b)**2, a*a+b*b, "Add inside the brackets first."],
      [`−${a}²`, -(a*a), a*a, "The exponent applies before the minus sign."],
      [`${a} + 2 × ${b}`, a+2*b, (a+2)*b, "Multiply before adding."],
      [`√(${a*a} + ${2*a+1})`, a+1, a+2, "Add inside the root, then find the positive square root."]
    ];
    lastKind = (lastKind + random(1, claims.length - 1)) % claims.length;
    const [expression, correct, wrong, tip] = claims[lastKind];
    const honest = random(0, 1) === 1;
    byId("puzzle-display").textContent = expression + " = " + (honest ? correct : wrong);
    byId("puzzle-prompt").textContent = "My calculator insists this is right. Do you believe it?";
    showHint = () => tip;
    function guess(believe) {
      const verdict = believe === honest ? "You read it right!" : honest ? "The calculator was telling the truth." : "That was a bluff!";
      finish(`${verdict} ${tip} ${expression} = ${correct}.`, believe === honest);
    }
    button("I believe it", () => guess(true));
    button("Bluff!", () => guess(false));
  }

  function target() {
    const start = random(3, 12);
    const ops = [
      { label: "+ 3", run: n => n + 3 },
      { label: "× 2", run: n => n * 2 },
      { label: "− 2", run: n => n - 2 }
    ];
    const first = ops[random(0, 2)], second = ops[random(0, 2)];
    const goal = second.run(first.run(start));
    let current = start, moves = 0;
    function refresh() {
      byId("puzzle-display").textContent = current + " → " + goal;
      byId("puzzle-prompt").textContent = `Reach ${goal} from ${current}. ${2-moves} ${moves ? "move" : "moves"} left.`;
    }
    showHint = () => {
      if (!moves) return "One possible first move is " + first.label + ".";
      const choice = ops.find(op => op.run(current) === goal);
      return choice ? "Try " + choice.label + " from here." : "This path is a dead end. Try again from the starting number.";
    };
    for (const op of ops) button(op.label, () => {
      current = op.run(current);
      moves++;
      feedback.textContent = "";
      refresh();
      if (moves === 2) {
        byId("puzzle-prompt").textContent = "Both moves used.";
        finish(current === goal ? "Bullseye! You landed exactly on the target." : `So close! One route from ${start} is ${first.label}, then ${second.label}.`, current === goal);
      }
    });
    button("Start over", () => { current = start; moves = 0; feedback.textContent = ""; refresh(); });
    refresh();
  }

  function deal() {
    answers.replaceChildren();
    feedback.textContent = "";
    hint.disabled = false;
    byId("puzzle-face").textContent = "•‿•";
    byId("puzzle-name").textContent = game === "bluff" ? "Calculator bluff" : "Target number";
    if (game === "bluff") bluff(); else target();
  }
  for (const picker of pickers) picker.addEventListener("click", () => {
    game = picker.dataset.game;
    for (const item of pickers) item.setAttribute("aria-pressed", String(item === picker));
    deal();
  });
  hint.addEventListener("click", () => feedback.textContent = showHint());
  next.addEventListener("click", () => { deal(); answers.firstElementChild.focus({preventScroll:true}); });
  deal();
})();
