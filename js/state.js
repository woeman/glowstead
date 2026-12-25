// Save data, the real-time simulation and player actions.
// Pure logic: no DOM here, so it can be tested in Node.
import { CROPS, STRAYS } from './crops.js';
import { emptyTown, cleanTown, studyForTown, dropIn, FOCUS_PER_ANSWER } from './town-state.js';
import { emptyAreas, cleanAreas, bringHome } from './areas-state.js';
import { emptyWorks, cleanWorks, running, speed, bounty, glow, plateRate, plateBonus, fx } from './works.js';
import { spellKind } from './weather.js';
import { EPOCH, weekFx } from './calendar.js';
import { circumstances, lookForStray } from './strays.js';
import { FIELD_COUNT, FIELD_POS, FROM_LAYOUT_5, layout6Square, layout7Square, LAYOUT_7_COUNT, tileAtSquare, cleanSplits, setSplits, PADDOCKS, SPLITS } from './farmland.js';

const MACHINE_EYE = 0.05;
const FIELD_AT = new Map(FIELD_POS.map((q, i) => [`${q.c},${q.r}`, i]));
export { FIELD_COUNT, FIELD_POS, FIELDS, PADDOCKS, SPLITS, fieldOf, tilesOf, paddockOf, paddockTiles, fieldsOf, setSplits, sections } from './farmland.js';

export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;
export const FUEL_MAX_H = 192; // 8 days
export const WATER_H = 24; // a watering lasts a day
export const WATER_BONUS = 0.5; // +50% growth while watered
// The six little garden beds by the house are gone (Will, Dec 17): every crop grows in the paddocks.
// `plots` stays in the save as an empty list so older code paths and saves still read it.
export const PLOT_COUNT = 0;
export const SAVE_VERSION = 1;
// Mabel runs on her own now (Will, Dec 12: study shouldn't be what fuels her), so the tank is always
// full and the farm never stops. The fuel numbers below stay only so older code and saves still read.
// Study earns XP and a small study grant from the co-op instead: a right answer is worth more than a
// wrong one, but trying still counts, because trying is studying. Focus time is on trust, so it is
// worth less than answers.
export const START_FUEL_H = FUEL_MAX_H;
export const GRANT_RIGHT = 2; // dollars a right answer
export const GRANT_TRY = 0.5; // dollars for a wrong answer
export const GRANT_FOCUS_PER_MIN = 0.1; // 25 minutes: $2.50
export const FUEL_RIGHT_H = 4;
export const FUEL_TRY_H = 1;
export const FOCUS_FUEL_PER_MIN = 0.3; // 25 minutes: 7.5 h
export const XP_RIGHT = 10;
export const XP_TRY = 2;
export const XP_FOCUS_PER_MIN = 1; // 25 minutes: 25 XP
export const FOCUS_MAX_MIN = 60;
export const FOCUS_DAY_MAX_MIN = 120; // focus time beyond two hours a day still counts as study, but earns nothing more
const KEY = 'glowstead-save-v1';

// The game's clock. devOffset is only ever changed by the time-travel tool.
// ---- The farm economy (v1.1). Weeks and seasons are the same for everyone, so a class shares them. ----
export const WEEK = 7 * DAY;
export { EPOCH }; // Monday 5 January 2026, midnight in Sydney
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const START_CASH = 150;
export const STORM_RATE = 0.5; // a dust storm halves growth while it blows
export const INSURE_PREMIUM = 40; // a week of storm cover
export const INSURE_PAYOUT = 15; // paid for each 6-hour storm while crops are growing
export const LOAN_RATE = 0.03; // the tractor loan's usual rate per week (the real one follows the Gazette's cash rate)
// The fields: the whole green in a few big paddocks between the farm lanes (farmland.js), every tile
// yours to plant from the start. A paddock can be cut into sections, each
// planted and harvested on its own (Will, Dec 17).
// The farm had 1038 tiles scattered over the green before this (layout 5); OLD_TILES is how many,
// so saves from then can be moved onto the fields.
const OLD_TILES = 1038;
// Which layout of tiles a save was made with: 2 is the farm with the back pond and the tracks,
// 3 the farm with the caravan, containers and solar array moved off the green, 4 the tidied farm
// (Mabel by the tank, the ute, shed, billboard and drums gone, the gums at the rim, more green out the back),
// 5 the farm with the front path by the beds and the ground round the back of the roadhouse planted,
// 6 the seventeen even fields (Dec 17, preview only), 7 the fields edge to edge over the whole green,
// 8 the big paddocks between the farm lanes.
export const TILE_LAYOUT = 8;
// The farm had 691 tiles for a few hours on Dec 12; then the big back pond and the track to the
// roadhouse took these 49 (numbers in that 691-tile farm). Saves from then drop them, and get back
// the tile price and any seed that was in the ground.
export const GONE_FROM_691 = [439, 483, 570, 575, 577, 582, 584, 588, 589, 591, 593, 594, 599, 601, 602, 604, 606, 607, 608, 610, 612, 615, 616, 617, 620, 621, 622, 623, 626, 627, 628, 633, 636, 637, 640, 643, 646, 648, 649, 650, 654, 656, 659, 661, 664, 667, 670, 676, 679];
// Where each tile of the 642-tile farm (layout 2) sits in layout 3. Every old tile is still there;
// the new ones fill the ground the caravan, containers and solar array used to stand on.
export const MOVED_FROM_642 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 169, 170, 171, 173, 174, 175, 176, 178, 179, 180, 181, 182, 183, 184, 185, 187, 188, 190, 191, 192, 193, 194, 196, 197, 198, 199, 200, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 215, 217, 218, 219, 220, 222, 223, 224, 225, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 240, 241, 242, 243, 245, 246, 247, 248, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 276, 277, 278, 279, 280, 282, 283, 284, 285, 286, 287, 288, 289, 290, 292, 293, 294, 296, 297, 299, 300, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324, 325, 326, 327, 328, 330, 333, 334, 336, 337, 338, 339, 340, 341, 342, 343, 344, 345, 347, 348, 349, 350, 351, 352, 353, 355, 356, 358, 359, 360, 362, 363, 364, 366, 367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 378, 379, 380, 381, 383, 386, 387, 388, 389, 390, 391, 392, 393, 394, 396, 397, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 417, 419, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 437, 438, 439, 440, 441, 442, 444, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 495, 496, 497, 498, 499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 543, 545, 547, 549, 550, 551, 552, 553, 554, 555, 556, 557, 558, 561, 562, 563, 565, 566, 567, 568, 569, 572, 573, 574, 575, 576, 577, 579, 582, 583, 584, 585, 587, 589, 591, 593, 594, 595, 597, 598, 601, 602, 603, 604, 605, 606, 608, 609, 612, 614, 617, 618, 620, 621, 622, 623, 625, 626, 627, 628, 631, 632, 634, 637, 640, 641, 643, 644, 645, 647, 651, 652, 654, 657, 661, 662, 663, 664, 666, 668, 669, 671, 678, 680, 682, 684, 686, 687, 688, 692, 696, 699, 701, 704, 705, 708, 709, 713, 715, 716, 717, 718, 719, 720, 721, 722, 723, 724, 725, 726, 727, 728, 729, 730, 731, 732, 733, 734, 735, 736, 737, 738, 739, 740, 741, 742, 743, 744, 745, 746, 747, 748, 749, 750, 751, 752, 753, 754, 755, 756, 757, 758, 759];
// Where each tile of the 760-tile farm (layout 3) sits in layout 4. Every old tile is still there.
// Five tiles round the beds that Mabel and the clothesline now stand on moved to the yard they left;
// a save keeps what was on them.
export const MOVED_FROM_760 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 145, 148, 149, 151, 154, 157, 161, 166, 167, 169, 171, 176, 178, 179, 180, 185, 188, 189, 190, 191, 192, 193, 196, 197, 198, 199, 201, 203, 204, 206, 209, 212, 213, 214, 215, 216, 217, 218, 219, 223, 225, 229, 230, 231, 232, 233, 234, 235, 237, 239, 241, 242, 244, 245, 246, 247, 248, 249, 250, 251, 252, 257, 258, 262, 264, 265, 266, 267, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 282, 283, 284, 285, 286, 287, 290, 291, 294, 298, 300, 302, 303, 304, 305, 306, 308, 312, 313, 314, 315, 316, 317, 318, 320, 321, 322, 323, 324, 325, 328, 329, 331, 332, 333, 335, 336, 337, 339, 341, 342, 344, 345, 346, 348, 349, 350, 351, 352, 353, 354, 356, 357, 359, 361, 362, 364, 365, 366, 367, 368, 369, 370, 371, 372, 373, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395, 396, 397, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 437, 438, 439, 440, 441, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 495, 496, 497, 498, 499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 552, 553, 554, 555, 556, 557, 558, 559, 560, 561, 562, 563, 564, 565, 566, 567, 568, 569, 570, 571, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595, 596, 597, 598, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 637, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649, 650, 651, 652, 653, 654, 655, 656, 657, 658, 659, 660, 661, 662, 663, 664, 665, 666, 667, 668, 669, 670, 671, 672, 673, 674, 675, 676, 677, 678, 679, 680, 681, 682, 683, 684, 685, 686, 687, 688, 689, 690, 691, 692, 693, 694, 695, 696, 697, 698, 699, 700, 701, 702, 703, 704, 705, 706, 707, 708, 709, 710, 711, 712, 713, 714, 715, 716, 717, 718, 719, 720, 721, 722, 723, 724, 725, 726, 727, 728, 729, 730, 731, 732, 733, 734, 735, 736, 737, 738, 739, 740, 741, 742, 743, 744, 745, 746, 747, 748, 749, 750, 751, 752, 753, 754, 755, 756, 757, 758, 759, 760, 761, 762, 763, 764, 765, 766, 767, 768, 769, 770, 771, 772, 773, 774, 775, 776, 777, 778, 779, 780, 781, 782, 783, 784, 785, 786, 788, 789, 790, 791, 792, 793, 794, 795, 797, 799, 800, 801, 802, 803, 804, 805, 808, 809, 810, 811, 812, 815, 817, 818, 819, 820, 821, 825, 827, 830, 831, 833, 835, 837, 840, 842, 848, 849, 851, 854, 855, 858, 860, 864, 865, 868, 869, 871, 873, 875, 876, 877, 879, 881, 882, 883, 886, 887, 888, 890, 893, 895, 896, 898, 899, 901, 903];
// Where each tile of the 1014-tile farm (layout 4) sits in layout 5. Every old tile is still there:
// the ones the front path crossed moved to ground nearby, and the new ones are round the roadhouse.
export const MOVED_FROM_1014 = [0,  1,  2,  3,  4,  5,  6,  7,  8,  9,  10,  11,  12,  13,  14,  15,  16,  17,  18,  19,  20,  21,  22,  23,  24,  25,  26,  27,  28,  29,  30,  31,  32,  33,  34,  35,  36,  37,  38,  39,  40,  41,  42,  43,  44,  45,  46,  47,  48,  49,  50,  51,  52,  53,  54,  55,  56,  57,  58,  59,  60,  61,  62,  63,  64,  65,  66,  67,  68,  69,  70,  71,  72,  73,  74,  75,  76,  77,  78,  79,  80,  81,  82,  83,  84,  85,  86,  87,  88,  89,  90,  91,  92,  93,  94,  95,  96,  97,  98,  99,  100,  101,  102,  103,  104,  105,  106,  107,  108,  109,  110,  111,  112,  113,  114,  115,  116,  117,  118,  119,  120,  121,  122,  123,  124,  125,  126,  127,  128,  129,  130,  131,  132,  133,  134,  135,  862,  866,  868,  873,  859,  857,  855,  896,  853,  136,  137,  892,  138,  139,  890,  140,  141,  142,  143,  144,  145,  146,  147,  148,  149,  150,  151,  152,  153,  154,  155,  156,  157,  158,  159,  160,  161,  162,  163,  164,  165,  166,  167,  168,  169,  170,  171,  172,  173,  174,  175,  176,  177,  178,  179,  180,  181,  182,  183,  184,  185,  186,  187,  188,  189,  190,  191,  192,  193,  194,  195,  196,  197,  198,  199,  200,  201,  202,  203,  204,  205,  206,  207,  208,  209,  210,  211,  212,  213,  214,  215,  216,  217,  218,  219,  220,  221,  222,  223,  224,  225,  226,  227,  228,  229,  230,  231,  232,  233,  234,  235,  236,  237,  238,  239,  240,  241,  242,  243,  244,  245,  246,  247,  248,  249,  250,  251,  252,  253,  254,  255,  256,  257,  258,  259,  260,  261,  262,  263,  264,  265,  266,  267,  268,  269,  270,  271,  272,  273,  274,  275,  276,  277,  278,  279,  280,  281,  282,  283,  284,  285,  286,  287,  288,  289,  290,  291,  292,  293,  294,  295,  296,  297,  298,  299,  300,  301,  302,  303,  304,  305,  306,  307,  308,  309,  310,  311,  312,  313,  314,  315,  316,  317,  318,  319,  320,  321,  322,  323,  324,  325,  326,  327,  328,  329,  330,  331,  332,  333,  334,  335,  336,  337,  338,  339,  340,  341,  342,  343,  344,  345,  346,  347,  348,  349,  350,  351,  352,  353,  354,  355,  356,  357,  358,  359,  360,  361,  362,  363,  364,  365,  366,  367,  368,  369,  370,  371,  372,  373,  374,  375,  376,  377,  378,  379,  380,  381,  382,  383,  384,  385,  386,  387,  388,  389,  390,  391,  392,  393,  394,  395,  396,  397,  398,  399,  400,  401,  402,  403,  404,  405,  406,  407,  408,  409,  410,  411,  412,  413,  414,  415,  416,  417,  418,  419,  420,  421,  422,  423,  424,  425,  426,  427,  428,  429,  430,  431,  432,  433,  434,  435,  436,  437,  438,  439,  440,  441,  442,  443,  444,  445,  446,  447,  448,  449,  450,  451,  452,  453,  454,  455,  456,  457,  458,  459,  460,  461,  462,  463,  464,  465,  466,  467,  468,  469,  470,  471,  472,  473,  474,  475,  476,  477,  478,  479,  480,  481,  482,  483,  484,  485,  486,  487,  488,  489,  490,  491,  492,  493,  494,  495,  496,  497,  498,  499,  500,  501,  502,  503,  504,  505,  506,  507,  508,  509,  510,  511,  512,  513,  514,  515,  516,  517,  518,  519,  520,  521,  522,  523,  524,  525,  526,  527,  528,  529,  530,  531,  532,  533,  534,  535,  536,  537,  538,  539,  540,  541,  542,  543,  544,  545,  546,  547,  548,  549,  550,  551,  552,  553,  554,  555,  556,  557,  558,  559,  560,  561,  562,  563,  564,  565,  566,  567,  568,  569,  570,  571,  572,  573,  574,  575,  576,  577,  578,  579,  580,  581,  582,  583,  584,  585,  586,  587,  588,  589,  590,  591,  592,  593,  594,  595,  596,  597,  598,  599,  600,  601,  602,  603,  604,  605,  606,  607,  608,  609,  610,  611,  612,  613,  614,  615,  616,  617,  618,  619,  620,  621,  622,  623,  624,  625,  626,  627,  628,  629,  630,  631,  632,  633,  634,  635,  636,  637,  638,  639,  640,  641,  642,  643,  644,  645,  646,  647,  648,  649,  650,  651,  652,  653,  654,  655,  656,  657,  658,  659,  660,  661,  662,  663,  664,  665,  666,  667,  668,  669,  670,  671,  672,  673,  674,  675,  676,  677,  678,  679,  680,  681,  682,  683,  684,  685,  686,  687,  688,  689,  690,  691,  692,  693,  694,  695,  696,  697,  698,  699,  700,  701,  702,  703,  704,  705,  706,  707,  708,  709,  710,  711,  712,  713,  714,  715,  716,  717,  718,  719,  720,  721,  722,  723,  724,  725,  726,  727,  728,  729,  730,  731,  732,  733,  734,  735,  736,  737,  738,  739,  740,  741,  742,  743,  744,  745,  746,  747,  748,  749,  750,  751,  752,  753,  754,  755,  756,  757,  758,  759,  760,  761,  762,  763,  764,  765,  766,  767,  768,  769,  770,  771,  772,  773,  774,  775,  776,  777,  778,  779,  780,  781,  782,  783,  784,  785,  786,  787,  788,  789,  790,  791,  792,  793,  794,  795,  796,  797,  798,  799,  800,  801,  802,  803,  804,  805,  806,  807,  808,  809,  810,  811,  812,  813,  814,  815,  816,  817,  818,  819,  820,  821,  822,  823,  824,  825,  826,  827,  828,  829,  830,  831,  832,  833,  834,  835,  836,  838,  839,  840,  841,  842,  843,  844,  845,  846,  847,  848,  849,  850,  851,  852,  860,  861,  863,  864,  865,  867,  869,  870,  871,  872,  874,  875,  876,  881,  883,  885,  886,  887,  889,  891,  893,  894,  895,  897,  898,  899,  900,  901,  902,  904,  907,  909,  910,  912,  914,  915,  917,  918,  920,  921,  922,  923,  924,  925,  926,  927,  928,  929,  930,  931,  932,  933,  935,  937,  939,  940,  942,  944,  945,  946,  947,  948,  949,  950,  951,  952,  953,  954,  955,  956,  957,  958,  959,  960,  961,  962,  963,  964,  965,  966,  967,  968,  969,  970,  971,  972,  973,  974,  975,  976,  977,  978,  979,  980,  981,  982,  983,  984,  985,  986,  987,  988,  989,  990,  991,  992,  993,  994,  995,  996,  997,  998,  999,  1000,  1001,  1002,  1003,  1004,  1005,  1006,  1007,  1008,  1009,  1010,  1011,  1012,  1013,  1014,  1015,  1016,  1017,  1018,  1019,  1020,  1021,  1022,  1023,  1024,  1025,  1026,  1027,  1028,  1029,  1030,  1031,  1032,  1033,  1034,  1035,  1036,  1037];
export function cashRate(t) {
  const m = Math.floor(weekIndex(t) / 4);
  return 2.85 + 0.25 * Math.floor(hashN(m * 7 + 3) * 8);
}
// The co-op's loan rate per week, softened for the farm: (cash rate + 2) / 2, as a percent a week.
export function loanRate(t) {
  return Math.round((cashRate(t) + 2) / 2 * 10) / 1000;
}
// Each week a pest goes after one family of crops; harvests of that family lose 30%.
// A farm with a mix of crops barely notices. A farm of one crop does.
const FAMILIES = ['root', 'tuber', 'gourd', 'herb', 'grain', 'legume'];
export const PESTS = { root: 'Beet weevils', tuber: 'Spud moths', gourd: 'Pumpkin beetles', herb: 'Basil aphids', grain: 'Wheat rust', legume: 'Bean flies' };
export function pestFamily(t) {
  return FAMILIES[Math.floor(hashN(weekIndex(t) * 13 + 5) * FAMILIES.length)];
}
export const TRACTOR_PRICE = 500;
export const ANIMALS = {
  chooks: { name: 'Chooks', one: 'chook', price: 50, max: 6, good: 'egg', everyH: 12 },
  goats: { name: 'Goats', one: 'goat', price: 120, max: 2, good: 'milk', everyH: 24 },
  trees: { name: 'Glowpear trees', one: 'tree', price: 90, max: 3, good: 'pear', everyH: 24, growH: 96 },
};

export function weekIndex(t) {
  return Math.floor((t - EPOCH) / WEEK);
}
export function weekStart(week) {
  return EPOCH + week * WEEK;
}
export function seasonOf(t) {
  return ((Math.floor(weekIndex(t) / 2) % 4) + 4) % 4;
}
// The county fair: Saturday and Sunday of the second week of every season.
export function fairOpen(t) {
  const w = weekIndex(t);
  if (((w % 2) + 2) % 2 !== 1) return false;
  const into = (t - weekStart(w)) / DAY;
  return into >= 5 && into < 7;
}
export function nextFair(t) {
  let w = weekIndex(t);
  if (((w % 2) + 2) % 2 !== 1 || t >= weekStart(w) + 7 * DAY) w += ((w % 2) + 2) % 2 === 1 ? 2 : 1;
  return weekStart(w) + 5 * DAY;
}

// The farm's books: every dollar in or out, with what it was for.
// kind is one of INCOME, COSTS, or 'capital' (things the farm owns) and 'loan' (borrowing and repaying).
export const INCOME = { sales: 'Sales', contract: 'Contracts', prize: 'Fair prizes', insurance: 'Storm cover payouts', grant: 'Study grants' };
export const COSTS = { seeds: 'Seed', wages: 'Wages', premium: 'Storm cover', interest: 'Loan interest', fees: 'Contract fees' };
// auto is for the machines' work: a day of it is one line in the books, not hundreds.
export function book(s, t, amount, kind, what, noncash, auto) {
  if (!s.econ) return;
  const L = s.econ.ledger || (s.econ.ledger = []);
  if (auto) {
    const day = Math.floor(t / DAY);
    for (let k = L.length - 1; k >= 0 && k >= L.length - 40; k--) {
      const r = L[k];
      if (r.d === day && r.w === what && r.k === kind) { r.a = Math.round((r.a + amount) * 100) / 100; r.t = t; return; }
    }
    L.push({ t, a: Math.round(amount * 100) / 100, k: kind, w: what, n: 0, d: day });
    if (L.length > 400) L.splice(0, L.length - 400);
    return;
  }
  L.push({ t, a: Math.round(amount * 100) / 100, k: kind, w: what, n: noncash ? 1 : 0 });
  if (L.length > 400) L.splice(0, L.length - 400);
}

export function emptyEcon(t) {
  return {
    week: weekIndex(t),
    sold: { week: weekIndex(t), n: {} },
    contracts: [],
    insured: -1, renew: false, paidSpell: -1,
    loan: 0, tractor: false,
    animals: { chooks: 0, goats: 0, trees: [] },
    prog: { chooks: 0, goats: 0, trees: 0 },
    pumpkins: [], ribbons: [], fairs: {},
    mise: { week: weekIndex(t), n: {} },
    earned: 0, farmXP: 0, marks: {}, ledger: [],
    notes: [],
  };
}

export function now(s) {
  return Date.now() + (s ? s.devOffset || 0 : 0);
}

export function newState(t) {
  // A new farm has every paddock whole.
  setSplits({});
  return {
    version: SAVE_VERSION,
    tileLayout: TILE_LAYOUT,
    created: t,
    lastSim: t,
    lastVisit: t,
    fuel: START_FUEL_H,
    dormantSince: null,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    fields: newFields(),
    // Paddocks cut into sections: { paddock: 2, 3, 4 or 6 }. Missing means one whole paddock.
    splits: {},
    seeds: { zipcress: 8, sparkbeet: 6, duskspud: 4, lantern: 2, saltbush: 4, wheat: 4, rattlebean: 2 },
    crate: {},
    harvests: 0,
    devOffset: 0,
    seen: {},
    study: emptyStudy(),
    cash: START_CASH,
    econ: emptyEcon(t),
    hazards: true,
    town: emptyTown(t),
    areas: emptyAreas(),
    works: emptyWorks(t),
  };
}

// What the player has studied. Kept on the phone only. days are local dates (2026-12-12).
export function emptyStudy() {
  return { xp: 0, right: 0, tries: 0, focusMin: 0, days: {}, topics: {}, focus: null };
}

export function dayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// traits and size are room for later stages: seed splicing (bigger, faster, brighter)
// and size tiers, where a giant plant takes up more than one bed. Stage 1 leaves them empty.
function newFields() {
  return Array.from({ length: FIELD_COUNT }, () => emptyPlot());
}
export function list(s, where) {
  return where === 'fields' ? s.fields : s.plots;
}

// soil runs from 0.5 (worn out) to 1.3 (rich); last is the crop family it grew last.
export function emptyPlot(old) {
  return { crop: null, growth: 0, wetUntil: 0, wetH: 0, traits: {}, size: 1, soil: old ? old.soil : 1, last: old ? old.last : null, lastCrop: old ? old.lastCrop : null, owned: old ? old.owned : true };
}

export function isRipe(p) {
  return !!p.crop && p.growth >= CROPS[p.crop].growH - 1e-9;
}

export function isDormant(s) {
  return s.fuel <= 0;
}

// ---- Seasons and strains (v1.2) ----
// Each season suits two families, which grow a quarter faster in it. Nothing is ever slower for being
// out of season. A crop you have improved at the splicing bench grows faster still (traits.quick).
export const SEASON_FAVOURS = [['herb', 'legume'], ['gourd', 'legume'], ['grain', 'tuber'], ['root', 'tuber']];
export const SEASON_BONUS = 0.25;
export function favoured(id, t) {
  return !!CROPS[id] && SEASON_FAVOURS[seasonOf(t)].includes(CROPS[id].family);
}
export function growRate(s, p, t) {
  const quick = 1 + 0.08 * ((p.traits && p.traits.quick) || 0);
  return quick * speed(s) * (s.hazards !== false && favoured(p.crop, t) ? 1 + SEASON_BONUS : 1);
}

// The Galah's menu: each dish on it sells a plate at a time while you're away.
export const PLATE_H = 1;
// Puts a sold-out dish back on, if Dot has her apprentice and the crate has what goes in it.
function restock(s, d) {
  if (d.left > 0 || !d.needs || !running(s, 'grill')) return;
  if (!Object.entries(d.needs).every(([id, n]) => (s.crate[id] || 0) >= n)) return;
  for (const [id, n] of Object.entries(d.needs)) s.crate[id] -= n;
  d.left = d.plates;
  if (s.town.meals[d.id] != null) s.town.meals[d.id] += 1;
}
function serveMenu(s, h, t, result) {
  const menu = s.town && s.town.menu;
  if (!menu || !menu.length) return;
  const help = running(s, 'grill');
  for (const d of menu) {
    d.prog = (d.prog || 0) + (h * (help ? plateRate(s) : fx(s, 'plates'))) / PLATE_H;
    let n = 0;
    restock(s, d);
    while (d.left > 0 && d.prog >= 1 - 1e-9) {
      const k = Math.min(d.left, Math.floor(d.prog + 1e-9));
      d.prog -= k;
      d.left -= k;
      n += k;
      restock(s, d);
    }
    if (d.left <= 0) d.prog = Math.min(1, d.prog); // nothing to serve, so no queue builds up
    if (!n) continue;
    const got = Math.round(n * d.price * glow(s) * plateBonus(s));
    s.cash = Math.round((s.cash + got) * 100) / 100;
    if (s.econ) s.econ.earned += got;
    book(s, t, got, 'sales', `Plates of ${d.name}`, false, true);
    result.plates = (result.plates || 0) + n;
    result.platesPaid = (result.platesPaid || 0) + got;
  }
  // With an apprentice, a dish that has run out of ingredients stays up on the board and waits for them.
  s.town.menu = menu.filter((d) => d.left > 0 || (help && d.needs));
}

// The machines (idle.js) do their rounds inside simulate. They need the market and the town, which are
// built on top of this file, so idle.js hands its worker in here rather than this file reaching up.
let crew = null;
export function setCrew(fn) { crew = fn; }
const anyWorks = (s) => !!s.works && Object.keys(s.works.lv).some((k) => running(s, k));
export const ROUND_MS = 20000; // with the farm open, the machines do a round every 20 seconds
export const FINE_DAYS = 45; // past this long away the machines are reckoned in six-hour lots, not hourly

// Bring the farm up to time t. Growth only happens while the reactor has fuel.
// The time is taken in pieces at each 6-hour weather spell, so dust storms slow growth,
// and the animals and trees produce while she runs. With machines about it goes an hour at a time, so
// they can pick and replant quick crops several times over.
// Returns what happened, for the "while you were away" card.
export function simulate(s, t) {
  const from = s.lastSim;
  const result = { ripened: [], ranDryAt: null, hours: 0, picked: {}, made: {}, storms: 0, paid: 0, notes: [] };
  if (!(t > from)) return result;
  if (!s.econ) s.econ = emptyEcon(from);
  const E = s.econ;
  const dtH = (t - from) / HOUR;
  // She runs on her own: always a full tank, never dormant.
  s.fuel = FUEL_MAX_H;
  s.dormantSince = null;
  const activeH = dtH;
  const activeEnd = from + activeH * HOUR;
  result.hours = dtH;

  if (!s.works) s.works = emptyWorks(from);
  if (s.town) result.dropIns = dropIn(s.town, t);
  const working = !!crew && anyWorks(s);
  const step = working && dtH <= FINE_DAYS * 24 ? HOUR : 6 * HOUR;
  if (!working) s.works.at = t;
  let a = from;
  while (a < activeEnd - 1e-6) {
    const spell = Math.floor(a / (6 * HOUR));
    const b = Math.min(activeEnd, (Math.floor(a / step) + 1) * step);
    const h = (b - a) / HOUR;
    const storm = s.hazards !== false && spellKind(spell) === 'storm';
    const rate = storm ? STORM_RATE : 1;
    s.fx = weekFx(s, a); // what this week's visitor and weather are doing (works.js reads it)
    let growing = false;
    for (const where of ['plots', 'fields']) list(s, where).forEach((p) => {
      if (!p.crop) return;
      const grow = CROPS[p.crop].growH;
      if (p.growth >= grow) return;
      growing = true;
      const wetH = Math.max(0, (Math.min(b, p.wetUntil || 0) - a) / HOUR);
      const before = p.growth;
      p.growth = Math.min(grow, p.growth + rate * growRate(s, p, a) * (h + WATER_BONUS * wetH));
      p.wetH = (p.wetH || 0) + wetH;
      if (before < grow && p.growth >= grow) {
        result.ripened.push(p.crop);
      }
    });
    if (storm) {
      result.storms += E.paidSpell === spell ? 0 : 1;
      if (growing && E.insured === weekIndex(a) && E.paidSpell !== spell) {
        s.cash += INSURE_PAYOUT; result.paid += INSURE_PAYOUT;
        book(s, b, INSURE_PAYOUT, 'insurance', 'Storm cover payout');
      }
      E.paidSpell = spell;
    }
    serveMenu(s, h, b, result);
    // Animals and trees work while Mabel runs.
    for (const [k, A] of Object.entries(ANIMALS)) {
      let n = k === 'trees' ? 0 : E.animals[k];
      if (k === 'trees') {
        E.animals.trees = E.animals.trees.map((age) => age + h);
        n = E.animals.trees.filter((age) => age >= A.growH).length;
      }
      if (!n) continue;
      E.prog[k] = (E.prog[k] || 0) + (n * h) / A.everyH;
      const whole = Math.floor(E.prog[k] + 1e-9);
      if (whole > 0) {
        E.prog[k] -= whole;
        s.crate[A.good] = (s.crate[A.good] || 0) + whole;
        result.made[A.good] = (result.made[A.good] || 0) + whole;
      }
    }
    if (working && (b - s.works.at >= HOUR || Math.floor(b / ROUND_MS) > Math.floor(s.works.at / ROUND_MS))) {
      crew(s, b, Math.max(0, (b - s.works.at) / HOUR), result);
      s.works.at = b;
    }
    a = b;
  }

  // The flying fox, the skips and the land yacht, if they're up (areas-state.js).
  result.further = bringHome(s, t, bounty(s));
  s.fx = weekFx(s, t);
  s.fuel = FUEL_MAX_H;
  weekly(s, t, result);
  s.lastSim = t;
  return result;
}

// Money that moves once a week: the insurance premium, loan interest and contracts left
// undelivered. Nothing can take cash below zero: cover that can't be paid lapses.
function weekly(s, t, result) {
  const E = s.econ;
  const w = weekIndex(t);
  while (E.week < w) {
    E.week += 1;
    if (E.renew) {
      if (s.cash >= INSURE_PREMIUM) { s.cash -= INSURE_PREMIUM; E.insured = E.week; book(s, weekStart(E.week), -INSURE_PREMIUM, 'premium', 'Storm cover'); }
      else { E.renew = false; result.notes.push('Storm cover lapsed, as there wasn\'t enough cash for the premium.'); }
    }
    if (E.loan > 0) {
      const before = E.loan;
      E.loan = Math.round(E.loan * (1 + loanRate(weekStart(E.week - 1))) * 100) / 100;
      book(s, weekStart(E.week), -(E.loan - before), 'interest', 'Interest added to the loan', true);
    }
    for (const c of E.contracts) {
      if (c.done || c.week >= E.week) continue;
      c.done = 'missed';
      const fee = Math.min(s.cash, Math.round(c.price * 0.1));
      s.cash -= fee;
      if (fee) book(s, weekStart(E.week), -fee, 'fees', 'Missed contract fee');
      result.notes.push(`A contract for ${c.qty} ${CROPS[c.good] ? CROPS[c.good].name : c.good} ran out. The fee was $${fee}.`);
    }
    E.contracts = E.contracts.filter((c) => !c.done || c.week >= E.week - 1);
  }
  E.notes = result.notes.length ? result.notes.slice(-6) : E.notes || [];
}

// Hours of real time until a plot is ripe, assuming the reactor keeps running. rate is growRate().
export function hoursLeft(p, t, rate = 1) {
  if (!p.crop) return 0;
  let left = (CROPS[p.crop].growH - p.growth) / rate;
  if (left <= 0) return 0;
  const wetH = Math.max(0, ((p.wetUntil || 0) - t) / HOUR);
  const fastGrowth = wetH * (1 + WATER_BONUS);
  if (left <= fastGrowth) return left / (1 + WATER_BONUS);
  return wetH + (left - fastGrowth);
}

// ---- Player actions. Each one simulates to "now" first. ----

// Adds fuel (capped at a full tank). If Mabel had run dry, she starts again.
export function addFuel(s, t, hours) {
  simulate(s, t);
  const wasDormant = isDormant(s);
  const before = s.fuel;
  s.fuel = Math.min(FUEL_MAX_H, s.fuel + hours);
  if (s.fuel > 0) s.dormantSince = null;
  return { wasDormant: wasDormant && s.fuel > 0, added: s.fuel - before };
}

function studyDay(s, t) {
  const st = s.study || (s.study = emptyStudy());
  const k = dayKey(t);
  return st.days[k] || (st.days[k] = { right: 0, tries: 0, xp: 0, focusMin: 0 });
}

// One answered question. topic is Margin's topic id (or a deck name).
export function answer(s, t, topic, right) {
  const st = s.study || (s.study = emptyStudy());
  simulate(s, t);
  const cash = grant(s, t, (right ? GRANT_RIGHT : GRANT_TRY) * glow(s));
  const xp = right ? XP_RIGHT : XP_TRY;
  const d = studyDay(s, t);
  st.xp += xp;
  st.tries += 1;
  d.xp += xp;
  d.tries += 1;
  if (right) { st.right += 1; d.right += 1; }
  const tp = st.topics[topic] || (st.topics[topic] = { right: 0, tries: 0 });
  tp.tries += 1;
  if (right) tp.right += 1;
  const town = studyForTown(s.town, dayKey(t), right ? 1 : 0);
  return { xp, cash, town, fuelH: 0, wasDormant: false };
}

// The strain of a crop the farm has bred at the splicing bench: { quick, big, bright }, each 0 to 5.
export function strainOf(s, id) {
  const st = s.town && s.town.strains && s.town.strains[id];
  return st ? Object.assign({}, st) : {};
}

// The co-op's study grant (it grows with what the farm's goods sell for): paid into the farm's cash and written in the books.
function grant(s, t, amount) {
  const dollars = Math.round(amount * 100) / 100;
  s.cash = Math.round((s.cash + dollars) * 100) / 100;
  const st = s.study || (s.study = emptyStudy());
  st.grant = Math.round(((st.grant || 0) + dollars) * 100) / 100;
  book(s, t, dollars, 'grant', 'Study grant');
  return dollars;
}

// Focus timer: started now, for a number of minutes. It is credited when it is finished.
export function startFocus(s, t, minutes) {
  const st = s.study || (s.study = emptyStudy());
  if (st.focus) return false;
  const m = Math.max(5, Math.min(FOCUS_MAX_MIN, Math.round(minutes)));
  st.focus = { start: t, minutes: m };
  return true;
}

export function focusLeftMin(s, t) {
  const f = s.study && s.study.focus;
  if (!f) return 0;
  return Math.max(0, f.minutes - (t - f.start) / 60000);
}

// Ends the focus session. Only time actually spent counts, up to the length chosen.
export function finishFocus(s, t) {
  const st = s.study || (s.study = emptyStudy());
  const f = st.focus;
  if (!f) return null;
  st.focus = null;
  const spent = Math.floor(Math.max(0, Math.min(f.minutes, (t - f.start) / 60000)));
  const d = studyDay(s, t);
  const mins = Math.min(spent, Math.max(0, FOCUS_DAY_MAX_MIN - d.focusMin));
  if (mins < 1) return { minutes: spent, counted: 0, xp: 0, cash: 0, town: { goodwill: 0, hands: 0 }, fuelH: 0, wasDormant: false };
  simulate(s, t);
  const cash = grant(s, t, mins * GRANT_FOCUS_PER_MIN * glow(s));
  const xp = mins * XP_FOCUS_PER_MIN;
  st.xp += xp;
  st.focusMin += mins;
  d.xp += xp;
  d.focusMin += mins;
  const town = studyForTown(s.town, dayKey(t), Math.floor(mins / FOCUS_PER_ANSWER));
  return { minutes: spent, counted: mins, xp, cash, town, fuelH: 0, wasDormant: false };
}

// Days with any study on them. Not a streak: a missed day never takes anything away.
export function studyDays(s) {
  const days = (s.study && s.study.days) || {};
  return Object.values(days).filter((d) => d.tries > 0 || d.focusMin > 0).length;
}

export function refuel(s, t) {
  simulate(s, t);
  const wasDormant = isDormant(s);
  s.fuel = FUEL_MAX_H;
  s.dormantSince = null;
  return { wasDormant };
}

export function plant(s, t, i, cropId, where = 'fields') {
  simulate(s, t);
  const arr = list(s, where);
  const p = arr[i];
  if (!p || p.crop || p.owned === false || !CROPS[cropId] || (s.seeds[cropId] || 0) <= 0) return false;
  s.seeds[cropId] -= 1;
  arr[i] = Object.assign(emptyPlot(p), { crop: cropId, traits: strainOf(s, cropId) });
  return true;
}

export function water(s, t, i, where = 'fields') {
  simulate(s, t);
  const p = list(s, where)[i];
  if (!p || !p.crop || isRipe(p)) return false;
  // The sprinkler tower in town keeps a watering going for two days.
  p.wetUntil = t + WATER_H * HOUR * (s.town && s.town.built.pump ? 2 : 1);
  return true;
}

export function harvest(s, t, i, where = 'fields') {
  simulate(s, t);
  const p = list(s, where)[i];
  if (!p || !isRipe(p)) return null;
  return reap(s, i, t, where);
}

// Dig a crop out before it is ripe. Nothing comes of it and the seed is gone; the soil stays as it was.
export function clearTile(s, t, i, where = 'fields') {
  simulate(s, t);
  const arr = list(s, where);
  const p = arr[i];
  if (!p || !p.crop) return false;
  arr[i] = emptyPlot(p);
  return true;
}

// Batches: the same one-tile actions over a list of tiles, so the seed, the crate and the ledger
// come out exactly as if each tile were done by hand. Each returns what it did.
export function plantMany(s, t, ids, cropId, where = 'fields') {
  let n = 0;
  for (const i of ids) {
    if ((s.seeds[cropId] || 0) <= 0) break;
    if (plant(s, t, i, cropId, where)) n++;
  }
  return n;
}
export function waterMany(s, t, ids, where = 'fields') {
  let n = 0;
  for (const i of ids) if (water(s, t, i, where)) n++;
  return n;
}
export function harvestMany(s, t, ids, where = 'fields') {
  const got = [];
  for (const i of ids) {
    const g = harvest(s, t, i, where);
    if (g) got.push(g);
  }
  return got;
}
export function clearMany(s, t, ids, where = 'fields') {
  let n = 0;
  for (const i of ids) if (clearTile(s, t, i, where)) n++;
  return n;
}

// Cut paddock p into n sections (1 joins it back up). Nothing in the ground moves: each tile just
// belongs to a smaller field. Returns false if n isn't one of the ways a paddock can be cut.
export function splitPaddock(s, p, n) {
  if (!PADDOCKS[p] || !SPLITS.includes(n)) return false;
  const next = Object.assign({}, cleanSplits(s.splits));
  if (n > 1) next[p] = n;
  else delete next[p];
  s.splits = next;
  setSplits(next);
  return true;
}

// Tiles beside tile i: the tiles touching it in its paddock. (The old beds were two rows of three.)
export function neighbours(i, where = 'fields') {
  if (where === 'fields') {
    const me = FIELD_POS[i];
    if (!me) return [];
    return [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dc, dr]) => FIELD_AT.get(`${me.c + dc},${me.r + dr}`)).filter((j) => j != null && FIELD_POS[j].p === me.p);
  }
  const cols = 3, rows = 2;
  const col = i % cols, row = Math.floor(i / cols), out = [];
  if (col > 0) out.push(i - 1);
  if (col < cols - 1) out.push(i + 1);
  if (row > 0) out.push(i - cols);
  if (row < rows - 1) out.push(i + cols);
  return out;
}

// What a harvest of tile i would bring: soil, rotation, a herb next door and the tractor.
export function yieldOf(s, i, where = 'fields', t) {
  const arr = list(s, where);
  const p = arr[i];
  const c = CROPS[p.crop];
  const herb = neighbours(i, where).some((j) => arr[j] && arr[j].crop && CROPS[arr[j].crop].family === 'herb');
  const pest = t != null && pestFamily(t) === c.family ? 0.7 : 1;
  const tractor = s.econ && s.econ.tractor ? 1 : 0;
  if (c.prize) return 1;
  return Math.max(1, Math.round(c.yield * (1 + 0.15 * ((p.traits && p.traits.big) || 0)) * (p.soil || 1) * (herb ? 1.25 : 1) * pest * bounty(s) * fx(s, 'harvest'))) + tractor;
}

// Soil after a crop of this family: the same family twice wears it, a change rests it,
// and beans feed it.
export function soilAfter(soil, last, family) {
  let v = soil || 1;
  if (family === 'legume') v += 0.25;
  else if (last && last === family) v -= 0.15;
  else v += 0.05;
  return Math.max(0.5, Math.min(1.3, Math.round(v * 100) / 100));
}
export function soilWord(soil) {
  const v = soil == null ? 1 : soil;
  return v >= 1.15 ? 'rich' : v >= 0.95 ? 'good' : v >= 0.75 ? 'tired' : 'worn out';
}

function hashN(n) {
  let x = n | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

// byMachine: the Rustler never notices a spark, so they're only found by picking for yourself.
export function reap(s, i, t, where = 'fields', byMachine = false) {
  const arr = list(s, where);
  const p = arr[i];
  const c = CROPS[p.crop];
  const amount = yieldOf(s, i, where, t);
  const got = { crop: p.crop, amount, seeds: c.seedsBack };
  if (c.prize) {
    // A prize pumpkin's weight: good soil and a well-watered week make a heavy one.
    const wet = Math.min(1, (p.wetH || 0) / c.growH);
    const kg = Math.round((120 + 200 * ((p.soil || 1) / 1.3) * (0.55 + 0.45 * wet)) * (0.88 + 0.24 * hashN(Math.floor(t / 60000) + i)));
    if (s.econ) s.econ.pumpkins.push(kg);
    got.kg = kg;
  } else {
    s.crate[p.crop] = (s.crate[p.crop] || 0) + amount;
  }
  s.seeds[p.crop] = (s.seeds[p.crop] || 0) + c.seedsBack;
  s.harvests += 1;
  if (s.town) {
    const T = s.town;
    if (!byMachine) T.picked += 1;
    // Now and then a plant leaves a spark behind: what the splicing bench runs on. The very first
    // harvest always does. Brighter strains and the boot workshop make them likelier.
    if (!byMachine) {
      const chance = (0.04 + 0.015 * ((p.traits && p.traits.bright) || 0)) * (T.built.boots ? 2 : 1) * fx(s, 'sparks');
      // Each one found today makes the next less likely, so a full farm isn't an avalanche of them.
      const day = Math.floor(t / DAY);
      if (T.sparkDay !== day) { T.sparkDay = day; T.sparkN = 0; }
      if (T.picked === 1 || hashN(T.picked * 31 + i * 7 + (Math.floor(s.created / 1000) | 0)) < chance / (1 + T.sparkN * 0.8)) { T.sparks += 1; T.sparkN += 1; got.spark = 1; }
    }
    // Strays turn up for whoever is picking, though a machine only notices one plant in twenty.
    if (T.built.bench && (!byMachine || hashN(s.harvests * 17 + i * 13 + 5) < MACHINE_EYE) && STRAYS.some((id) => !T.found[id])) {
      const near = neighbours(i, where).map((j) => arr[j] && arr[j].crop);
      const stray = lookForStray(s, t, circumstances(s, p, t, { weather: spellKind(Math.floor(t / (6 * HOUR))), near }), hashN((T.picked + s.harvests) * 53 + i * 11 + 3));
      if (stray) got.stray = stray;
    }
  }
  const soil = soilAfter(p.soil, p.last, c.family);
  arr[i] = emptyPlot({ soil, last: c.family, lastCrop: p.crop, owned: true });
  return got;
}

// ---- Saving ----

// A tile nobody has touched. Saves leave these off the end of the fields (loading puts them back),
// so a farm that is mostly bare ground doesn't make every save big.
function untouched(p) {
  return !!p && !p.crop && !p.growth && !p.wetH && !p.last && !p.lastCrop && (p.soil == null || p.soil === 1);
}
export function serialise(s) {
  const f = Array.isArray(s.fields) ? s.fields : [];
  let n = f.length;
  while (n > 0 && untouched(f[n - 1])) n--;
  return JSON.stringify(n === f.length ? s : Object.assign({}, s, { fields: f.slice(0, n) }));
}

export function parseSave(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || !Array.isArray(s.plots) || typeof s.fuel !== 'number') {
    throw new Error('That file does not look like a Glowstead save.');
  }
  const base = newState(s.created || Date.now());
  const merged = Object.assign(base, s);
  merged.seeds = Object.assign({}, s.seeds || {});
  merged.crate = Object.assign({}, s.crate || {});
  merged.seen = Object.assign({}, s.seen || {});
  merged.study = Object.assign(emptyStudy(), s.study || {});
  const e = emptyEcon(merged.lastSim || merged.created);
  merged.econ = Object.assign(e, s.econ || {});
  if (!Array.isArray(merged.econ.ledger)) merged.econ.ledger = [];
  for (const k of ['animals', 'prog', 'mise', 'sold', 'marks', 'fairs']) merged.econ[k] = Object.assign(e[k], (s.econ || {})[k] || {});
  if (typeof merged.cash !== 'number') merged.cash = START_CASH;
  if (merged.hazards == null) merged.hazards = true;
  merged.town = cleanTown(s.town, merged.lastSim || merged.created);
  merged.areas = cleanAreas(s.areas, merged.lastSim || merged.created);
  merged.works = cleanWorks(s.works, merged.lastSim || merged.created);
  // The picker and the market runner (hired hands, until v1.4) are machines now: a farm that had them
  // gets the machines that do their jobs, well along, and stops paying wages.
  const hands = (s.econ || {}).hands;
  if (hands) {
    if (hands.picker) merged.works.lv.rover = Math.max(10, merged.works.lv.rover || 0);
    if (hands.runner) merged.works.lv.van = Math.max(10, merged.works.lv.van || 0);
    delete merged.econ.hands;
  }
  // Older saves have no traits or size on their plots. Crops still in the six old garden beds move
  // to the paddocks below (the beds are gone).
  const fromBeds = merged.plots.map((p) => Object.assign(emptyPlot(), p)).filter((p) => p.crop);
  merged.plots = [];
  // Saves from the 691-tile farm: take out the tiles under the back pond and the roadhouse track.
  let fields = s.fields;
  // (Saves trim untouched tiles off the end, so a save from then is any save longer than the
  // 136 tiles round the beds that has no tileLayout mark yet.)
  if (!s.tileLayout && Array.isArray(fields) && fields.length > 136) {
    const gone = new Set(GONE_FROM_691);
    fields = fields.filter((f, i) => {
      if (!gone.has(i)) return true;
      if (f && f.owned) merged.cash += 30;
      if (f && f.owned && f.crop) merged.seeds[f.crop] = (merged.seeds[f.crop] || 0) + 1;
      return false;
    });
  }
  // Saves from the 642-tile farm: each tile goes to the same spot on the ground in layout 3.
  if ((s.tileLayout || 0) < 3 && Array.isArray(fields) && fields.length > 136) {
    const moved = [];
    fields.forEach((f, i) => { if (i < MOVED_FROM_642.length) moved[MOVED_FROM_642[i]] = f; });
    for (let i = 0; i < moved.length; i++) if (!moved[i]) moved[i] = Object.assign(emptyPlot(), { owned: false });
    fields = moved;
  }
  // Saves from the 760-tile farm: each tile goes to the same spot on the ground in layout 4.
  if ((s.tileLayout || 0) < 4 && Array.isArray(fields) && fields.length > 136) {
    const moved = [];
    fields.forEach((f, i) => { if (i < MOVED_FROM_760.length) moved[MOVED_FROM_760[i]] = f; });
    for (let i = 0; i < moved.length; i++) if (!moved[i]) moved[i] = Object.assign(emptyPlot(), { owned: false });
    fields = moved;
  }
  // Saves from the 1014-tile farm: each tile goes to the same spot on the ground in layout 5.
  if ((s.tileLayout || 0) < 5 && Array.isArray(fields) && fields.length > 136) {
    const moved = [];
    fields.forEach((f, i) => { if (i < MOVED_FROM_1014.length) moved[MOVED_FROM_1014[i]] = f; });
    for (let i = 0; i < moved.length; i++) if (!moved[i]) moved[i] = Object.assign(emptyPlot(), { owned: false });
    fields = moved;
  }
  // Saves from the scattered farm (layout 5): each field tile takes what was on the old tile under it.
  // Crops on old tiles that no field covers move to the first empty field tiles; if the fields are
  // full, their seed comes back. The land was bought tile by tile then; now it is all the farm's.
  if ((s.tileLayout || 0) < 6 && Array.isArray(fields) && fields.length <= OLD_TILES) {
    const next = FROM_LAYOUT_5.map((j) => (j < fields.length && fields[j] ? fields[j] : null));
    const used = new Set(FROM_LAYOUT_5);
    let k = 0;
    fields.forEach((f, j) => {
      if (used.has(j) || !f || !f.crop) return;
      while (k < next.length && next[k] && next[k].crop) k++;
      if (k < next.length) next[k] = f;
      else merged.seeds[f.crop] = (merged.seeds[f.crop] || 0) + 1;
    });
    fields = next.map((f) => f || emptyPlot());
  }
  // From here on a save is moved square by square: each crop goes to the tile on the same square of
  // the ground. Crops on squares that are now a lane or the homestead's yard move to the first empty
  // tiles, or their seed comes back if the farm is full.
  const bySquare = (squareOf) => {
    const next = [];
    const spill = [];
    fields.forEach((f, j) => {
      if (!f || !f.crop) return;
      const i = tileAtSquare(...squareOf(j));
      if (i >= 0 && !next[i]) next[i] = f;
      else spill.push(f);
    });
    let k = 0;
    for (const f of spill) {
      while (k < FIELD_COUNT && next[k]) k++;
      if (k < FIELD_COUNT) next[k] = f;
      else merged.seeds[f.crop] = (merged.seeds[f.crop] || 0) + 1;
    }
    return Array.from({ length: Math.max(next.length, 0) }, (_, i) => next[i] || emptyPlot());
  };
  const from = s.tileLayout || 0;
  // The seventeen even fields (layout 6).
  if (from === 6 && Array.isArray(fields)) fields = bySquare(layout6Square);
  // The fields edge to edge (layout 7), and the scattered farm moved onto them above.
  else if ((from === 7 || from < 6) && Array.isArray(fields) && fields.length <= LAYOUT_7_COUNT) fields = bySquare(layout7Square);
  merged.tileLayout = TILE_LAYOUT;
  merged.splits = cleanSplits(s.splits);
  setSplits(merged.splits);
  // Saves leave bare tiles off the end: keep theirs and add the rest back. Every tile is the farm's.
  merged.fields = Array.isArray(fields) && fields.length <= FIELD_COUNT
    ? newFields().map((fresh, i) => (i < fields.length && fields[i] ? Object.assign(emptyPlot(), fields[i], { owned: true }) : fresh))
    : newFields();
  // Crops from the old beds go to the first empty paddock tiles, or their seed comes back.
  let k = 0;
  for (const p of fromBeds) {
    while (k < merged.fields.length && merged.fields[k].crop) k++;
    if (k < merged.fields.length) merged.fields[k] = Object.assign(p, { owned: true });
    else merged.seeds[p.crop] = (merged.seeds[p.crop] || 0) + 1;
  }
  for (const id of ['zipcress', 'saltbush', 'wheat', 'rattlebean']) if (merged.seeds[id] == null) merged.seeds[id] = newState(0).seeds[id];
  return merged;
}

export function loadLocal(storage) {
  try {
    const text = storage.getItem(KEY);
    return text ? parseSave(text) : null;
  } catch (e) {
    return null;
  }
}

export function saveLocal(storage, s) {
  try {
    storage.setItem(KEY, serialise(s));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearLocal(storage) {
  try { storage.removeItem(KEY); } catch (e) { /* ignore */ }
}

// ---- Friendly time text ----

export function formatDuration(h) {
  if (h < 1 / 60) return 'moments';
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 24) {
    const all = Math.round(h * 60); // whole minutes first, so 7.999 hours is 8 h and not 7 h 60 min
    const hh = Math.floor(all / 60);
    const mm = all % 60;
    return mm && hh < 10 ? `${hh} h ${mm} min` : `${Math.round(h)} h`;
  }
  const totalH = Math.round(h);
  const d = Math.floor(totalH / 24);
  const rh = totalH - d * 24;
  if (d >= 14) return `${Math.round(h / 24 / 7)} weeks`;
  return rh ? `${d} day${d > 1 ? 's' : ''} ${rh} h` : `${d} day${d > 1 ? 's' : ''}`;
}
