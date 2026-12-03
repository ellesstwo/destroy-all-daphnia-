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
        x: 6,
        y: 5,
        hp: 241,
        maxHp: 241,
        movement: 2,
        attack: 3
    },
    {
        name: "Daphnia 2",
        x: 8,
        y: 2,
        hp: 212,
        maxHp: 212,
        movement: 2,
        attack: 3
    },
    {
        name: "Daphnia 3",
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

function attackEnemy() {
    if (!selected || !attacking || scientist.hasActed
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

    daphnia.hp = Math.max(0, daphnia.hp - damage);

    scientist.hasActed = true;
    scientist.hasMoved = true;
    attacking = false;
    selected = false;

    renderMap();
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


function enemyTurn() {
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
        }

        if (unitDistance(enemy, target) === 1) {
            target.hp = Math.max(0, target.hp - enemy.attack);
        }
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

                tile.addEventListener("click", function() {
                    scientist.x = x;
                    scientist.y = y;
                    scientist.hasMoved = true;
                    selected = true;
                    attacking = false;
                    renderMap();
                });
            }

            for (let unit of scientists) {
                if (x === unit.x && y === unit.y && unit.hp > 0) {
                    tile.classList.add("scientist");
                    tile.textContent = unit.name[0];

                    if (selected && scientist === unit) {
                        tile.classList.add("selected");
                    }

                    if (unit.hasActed) {
                        tile.classList.add("acted");
                    }

                    tile.addEventListener("click", function() {
                        if (!unit.hasActed && !victory() && !defeat()) {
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
                    tile.textContent = "D";

                    tile.addEventListener("click", function() {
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
    renderStats();
    renderWeapons();
    checkGameOver();
}

renderMap();

let turn = 1;

//end turn event listener
document.getElementById("endTurn").addEventListener("click", function() {
    if (victory() || defeat()) {
        return;
    }

    selected = false;
    attacking = false;

    enemyTurn();

    turn++;

    for (let unit of scientists) {
        unit.hasMoved = false;
        unit.hasActed = false;
    }

    document.getElementById("turn").textContent = "Turn " + turn;

    renderMap();
});

//attack event listener
document.getElementById("attack").addEventListener("click", function() {
    if (selected && !scientist.hasActed && !victory() && !defeat()) {
        attacking = !attacking;
        renderMap();
    }
});

//wait event listener
document.getElementById("wait").addEventListener("click", function() {
    if (selected && !scientist.hasActed && !victory() && !defeat()) {
        scientist.hasActed = true;
        scientist.hasMoved = true;
        selected = false;
        attacking = false;

        renderMap();
        checkEndTurn();
    }
});

document.getElementById("weaponSelect").addEventListener("change", function() {
    if (selected && !scientist.hasActed) {
        scientist.weapon = this.value;
        renderMap();
    }
});