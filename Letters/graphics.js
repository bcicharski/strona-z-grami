// Słowa i obrazki. Podmiana: nadpisz plik PNG pod tą samą nazwą.
// Większość obrazków pochodzi z innych gier, więc podmieniasz je raz.
// Nowe słowo: dopisz linijkę. Tylko litery A-Z, bez ą, ę, ł itd., najwyżej 9 liter.
const FOOD = "../Pancakes/images/", MAZE = "../Maze/images/", RACE = "../Race/images/", SKY = "../Rocket/images/";
const WORDS = [
  { word: "KOT",       file: FOOD + "customers/cat.png",       emoji: "🐱" },
  { word: "PIES",      file: FOOD + "customers/dog.png",       emoji: "🐶" },
  { word: "BANAN",     file: FOOD + "toppings/banana.png",     emoji: "🍌" },
  { word: "TRUSKAWKA", file: FOOD + "toppings/strawberry.png", emoji: "🍓" },
  { word: "CZEKOLADA", file: FOOD + "toppings/chocolate.png",  emoji: "🍫" },
  { word: "PATELNIA",  file: FOOD + "kitchen/pan.png",         emoji: "🍳" },
  { word: "TALERZ",    file: FOOD + "kitchen/plate.png",       emoji: "🍽️" },
  { word: "KOSZ",      file: FOOD + "kitchen/trash.png",       emoji: "🗑️" },
  { word: "RYBA",      file: MAZE + "treats/fish.png",         emoji: "🐟" },
  { word: "MARCHEWKA", file: MAZE + "treats/carrot.png",       emoji: "🥕" },
  { word: "MOTYL",     file: MAZE + "treats/butterfly.png",    emoji: "🦋" },
  { word: "GWIAZDA",   file: MAZE + "star.png",                emoji: "⭐" },
  { word: "DUCH",      file: MAZE + "ghost.png",               emoji: "👻" },
  { word: "AUTO",      file: RACE + "car.png",                 emoji: "🚗" },
  { word: "MONETA",    file: RACE + "coin.png",                emoji: "🪙" },
  { word: "DRZEWO",    file: RACE + "tree.png",                emoji: "🌳" },
  { word: "SAMOLOT",   file: SKY + "plane.png",                emoji: "✈️" },
  { word: "BALON",     file: SKY + "baloon.png",               emoji: "🎈" },
  { word: "KWIAT",     file: SKY + "flower.png",               emoji: "🌺" }
];
const RUNNERS = ["cat", "dog", "rabbit", "bear", "frog", "pig"].map((n) => ({ file: FOOD + "customers/" + n + ".png", emoji: "🐾" }));
const TURTLE = { file: "images/turtle.png", emoji: "🐢" };
