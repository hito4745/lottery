export const sumNumbers = (numbers) => {
  return numbers.reduce((acc, num) => acc + num, 0);
};

export const generateRandomNumbers = (count, min, max) => {
  const numbers = [];
  while (numbers.length < count) {
    const num = Math.floor(Math.random() * (max - min + 1)) + min;
    if (!numbers.includes(num)) numbers.push(num);
  }
  return numbers.sort((a, b) => a - b);
};