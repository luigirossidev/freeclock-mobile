import { MelodyItem } from '../models/device-config.model';

/**
 * Melodie del firmware FreeClock, usate quando il dispositivo non restituisce la lista
 * (firmware precedenti alla 2.2.0: la lista completa supera i 512 byte di BLE e arriva troncata).
 */
export const FALLBACK_MELODIES: MelodyItem[] = [
  { i:  0, n: 'Baby Elephant Walk' },
  { i:  1, n: 'Brahms Lullaby' },
  { i:  2, n: 'Doom E1M1' },
  { i:  3, n: 'Fur Elise' },
  { i:  4, n: 'Game of Thrones' },
  { i:  5, n: 'Happy Birthday' },
  { i:  6, n: 'Harry Potter Theme' },
  { i:  7, n: 'Imperial March' },
  { i:  8, n: 'Keyboard Cat' },
  { i:  9, n: 'Merry Christmas' },
  { i: 10, n: 'Minuet in G' },
  { i: 11, n: 'Never Gonna Give You Up' },
  { i: 12, n: 'Nokia Ringtone' },
  { i: 13, n: 'Ode to Joy' },
  { i: 14, n: 'Pac-Man' },
  { i: 15, n: 'Pink Panther' },
  { i: 16, n: 'Silent Night' },
  { i: 17, n: 'Star Trek Intro' },
  { i: 18, n: 'Star Wars Theme' },
  { i: 19, n: 'Super Mario Bros' },
  { i: 20, n: 'Take On Me' },
  { i: 21, n: 'Tetris Theme' },
  { i: 22, n: 'The Godfather' },
  { i: 23, n: 'Zelda Lullaby' },
  { i: 24, n: 'Zelda Theme' },
  { i: 25, n: 'Rose Rosse' },
  { i: 26, n: 'The Flintstones' },
  { i: 27, n: 'Berverly Hills Cop Jingle' },
];
