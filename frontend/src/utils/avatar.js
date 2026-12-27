export const ANIMAL_AVATARS = [
  { id: "fox", name: "Fox", url: "/avatars/fox.webp" },
  { id: "panda", name: "Panda", url: "/avatars/panda.webp" },
  { id: "tiger", name: "Tiger", url: "/avatars/tiger.webp" },
  { id: "koala", name: "Koala", url: "/avatars/koala.webp" },
  { id: "lion", name: "Lion", url: "/avatars/lion.webp" },
  { id: "bear", name: "Bear", url: "/avatars/bear.webp" },
  { id: "rabbit", name: "Rabbit", url: "/avatars/rabbit.webp" },
  { id: "cat", name: "Cat", url: "/avatars/cat.webp" },
  { id: "dog", name: "Dog", url: "/avatars/dog.webp" },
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
