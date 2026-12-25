const LEVELS=[
{"name": "1 Same steps", "help": "Swipe. You walk with Dad's doll, and he walks too.", "rows": ["D.#.d", "#...#", "#####", "G.#.g", "#...#"], "hold": {"G": "D"}},
{"name": "2 The shelf", "help": "Walk into the shelf to swap what's in your hands.", "rows": ["D.d..", "#####", "G..S.", "....g"], "hold": {"G": "D"}},
{"name": "3 One short", "help": "", "rows": ["D...d", ".#...", "#####", "#G.g#", "#...#"], "hold": {"G": "D"}},
{"name": "4 Next door", "help": "Now you're holding yourself: one step and you can't stop.", "rows": ["Gg.#.", ".#..#", "#...S", "#####", "...d.", "...#D"], "hold": {"G": "G", "S": "D"}},
{"name": "5 In the way", "help": "Walk into someone to swap dolls.", "rows": ["##DG", ".#d.", "..g."], "hold": {"G": "D"}},
{"name": "6 Two rooms", "help": "You're holding each other: you step, he steps, and so on until one of you bumps.", "rows": [".##.#", "..d..", "D#...", "#####", "....g", "G...#", ".#..."], "hold": {"G": "D", "D": "G"}},
{"name": "7 Round the corner", "help": "", "rows": ["g...#", "#..G.", ".#..d", "#.#.D"], "hold": {"G": "D", "D": "G"}},
{"name": "8 Far apart", "help": "", "rows": ["D.#.", "....", "..dG", ".#.g"], "hold": {"G": "G", "D": "D"}},
{"name": "9 Middle of the floor", "help": "", "rows": ["S.Dg.", "d...G", "#...."], "hold": {"G": "D", "D": "G"}},
{"name": "10 Into his arms", "help": "", "rows": ["##..", "#D#.", "..gd", "G..."], "hold": {"G": "D", "D": "G"}},
{"name": "11 Little brother", "help": "My brother is asleep, and his doll is on the shelf.", "rows": [".#..", "G...", "S.#g", "####", "...d", ".DB."], "hold": {"G": "D", "S": "B"}},
{"name": "12 Beside the bed", "help": "His doll isn't here, but he'll hold one for you.", "rows": ["...D", ".gBd", "G..."], "hold": {"G": "D", "D": "G"}},
{"name": "13 Nap time", "help": "", "rows": [".Bg#", "#.d.", ".#DG"], "hold": {"G": "D", "D": "G"}}
];
if(typeof module!=='undefined')module.exports=LEVELS;
