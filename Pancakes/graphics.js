// Lista grafik gry. Żeby podmienić obrazek, nadpisz plik PNG w images/ (nazwa bez zmian).
// Żeby dodać klienta albo składnik, wgraj plik i dopisz tu linijkę.
// emoji to zapas: pokaże się, gdy pliku brakuje.
const CUSTOMERS = [
  { name: "Kot",    file: "images/customers/cat.png",    emoji: "🐱" },
  { name: "Pies",   file: "images/customers/dog.png",    emoji: "🐶" },
  { name: "Królik", file: "images/customers/rabbit.png", emoji: "🐰" },
  { name: "Miś",    file: "images/customers/bear.png",   emoji: "🐻" },
  { name: "Żaba",   file: "images/customers/frog.png",   emoji: "🐸" },
  { name: "Świnka", file: "images/customers/pig.png",    emoji: "🐷" }
];

const TOPPINGS = [
  { name: "Truskawka", file: "images/toppings/strawberry.png", emoji: "🍓" },
  { name: "Banan",     file: "images/toppings/banana.png",     emoji: "🍌" },
  { name: "Borówka",   file: "images/toppings/blueberry.png",  emoji: "🫐" },
  { name: "Czekolada", file: "images/toppings/chocolate.png",  emoji: "🍫" },
  { name: "Śmietana",  file: "images/toppings/cream.png",      emoji: "🍦" }
];

const KITCHEN = {
  batter:       { name: "Ciasto",             file: "images/kitchen/batter.png",        emoji: "🥣" },
  pan:          { name: "Patelnia",           file: "images/kitchen/pan.png",           emoji: "🍳" },
  pancakeRaw:   { name: "Surowy naleśnik",    file: "images/kitchen/pancake-raw.png",   emoji: "⚪" },
  pancake:      { name: "Naleśnik",           file: "images/kitchen/pancake.png",       emoji: "🥞" },
  pancakeBurnt: { name: "Przypalony naleśnik", file: "images/kitchen/pancake-burnt.png", emoji: "⚫" },
  plate:        { name: "Talerz",             file: "images/kitchen/plate.png",         emoji: "🍽️" },
  trash:        { name: "Kosz",               file: "images/kitchen/trash.png",         emoji: "🗑️" }
};
