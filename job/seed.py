import json
n=lambda **k:k
json.dump(n(name='SeedPod',days=4,budget=6,drops=[[-2,11],[2,9]],stones=[],nests=[[0,8],[-4,8],[4,4]],blooms=[]),open('l_seed.json','w'))
json.dump(n(name='Haw1',days=4,budget=3,drops=[],stones=[],nests=[],blooms=[[0,8],[-5,4]]),open('l_h1.json','w'))
json.dump(n(name='Haw1_budget4',days=4,budget=4,drops=[],stones=[],nests=[],blooms=[[0,8],[-5,4]]),open('l_h1b.json','w'))
json.dump(n(name='Haw2',days=3,budget=4,drops=[],stones=[],nests=[],blooms=[[6,1],[-5,9]]),open('l_h2.json','w'))
