export const headIds = [536, 345, 529, 430, 273, 514, 523, 518, 278, 343, 346, 450, 420, 497, 508];
export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pageSize = 72;

// Back/forward should restore the browsing position, even without the browser's page cache.
export function shouldPlayOpening({ search, hash }, navigationType, reducedMotion) {
  if (reducedMotion || search || navigationType === 'back_forward') return false;
  // Following the gallery link goes straight to the wall. Refreshing it restarts the film.
  return !hash || (hash === '#gallery' && navigationType === 'reload');
}

export function wallOrder(cases) {
  const remaining = new Map(cases.map((item) => [item.id, item]));
  const lead = headIds.map((id) => remaining.get(id)).filter(Boolean);
  for (const item of lead) remaining.delete(item.id);
  return [...lead, ...remaining.values()];
}

export function matches(item, category, style, scene, query) {
  if (
    (category !== 'All' && category !== item.category) ||
    (style !== 'All' && !item.styles.includes(style)) ||
    (scene !== 'All' && !item.scenes.includes(scene))
  )
    return false;
  const term = query.trim().toLowerCase();
  if (/^#\d+$/.test(term)) return String(item.id) === term.slice(1);
  return (
    !term ||
    [item.id, item.title, item.category, item.prompt, item.sourceLabel].join(' ').toLowerCase().includes(term)
  );
}
// Fixed per artwork so filtering never changes its reveal.
const effects = new Map();
// prettier-ignore
for (const id of [31, 33, 37, 40, 44, 52, 103, 116, 123, 127, 141, 147, 175, 189, 199, 205, 212, 219, 226, 238, 246, 265, 271, 284, 300, 318, 338, 347, 357, 368, 372, 382, 388, 392, 398, 405, 413, 421, 428, 442, 448, 455, 466, 472, 476, 480, 488, 501, 507, 520, 525, 535, 536, 549]) effects.set(id, "arc");
// prettier-ignore
for (const id of [1, 9, 11, 16, 20, 48, 64, 70, 76, 83, 90, 94, 101, 110, 124, 133, 140, 142, 156, 160, 178, 184, 192, 201, 211, 220, 228, 236, 244, 248, 254, 260, 266, 280, 298, 307, 313, 319, 337, 345, 351, 355, 361, 369, 373, 379, 400, 418, 427, 432, 456, 462, 479, 486, 492, 497, 515, 527, 532, 541, 545]) effects.set(id, "blinds");
// prettier-ignore
for (const id of [6, 25, 29, 35, 39, 45, 112, 120, 143, 154, 162, 185, 198, 208, 217, 240, 263, 277, 292, 299, 306, 322, 329, 366, 374, 378, 390, 399, 414, 422, 426, 434, 445, 450, 468, 491, 495, 500, 504, 509, 522, 529, 530, 550]) effects.set(id, "soft");
// prettier-ignore
for (const id of [3, 13, 19, 21, 50, 54, 58, 66, 72, 84, 88, 99, 108, 126, 134, 138, 144, 148, 155, 161, 168, 172, 180, 194, 209, 215, 225, 229, 239, 258, 264, 275, 285, 291, 297, 303, 320, 327, 331, 335, 342, 349, 359, 365, 394, 401, 407, 411, 417, 424, 430, 437, 441, 459, 467, 475, 481, 487, 499, 510, 519, 526, 533, 542, 546]) effects.set(id, "split");
// prettier-ignore
for (const id of [2, 8, 15, 57, 61, 65, 69, 73, 79, 85, 87, 96, 100, 104, 131, 139, 149, 159, 171, 177, 183, 191, 197, 213, 222, 232, 243, 245, 253, 257, 261, 267, 273, 276, 281, 289, 296, 308, 312, 328, 332, 341, 353, 363, 381, 389, 403, 440, 447, 457, 464, 506, 538, 544]) effects.set(id, "scan");
// prettier-ignore
for (const id of [4, 14, 23, 49, 55, 67, 71, 75, 77, 89, 91, 95, 102, 109, 145, 152, 158, 164, 186, 188, 200, 210, 218, 241, 249, 256, 269, 282, 288, 330, 334, 360, 375, 387, 404, 439, 443, 463, 494, 514]) effects.set(id, "pixels");
// prettier-ignore
for (const id of [26, 30, 34, 43, 46, 56, 81, 115, 125, 129, 167, 176, 182, 195, 206, 221, 234, 242, 250, 270, 290, 302, 311, 315, 324, 340, 356, 371, 383, 397, 408, 415, 419, 433, 446, 458, 465, 473, 477, 483, 498, 508, 513, 523, 528, 537]) effects.set(id, "wave");
// prettier-ignore
for (const id of [24, 28, 32, 38, 41, 47, 53, 60, 80, 106, 113, 117, 121, 135, 151, 166, 174, 187, 193, 202, 204, 224, 231, 237, 247, 268, 272, 286, 295, 305, 316, 326, 344, 346, 358, 362, 376, 385, 393, 395, 409, 416, 423, 429, 436, 449, 454, 461, 471, 482, 496, 505, 512, 517, 518, 540, 547]) effects.set(id, "iris");
// prettier-ignore
for (const id of [7, 10, 18, 22, 42, 51, 62, 68, 74, 78, 82, 86, 93, 97, 107, 114, 118, 122, 130, 137, 146, 153, 163, 179, 196, 214, 223, 227, 233, 235, 251, 255, 259, 278, 279, 287, 293, 304, 310, 314, 323, 333, 336, 348, 352, 364, 367, 380, 386, 396, 402, 410, 431, 435, 452, 460, 469, 484, 490, 503, 511, 516, 524, 534]) effects.set(id, "blocks");
// prettier-ignore
for (const id of [5, 17, 27, 36, 59, 63, 92, 98, 105, 111, 119, 128, 132, 136, 150, 157, 165, 173, 181, 190, 203, 207, 216, 230, 252, 262, 274, 283, 294, 301, 309, 317, 321, 325, 339, 343, 350, 354, 370, 377, 384, 391, 406, 412, 420, 425, 438, 444, 451, 453, 470, 474, 478, 485, 489, 493, 502, 521, 531, 539, 543]) effects.set(id, "diagonal");
export const revealFor = (id) => effects.get(id) || 'diagonal';
