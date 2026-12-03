console.log("Game loaded")
const map = document.getElementById("map");

let scientist = {
    name: "Miku",
    x: 2,
    y: 5,
    hp: 20,
    movement: 3,
    attack: 5,
    hasMoved: false
};

let daphnia = {
    name: "Daphnia",
    x: 6,
    y: 5,
    hp: 15,
    movement: 2,
    attack: 3
};

let attacking = false;
let selected = false;

function inRange(x, y) {
    let distance = Math.abs(x - scientist.x)
                 + Math.abs(y - scientist.y);

    return distance <= scientist.movement;
}

function inAttackRange(x, y) {
    let distance = Math.abs(x - scientist.x)
                 + Math.abs(y - scientist.y);

    return distance === 1;
}

function attackEnemy() {
    daphnia.hp -= scientist.attack;
    attacking = false;

    console.log("Daphnia HP:", daphnia.hp);

    if (daphnia.hp <= 0) {
        console.log("Daphnia defeated!");
    }

    renderMap();
}


function renderStats() {
    document.getElementById("scientistStats").innerHTML = `
        <h2>${scientist.name}</h2>
        <p>HP: ${scientist.hp}/20</p>
        <p>ATK: ${scientist.attack}</p>
        <p>MOV: ${scientist.movement}</p>
    `;

    document.getElementById("daphniaStats").innerHTML = `
        <h2>${daphnia.name}</h2>
        <p>HP: ${daphnia.hp}/15</p>
        <p>ATK: ${daphnia.attack}</p>
        <p>MOV: ${daphnia.movement}</p>
    `;
}

function enemyDistance() {
    return Math.abs(daphnia.x - scientist.x)
         + Math.abs(daphnia.y - scientist.y);
}


function enemyTurn() {
    if (daphnia.hp <= 0) {
        return;
    }

    for (let i = 0; i < daphnia.movement; i++) {
        if (enemyDistance() <= 1) {
            break;
        }

        if (daphnia.x < scientist.x) {
            daphnia.x++;
        } else if (daphnia.x > scientist.x) {
            daphnia.x--;
        } else if (daphnia.y < scientist.y) {
            daphnia.y++;
        } else if (daphnia.y > scientist.y) {
            daphnia.y--;
        }
    }

    if (enemyDistance() === 1) {
        scientist.hp = Math.max(0, scientist.hp - daphnia.attack);
        console.log("Daphnia attacked!");
    }
}

function checkGameOver() {
    if (daphnia.hp <= 0) {
        document.getElementById("phase").textContent = "Victory!";
        document.getElementById("endTurn").disabled = true;
    } else if (scientist.hp <= 0) {
        document.getElementById("phase").textContent = "Defeat!";
        document.getElementById("endTurn").disabled = true;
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
            if (selected && inRange(x, y) && !scientist.hasMoved
                && !(x === daphnia.x && y === daphnia.y && daphnia.hp > 0)) {
                tile.classList.add("reachable");
                
                //movement event listener
                if (x !== scientist.x || y !== scientist.y) {
                    tile.addEventListener("click", function() {
                        scientist.x = x;
                        scientist.y = y;
                        scientist.hasMoved = true;
                        selected = false;
                        attacking = true;
                        renderMap();
                    });
                }
            }

            if (x === scientist.x && y === scientist.y) {
                tile.classList.add("scientist");

                tile.addEventListener("click", function() {
                    if (!scientist.hasMoved && scientist.hp > 0 && daphnia.hp > 0) {
                        selected = !selected;
                        renderMap();
                    }
                });
            }

            if (x === daphnia.x && y === daphnia.y && daphnia.hp > 0) {
                tile.classList.add("daphnia");

                tile.addEventListener("click", function() {
                    if (attacking && inAttackRange(x, y)) {
                        attackEnemy();
                    }
                });
            }

            if (attacking && inAttackRange(x, y)) {
                tile.classList.add("attackRange");
            }
            map.appendChild(tile);
        }
    }
    renderStats();
    checkGameOver();
}

renderMap();

let turn = 1;

//end turn event listener
document.getElementById("endTurn").addEventListener("click", function() {
    if (scientist.hp <= 0 || daphnia.hp <= 0) {
        return;
    }

    selected = false;
    attacking = false;

    enemyTurn();

    turn++;
    scientist.hasMoved = false;

    document.getElementById("turn").textContent = "Turn " + turn;

    renderMap();
});