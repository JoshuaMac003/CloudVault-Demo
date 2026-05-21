export const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

export const randomDelay = (min = 280, max = 720) =>
  delay(min + Math.floor(Math.random() * (max - min)));
