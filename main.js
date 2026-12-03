console.log("Game loaded")
const map = document.getElementById("map");
const toxicants = {
    "Ethanol": {
        before: [242, 240],
        after: [65, 69],
        range: 1,
        uses: 2
    },
    "Club Soda": {
        before: [208, 216],
        after: [190, 194],
        range: 3,
        uses: Infinity
    },
    "Cocktail": {
        before: [230, 206],
        after: [92, 122],
        range: 2,
        uses: 3
    }
};

let scientists = [
    {
        name: "Miku",
        sprite: "img/miku-overworld.png",
        combatSprite: "img/miku-combat.png",
        x: 2,
        y: 5,
        hp: 20,
        maxHp: 20,
        movement: 3,
        weapons: ["Ethanol", "Club Soda"],
        weapon: "Ethanol",
        hasMoved: false,
        hasActed: false
    },
    {
        name: "Teto",
        sprite: "img/teto-overworld.png",
        combatSprite: "img/teto-combat.png",
        x: 2,
        y: 7,
        hp: 25,
        maxHp: 25,
        movement: 2,
        weapons: ["Cocktail"],
        weapon: "Cocktail",
        hasMoved: false,
        hasActed: false
    }
];

let scientist = scientists[0];

let daphnias = [
    {
        name: "Daphnia 1",
        sprite: "img/daphnia.svg",
        x: 6,
        y: 5,
        hp: 241,
        maxHp: 241,
        movement: 2,
        attack: 3
    },
    {
        name: "Daphnia 2",
        sprite: "img/daphnia.svg",
        x: 8,
        y: 2,
        hp: 212,
        maxHp: 212,
        movement: 2,
        attack: 3
    },
    {
        name: "Daphnia 3",
        sprite: "img/daphnia.svg",
        x: 8,
        y: 8,
        hp: 218,
        maxHp: 218,
        movement: 2,
        attack: 3
    }
];

let daphnia = daphnias[0];

let attacking = false;
let selected = false;

let busy = false;

const portraits = {
    "Miku": {
        open: "img/portraits/miku-open.png",
        close: "img/portraits/miku-close.png"
    },
    "Teto": {
        open: "img/portraits/teto-open.png",
        close: "img/portraits/teto-close.png"
    }
};

const introScript = [
    { speaker: "Miku", text: "Have you seen my three pet Daphnia anywhere?" },
    { speaker: "Teto", text: "Do you think that I think that you'd think I know what a Daphnia is?" },
    { speaker: "Teto", text: "You think that?" },
    { speaker: "Miku", text: "Weird... I also just so happen to lose track of my 50 pound jug of creatine..." },
    { speaker: "Daphnia", text: "Scrraaawwww!"},
    { speaker: "Teto", text: "My God, they're swole as hell!" },
    { speaker: "Miku", text: "Did you read the lab documentation? We can slow their heart-rate with ethanol." },
    { speaker: "Teto", text: "Yeah, looks like we don't have very much. I'll dilute my supply with some Club Soda, " },
    { speaker: "Miku", text: "Be careful." }
];

const victoryScript = [
    { speaker: "Teto", text: "And this water has been flea-ed!" },
    { speaker: "Miku", text: "Do you ever think that this experiment was kind of like unethical. Like we just killed things smaller than us to learn basically nothing." },
    { speaker: "Teto", text: "That too!" },
];

const defeatScript = [
    { speaker: "Miku", text: "...They're... too... yolked..." }
];

function average(values) {
    let total = 0;

    for (let value of values) {
        total += value;
    }

    return total / values.length;
}

function weaponDamage(weapon) {
    let toxicant = toxicants[weapon];

    let before = average(toxicant.before);
    let after = average(toxicant.after);

    return before - after;
}

function inRange(x, y) {
    let distance = Math.abs(x - scientist.x)
                 + Math.abs(y - scientist.y);

    return distance <= scientist.movement;
}

function inAttackRange(x, y) {
    if (toxicants[scientist.weapon].uses <= 0) {
        return false;
    }

    let distance = Math.abs(x - scientist.x)
                 + Math.abs(y - scientist.y);

    return distance >= 1
        && distance <= toxicants[scientist.weapon].range;
}


//pauses an async function for ms milliseconds. use it as: await wait(500);
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}


async function playAnimation(element, className) {
    element.classList.add(className);

    let duration = 500;

    if (className === "hit") {
        duration = 400;
    } else if (className === "show") {
        duration = 1000;
    }

    await wait(duration);

    element.classList.remove(className);
}


function setBusy(value) {
    busy = value;
    document.getElementById("game").classList.toggle("busy", value);
}


function createUnitSprites() {
    const layer = document.getElementById("units");

    for (let unit of scientists.concat(daphnias)) {
        const element = document.createElement("div");
        element.classList.add("unit", "sprite");

        if (daphnias.includes(unit)) {
            element.classList.add("idleSheet");
        }

        element.style.backgroundImage = `url(${unit.sprite})`;

        unit.element = element;
        layer.appendChild(element);
    }

    renderUnits();
}

//moves every sprite to where its unit is, and grays out / hides units
function renderUnits() {
    for (let unit of scientists.concat(daphnias)) {
        unit.element.style.transform = `translate(${unit.x * 48}px, ${unit.y * 48}px)`;
        unit.element.classList.toggle("spent", unit.hasActed === true);
        unit.element.classList.toggle("dead", unit.hp <= 0);
    }
}

//walks a unit to (x, y) one tile at a time: left/right first, then up/down.
//each step waits 120ms, the same length as the .unit transition in main.css
async function moveUnit(unit, x, y) {
    while (unit.x !== x) {
        unit.x += Math.sign(x - unit.x);
        renderMap();
        await wait(120);
    }

    while (unit.y !== y) {
        unit.y += Math.sign(y - unit.y);
        renderMap();
        await wait(120);
    }
}


//daphnia hp is heart rate, so label it BPM like the sidebar does
function hpLabel(unit) {
    if (daphnias.includes(unit)) {
        return "BPM";
    }

    return "HP";
}

//fills in one side of the battle screen ("Left" or "Right") with a unit's info
function fillBattleSide(side, unit) {
    const sprite = document.querySelector(`#fighter${side} .battleSprite`);
    const card = document.getElementById("card" + side);
    const fill = card.querySelector(".hpFill");

    sprite.style.backgroundImage =
        `url(${unit.combatSprite || unit.sprite})`;

    sprite.classList.add("sprite");
    sprite.classList.toggle("idleSheet", daphnias.includes(unit));

    card.querySelector(".battleName").textContent = unit.name;
    card.querySelector(".hpText").textContent =
        `${hpLabel(unit)}: ${unit.hp}/${unit.maxHp}`;

    //set the starting bar width without animating it.
    //reading offsetWidth forces the browser to apply the width right now,
    //before "instant" is removed, otherwise it would still animate
    fill.classList.add("instant");
    fill.style.width = (unit.hp / unit.maxHp * 100) + "%";
    fill.offsetWidth;
    fill.classList.remove("instant");
}

//plays one attack on the battle screen.
//the damage is applied in the middle of the animation, at the moment the attacker hits
async function playBattle(attacker, defender, damage) {
    //daphnia always stand on the left, scientists on the right
    let attackerIsDaphnia = daphnias.includes(attacker);
    let attackerSide = attackerIsDaphnia ? "Left" : "Right";
    let defenderSide = attackerIsDaphnia ? "Right" : "Left";
    let lunge = attackerIsDaphnia ? "lungeRight" : "lungeLeft";

    fillBattleSide(attackerSide, attacker);
    fillBattleSide(defenderSide, defender);

    const battle = document.getElementById("battle");
    battle.classList.remove("hidden");
    await wait(400);

    //start the lunge but don't wait for it yet
    let lunging = playAnimation(document.getElementById("fighter" + attackerSide), lunge);

    //halfway through the lunge is when the attacker touches the defender
    await wait(250);

    //apply the damage right now
    let before = defender.hp;
    defender.hp = Math.max(0, defender.hp - damage);

    //the bar drains because of the width transition on .hpFill
    const card = document.getElementById("card" + defenderSide);
    card.querySelector(".hpFill").style.width = (defender.hp / defender.maxHp * 100) + "%";
    card.querySelector(".hpText").textContent =
        `${hpLabel(defender)}: ${before} → ${defender.hp}`;

    const number = document.getElementById("damageNumber");
    number.textContent = "-" + Math.round(damage);

    //shake + flash the defender and float the number up at the same time,
    //then wait for all three (and the lunge) to finish
    await Promise.all([
        lunging,
        playAnimation(document.getElementById("fighter" + defenderSide), "hit"),
        playAnimation(number, "show")
    ]);

    //let the player read the result
    await wait(700);
    battle.classList.add("hidden");
}


//shows a script line by line with a typing effect.
//clicking while text is typing finishes the line, clicking again goes to the next one.
//resolves when the last line is clicked away, so you can: await showDialogue(introScript);
function showDialogue(lines) {
    return new Promise(function(resolve) {
        const box = document.getElementById("dialogue");
        const left = document.getElementById("portraitLeft");
        const right = document.getElementById("portraitRight");

        let index = 0;
        let typing = null;

        function updateMouth(speaker, frame) {
            let art = portraits[speaker];

            if (!art) {
                return;
            }

            let portrait = speaker === "Teto" ? left : right;

            portrait.style.backgroundImage =
                `url(${art[frame]})`;
        }

        function showLine() {
            let current = lines[index];
            let shown = 0;

            updateMouth("Teto", "close");
            updateMouth("Miku", "close");

            left.classList.toggle(
                "active", current.speaker === "Teto"
            );

            right.classList.toggle(
                "active", current.speaker === "Miku"
            );

            document.getElementById("speaker").textContent =
                current.speaker;

            document.getElementById("line").textContent = "";

            document.getElementById("next").style.visibility =
                "hidden";

            typing = setInterval(function() {
                shown++;

                document.getElementById("line").textContent =
                    current.text.slice(0, shown);

                let frame = Math.floor(shown / 5) % 2 === 0
                    ? "open"
                    : "close";

                updateMouth(current.speaker, frame);

                if (shown >= current.text.length) {
                    finishTyping();
                }
            }, 25);
        }

        function finishTyping() {
            clearInterval(typing);
            typing = null;

            let current = lines[index];

            document.getElementById("line").textContent =
                current.text;

            updateMouth(current.speaker, "close");

            document.getElementById("next").style.visibility =
                "visible";
        }

        function advance() {
            if (typing !== null) {
                finishTyping();
                return;
            }

            index++;

            if (index < lines.length) {
                showLine();
            } else {
                box.classList.add("hidden");
                box.removeEventListener("click", advance);
                resolve();
            }
        }

        box.addEventListener("click", advance);
        box.classList.remove("hidden");
        showLine();
    });
}

// ---------- attacking ----------


//goes down inside playBattle instead of here
async function attackEnemy() {
    if (busy || !selected || !attacking || scientist.hasActed
        || scientist.hp <= 0 || daphnia.hp <= 0
        || !inAttackRange(daphnia.x, daphnia.y)) {
        return;
    }

    let weapon = toxicants[scientist.weapon];

    if (weapon.uses <= 0) {
        return;
    }

    weapon.uses--;

    let damage = weaponDamage(scientist.weapon);

    setBusy(true);

    //clear the red attack range before the battle screen opens
    attacking = false;
    renderMap();

    await playBattle(scientist, daphnia, damage);

    scientist.hasActed = true;
    scientist.hasMoved = true;
    selected = false;

    renderMap();

    if (victory()) {
        await showDialogue(victoryScript);
    }

    //unlock before checkEndTurn, because it might press End Turn,
    //and End Turn ignores clicks while busy
    setBusy(false);
    checkEndTurn();
}


function renderWeapons() {
    const selector = document.getElementById("weaponSelect");

    selector.innerHTML = "";

    for (let weapon of scientist.weapons) {
        const option = document.createElement("option");

        option.value = weapon;
        let uses = toxicants[weapon].uses;

        if (uses === Infinity) {
            option.textContent = weapon + " (∞)";
        } else {
            option.textContent = weapon + " (" + uses + ")";
        }

        option.disabled = uses <= 0;

        selector.appendChild(option);
    }

    selector.value = scientist.weapon;

    selector.disabled = !selected || scientist.hasActed;
}

function renderStats() {
    document.getElementById("scientistStats").innerHTML = `
        <h2>${scientist.name}</h2>
        <p>HP: ${scientist.hp}/${scientist.maxHp}</p>
        <p>Weapon: ${scientist.weapon}</p>
        <p>ATK: ${weaponDamage(scientist.weapon)}</p>
        <p>RNG: ${toxicants[scientist.weapon].range}</p>
        <p>MOV: ${scientist.movement}</p>
    `;

    document.getElementById("daphniaStats").innerHTML = `
        <h2>${daphnia.name}</h2>
        <p>BPM: ${daphnia.hp}/${daphnia.maxHp}</p>
        <p>ATK: ${daphnia.attack}</p>
        <p>MOV: ${daphnia.movement}</p>
    `;
}

function unitDistance(a, b) {
    return Math.abs(a.x - b.x)
         + Math.abs(a.y - b.y);
}



//before the next one starts. same targeting and movement rules as before
async function enemyTurn() {
    for (let enemy of daphnias) {
        if (enemy.hp <= 0) {
            continue;
        }

        let target = null;

        for (let unit of scientists) {
            if (unit.hp > 0) {
                if (target === null ||
                    unitDistance(enemy, unit) < unitDistance(enemy, target)) {
                    target = unit;
                }
            }
        }

        if (target === null) {
            return;
        }

        for (let i = 0; i < enemy.movement; i++) {
            if (unitDistance(enemy, target) <= 1) {
                break;
            }

            let nextX = enemy.x + Math.sign(target.x - enemy.x);
            let nextY = enemy.y + Math.sign(target.y - enemy.y);

            if (nextX !== enemy.x && !occupied(nextX, enemy.y)) {
                enemy.x = nextX;
            } else if (nextY !== enemy.y && !occupied(enemy.x, nextY)) {
                enemy.y = nextY;
            } else {
                break;
            }


            renderMap();
            await wait(120);
        }

        if (unitDistance(enemy, target) === 1) {
            await playBattle(enemy, target, enemy.attack);
            renderMap();
        }

        //short pause so you can tell the daphnia apart
        await wait(250);
    }
}

function victory() {
    return daphnias.every(enemy => enemy.hp <= 0);
}

function defeat() {
    return scientists.every(unit => unit.hp <= 0);
}

function checkGameOver() {
    if (victory()) {
        document.getElementById("phase").textContent = "Victory!";
        document.getElementById("endTurn").disabled = true;
    } else if (defeat()) {
        document.getElementById("phase").textContent = "Defeat!";
        document.getElementById("endTurn").disabled = true;
    }
}

function occupied(x, y) {
    for (let unit of scientists) {
        if (unit.x === x && unit.y === y && unit.hp > 0) {
            return true;
        }
    }

    for (let enemy of daphnias) {
        if (enemy.x === x && enemy.y === y && enemy.hp > 0) {
            return true;
        }
    }

    return false;
}

function checkEndTurn() {
    if (victory() || defeat()) {
        return;
    }

    if (scientists.every(unit => unit.hasActed || unit.hp <= 0)) {
        document.getElementById("endTurn").click();
    }
}

function renderMap() {
    map.innerHTML = "";

    //draw map
    for (let y = 0; y < 10; y++) {
        for (let x = 0; x < 10; x++) {
            const tile = document.createElement("div");
            tile.classList.add("tile");

            //movement condition
            if (selected && !attacking && inRange(x, y)
                && !scientist.hasMoved && !scientist.hasActed
                && !occupied(x, y)) {

                tile.classList.add("reachable");

             
                //hasMoved is set first so the blue tiles disappear during the walk
                tile.addEventListener("click", async function() {
                    if (busy) {
                        return;
                    }

                    setBusy(true);
                    scientist.hasMoved = true;
                    attacking = false;

                    await moveUnit(scientist, x, y);

                    selected = true;
                    setBusy(false);
                    renderMap();
                });
            }

            for (let unit of scientists) {
                if (x === unit.x && y === unit.y && unit.hp > 0) {
                    tile.classList.add("scientist");
        

                    if (selected && scientist === unit) {
                        tile.classList.add("selected");
                    }

                    if (unit.hasActed) {
                        tile.classList.add("acted");
                    }

                    tile.addEventListener("click", function() {
                        if (!busy && !unit.hasActed && !victory() && !defeat()) {
                            selected = scientist !== unit || !selected;
                            scientist = unit;
                            attacking = false;
                            renderMap();
                        }
                    });
                }
            }

            for (let enemy of daphnias) {
                if (x === enemy.x && y === enemy.y && enemy.hp > 0) {
                    tile.classList.add("daphnia");
                  

                    tile.addEventListener("click", function() {
                        if (busy) {
                            return;
                        }

                        daphnia = enemy;

                        if (attacking && inAttackRange(x, y)) {
                            attackEnemy();
                        } else {
                            renderMap();
                        }
                    });
                }
            }

            if (attacking && inAttackRange(x, y)) {
                tile.classList.add("attackRange");
            }
            map.appendChild(tile);
        }
    }
    renderUnits();
    renderStats();
    renderWeapons();
    checkGameOver();
}

createUnitSprites();
renderMap();

let turn = 1;

//end turn event listener
document.getElementById("endTurn").addEventListener("click", async function() {
    if (busy || victory() || defeat()) {
        return;
    }

    setBusy(true);

    selected = false;
    attacking = false;

    document.getElementById("phase").textContent = "Daphnia Phase";
    renderMap();

    await enemyTurn();

    turn++;

    for (let unit of scientists) {
        unit.hasMoved = false;
        unit.hasActed = false;
    }

    document.getElementById("turn").textContent = "Turn " + turn;
    document.getElementById("phase").textContent = "Scientist Phase";

    //renderMap runs checkGameOver, which changes the phase text to Defeat! if needed
    renderMap();

    if (defeat()) {
        await showDialogue(defeatScript);
    }

    setBusy(false);
});

//attack event listener
document.getElementById("attack").addEventListener("click", function() {
    if (!busy && selected && !scientist.hasActed && !victory() && !defeat()) {
        attacking = !attacking;
        renderMap();
    }
});

//wait event listener
document.getElementById("wait").addEventListener("click", function() {
    if (!busy && selected && !scientist.hasActed && !victory() && !defeat()) {
        scientist.hasActed = true;
        scientist.hasMoved = true;
        selected = false;
        attacking = false;

        renderMap();
        checkEndTurn();
    }
});

document.getElementById("weaponSelect").addEventListener("change", function() {
    if (!busy && selected && !scientist.hasActed) {
        scientist.weapon = this.value;
        renderMap();
    }
});

async function startGame() {
    setBusy(true);
    await showDialogue(introScript);
    setBusy(false);
}

startGame();
