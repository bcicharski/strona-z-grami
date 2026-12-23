// Lista grafik gry. Podmiana: nadpisz plik PNG pod tą samą nazwą.
// Zwierzaki są wspólne z Naleśnikarnią, więc podmieniasz je raz.
const ANIMALS_DIR = "../Pancakes/images/customers/";
// Każdy zwierzak idzie po swój smakołyk
const HEROES = [
  { name: "Królik", file: ANIMALS_DIR + "rabbit.png", emoji: "🐰", treat: { name: "marchewki", file: "images/treats/carrot.png",    emoji: "🥕" } },
  { name: "Kot",    file: ANIMALS_DIR + "cat.png",    emoji: "🐱", treat: { name: "ryby",      file: "images/treats/fish.png",      emoji: "🐟" } },
  { name: "Pies",   file: ANIMALS_DIR + "dog.png",    emoji: "🐶", treat: { name: "kości",     file: "images/treats/bone.png",      emoji: "🦴" } },
  { name: "Miś",    file: ANIMALS_DIR + "bear.png",   emoji: "🐻", treat: { name: "miodu",     file: "images/treats/honey.png",     emoji: "🍯" } },
  { name: "Żaba",   file: ANIMALS_DIR + "frog.png",   emoji: "🐸", treat: { name: "motyla",    file: "images/treats/butterfly.png", emoji: "🦋" } },
  { name: "Świnka", file: ANIMALS_DIR + "pig.png",    emoji: "🐷", treat: { name: "jabłka",    file: "images/treats/apple.png",     emoji: "🍎" } }
];
const STAR = { file: "images/star.png", emoji: "⭐" };
const GHOST = { file: "images/ghost.png", emoji: "👻" };
