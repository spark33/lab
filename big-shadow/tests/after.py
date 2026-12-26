"""Big Shadow, idea 38: who does what after a Look. Data only; rig3.py draws it. See repair.md.
The wall ALWAYS stays as they saw it. MOVED = endings where it really has to change."""
# which way they look at the start, where it isn't the drawing's own way
FACE = {(1, 0): dict(cat=-1), (2, 0): dict(goose=-1), (3, 0): dict(burglar=1), (5, 0): dict(frog=-1), (7, 0): dict(cat=-1, mouse=-1),
        (7, 1): dict(goose=-1, mouse=-1), (8, 1): dict(leo=-1, goose=-1), (6, 0): dict(goose=1), (9, 0): dict(cat=-1)}
POSE = {(9, 0): dict(dog='asleep'), (9, 1): dict(dog='asleep')}
C = lambda d: ('candle', d)             # a place next to the candle
def o(x=None, z=None, pose=None, face=None, **k):
    return {a: b for a, b in dict(x=x, z=z, pose=pose, face=face, **k).items() if b is not None}
OUT_R = 195
AFTER = {
 (1,0,'night'): dict(cat=o(165, 40, face=1)),
 (1,0,'bite'): dict(cat=o(80, 63, 'happy', -1), mouse=o(pose='scared')),
 (1,0,'win'): dict(cat=o(OUT_R, 15, 'run', 1), mouse=o(pose='proud')),
 (1,0,'small'): dict(cat=o(104, 50, 'happy', -1), mouse=o(pose='scared')),
 (1,0,'blank'): dict(cat=o(60, 64, 'asleep', -1), mouse=o(gone=True)),
 (2,0,'night'): dict(leo=o(gone=True)),
 (2,0,'goose'): dict(goose=o(77, 22, 'bite', -1), leo=o(pose='scared'), ada=o(pose='sad')),
 (2,0,'win'): dict(leo=o(70, 34, 'love'), ada=o(83, 20, 'love'), goose=o(pose='calm')),
 (2,0,'giant'): dict(leo=o(76, 46, 'happy'), ada=o(pose='proud')),
 (2,0,'apart'): dict(leo=o(pose='sad', face=-1), ada=o(pose='sad', face=-1)),
 (2,0,'blank'): dict(leo=o(pose='sad', face=-1), ada=o(77, 22)),
 (3,0,'night'): dict(burglar=o(100, 40)),
 (3,0,'arrest'): dict(burglar=o(103, 54, 'sad', -1), granny=o(pose='happy')),
 (3,0,'admirer'): dict(granny=o(66, 54, 'love', 1), burglar=o(C(13), C(-1), 'sad')),
 (3,0,'win'): dict(burglar=o(8, 40, 'scared', -1), granny=o(pose='happy')),
 (3,0,'half'): dict(burglar=o(108, 42, 'happy'), granny=o(pose='sad')),
 (3,0,'proud'): dict(burglar=o(108, 42, 'proud'), granny=o(pose='scared')),
 (4,0,'night'): {},
 (4,0,'antlers'): dict(man=o(112, 50, 'scared')),
 (4,0,'win'): dict(man=o(pose='hair')),
 (4,0,'chest'): dict(man=o(70, 51, 'proud')),
 (4,0,'bald'): dict(man=o(pose='sad')),
 (4,0,'blank'): dict(man=o(pose='scared')),
 (5,0,'night'): {},
 (5,0,'self'): dict(king=o(62, 17, 'bow', 1), frog=o(pose='sad')),
 (5,0,'win'): dict(king=o(94, 60, 'bow', 1), frog=o(pose='proud', face=-1)),
 (5,0,'kiss'): dict(king=o(104, 70, 'love', 1), frog=o(pose='scared', face=-1)),
 (5,0,'monster'): dict(king=o(12, 30, 'scared', -1), frog=o(pose='proud')),
 (5,0,'step'): dict(king=o(145, 56, 'proud', 1), frog=o(pose='sad')),
 (7,0,'night'): dict(cat=o(158, 40, face=1), cheese=o(182, 41), mouse=o(pose='sad')),
 (7,0,'bite'): dict(cat=o(102, 63, 'happy', 1), mouse=o(pose='scared', face=-1)),
 (7,0,'goosebite'): dict(cat=o(OUT_R, 15, 'run', 1), goose=o(107, 20, 'proud', -1)),
 (7,0,'flee'): dict(cat=o(160, 20, 'run', 1), cheese=o(182, 21), mouse=o(pose='sad')),
 (7,0,'guard'): dict(cat=o(96, 24, 'proud', -1), mouse=o(pose='sad')),
 (7,0,'blank'): dict(cat=o(95, 27, 'happy', -1)),
 (7,1,'night2'): dict(goose=o(91, 25, face=-1)),
 (7,1,'goosecheese'): dict(goose=o(91, 26, 'bite', -1), mouse=o(pose='sad')),
 (7,1,'win'): dict(mouse=o(89, 27, 'love', -1), goose=o(110, 22, 'proud', -1)),
 (7,1,'chick'): dict(goose=o(105, 61, 'love', 1), mouse=o(pose='scared', face=-1)),
 (7,1,'diet'): dict(mouse=o(pose='proud')),
 (7,1,'blank'): dict(goose=o(91, 26, 'bite', -1), mouse=o(pose='sad')),
 (8,0,'night'): dict(window='shut'),
 (8,0,'giant'): dict(window='empty', ada=o(pose='sad')),
 (8,0,'down'): dict(window='empty', ladder=o(gone=True), leo=o(125, 20, 'happy', -1), ada=o(75, 20, 'happy'), goose=o(105, 50, face=-1)),
 (8,0,'gooseup'): dict(window='scared', goose=o(90, 51, 'proud', lift=22), ada=o(pose='scared')),
 (8,0,'short'): dict(window='sad', ada=o(pose='sad')),
 (8,0,'wait'): dict(window='happy', ada=o(pose='happy', face=-1)),
 # 6 the wolf
 (6,0,'night'): dict(wolf=o(100, 26, face=1)),
 (6,0,'win'): dict(wolf=o(pose='full'), granny=o(pose='happy', face=-1), goose=o(pose='calm')),
 (6,0,'bite'): dict(wolf=o(90, 24, 'bite', 1), granny=o(pose='scared')),
 (6,0,'tail'): dict(wolf=o(pose='sad', face=1), goose=o(49, 53, 'bite', 1), granny=o(pose='scared')),
 (6,0,'bigdinner'): dict(wolf=o(82, 27, 'happy', 1), granny=o(pose='scared')),
 (6,0,'giantgoose'): dict(wolf=o(95, 24, 'scared', 1), goose=o(pose='proud'), granny=o(pose='sad', face=-1)),
 (6,0,'nowolf'): dict(wolf=o(82, 27, 'proud', 1), granny=o(pose='happy', face=-1)),
 (6,0,'free'): dict(wolf=o(82, 27, 'happy', 1), granny=o(pose='scared')),
 (6,0,'half'): dict(wolf=o(82, 27, 'happy', 1), granny=o(pose='scared')),
 (7,0,'claim'): dict(cat=o(96, 24, 'scared', 1), mouse=o(pose='sad', face=-1)),
 (8,1,'night2'): dict(leo=o(108, 47, face=-1)),
 (8,1,'win'): dict(leo=o(89, 22, 'love', -1), ada=o(pose='love'), goose=o(112, 26, 'proud', -1)),
 (8,1,'between'): dict(leo=o(186, 24, 'scared', 1), ada=o(pose='sad'), goose=o(pose='proud')),
 (8,1,'adabite'): dict(ada=o(20, 24, 'scared', -1), goose=o(92, 26, 'bite', -1), leo=o(pose='sad')),
 (8,1,'tail'): dict(ada=o(pose='sad', face=-1), goose=o(pose='proud'), leo=o(pose='sad')),
 (8,1,'apart'): dict(leo=o(pose='sad'), ada=o(pose='sad')),
 # 9 bedtime; the baby stands at the front edge and is no shadow
 (9,0,'night'): dict(cat=o(140, 92, face=1), baby=o(pose='sad')),
 (9,0,'bite'): dict(cat=o(111, 63, 'happy', -1), mouse=o(pose='scared', face=1), baby=o(pose='happy')),
 (9,0,'chase'): dict(cat=o(172, 34, 'run', 1), dog=o(134, 40, 'happy', -1), baby=o(pose='happy')),
 (9,0,'leave'): dict(cat=o(gone=True), mouse=o(pose='proud')),
 (9,0,'watch'): dict(cat=o(130, 92, face=1)),
 (9,1,'win'): dict(baby=o(pose='asleep'), mouse=o(pose='asleep')),
 (9,1,'monster'): dict(mouse=o(pose='proud'), baby=o(186, 100, 'scared')),
 (9,1,'pet'): dict(mouse=o(pose='scared'), baby=o(114, 84, 'happy', -1)),
 (9,1,'ride'): dict(dog=o(pose='happy'), baby=o(76, 96, 'happy', -1)),
 (9,1,'bright'): dict(baby=o(pose='happy')),
}
MOVED = {(8,0,'down'), (9,0,'leave')}  # GOES ON: the room is a new one, so the wall is live again
# eyes in the dark: (sideways as a share of the width, height as a share of the height)
EYES = dict(mouse=(.22, .6), cat=(.28, .75), leo=(.1, .82), ada=(.1, .82), goose=(.25, .88), burglar=(.1, .84), granny=(.1, .82),
            man=(.08, .82), frog=(.05, .85), king=(.05, .75), wolf=(.3, .75))
# after a win the shadows slide the last few units. SLIDE: these two meet nose to nose; PAIRS: {pic: {thing: (onto whom, sideways as a share of that one's width)}}
SLIDE = {(2, 0): ('leo', 'ada')}
PAIRS = {4: dict(plant=('man', 0)), 5: dict(crown=('frog', 0)), 6: dict(granny=('wolf', -.08))}
