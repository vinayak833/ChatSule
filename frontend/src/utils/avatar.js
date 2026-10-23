export const ANIMAL_AVATARS = [
  { id: "fox", name: "Fox", url: "https://images.avataranimals.com/animals/transparent/fox.webp" },
  { id: "panda", name: "Panda", url: "https://images.avataranimals.com/animals/transparent/panda.webp" },
  { id: "tiger", name: "Tiger", url: "https://images.avataranimals.com/animals/transparent/tiger.webp" },
  { id: "koala", name: "Koala", url: "https://images.avataranimals.com/animals/transparent/koala.webp" },
  { id: "lion", name: "Lion", url: "https://images.avataranimals.com/animals/transparent/lion.webp" },
  { id: "bear", name: "Bear", url: "https://images.avataranimals.com/animals/transparent/bear.webp" },
  { id: "rabbit", name: "Rabbit", url: "https://images.avataranimals.com/animals/transparent/rabbit.webp" },
  { id: "cat", name: "Cat", url: "https://images.avataranimals.com/animals/transparent/cat.webp" },
  { id: "dog", name: "Dog", url: "https://images.avataranimals.com/animals/transparent/dog.webp" },
];

export const ANIMAL_AVATAR_URLS = ANIMAL_AVATARS.map((a) => a.url);

export function getAnimalAvatar(seed = "fox") {
  if (!seed) return ANIMAL_AVATARS[0].url;
  let hash = 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % ANIMAL_AVATARS.length;
  return ANIMAL_AVATARS[index].url;
}
