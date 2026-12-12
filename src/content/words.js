export const COMMON_WORDS = [
  // Core high-frequency everyday words
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it',
  'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this',
  'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or',
  'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so',
  'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when',
  'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people',
  'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back',
  'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even',
  'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'part',

  // Everyday verbs, nouns & adjectives (balanced a-z)
  'about', 'above', 'across', 'action', 'active', 'actual', 'adapt', 'added', 'adjust', 'admit',
  'adopt', 'advance', 'advice', 'affect', 'afford', 'after', 'again', 'against', 'agent', 'agree',
  'ahead', 'aimed', 'alarm', 'alert', 'align', 'alive', 'allow', 'almost', 'alone', 'along',
  'alpha', 'already', 'alter', 'always', 'among', 'amount', 'anchor', 'ancient', 'angle', 'animal',
  'answer', 'anyone', 'anyway', 'apart', 'appeal', 'appear', 'apple', 'apply', 'april', 'arena',
  'argue', 'arise', 'armor', 'around', 'arrange', 'arrive', 'arrow', 'artist', 'aspect', 'assert',
  'assess', 'asset', 'assign', 'assist', 'assume', 'attach', 'attack', 'attend', 'audio', 'author',
  'autumn', 'avenue', 'avoid', 'awake', 'award', 'aware', 'away', 'awful', 'axis', 'backup',
  'badge', 'balance', 'ballot', 'banana', 'banner', 'barely', 'barrel', 'barrier', 'base', 'basic',
  'basket', 'batch', 'battery', 'beacon', 'beam', 'become', 'before', 'begin', 'behalf', 'behind',
  'being', 'belief', 'belong', 'below', 'bench', 'benefit', 'beside', 'better', 'beyond', 'binary',
  'binding', 'biology', 'blank', 'blast', 'blend', 'bless', 'blind', 'blink', 'block', 'bloom',
  'board', 'bonus', 'boost', 'border', 'borrow', 'bottle', 'bottom', 'bounce', 'bound', 'branch',
  'brand', 'brave', 'bread', 'break', 'breath', 'breeze', 'bridge', 'brief', 'bright', 'bring',
  'broad', 'broken', 'bronze', 'browse', 'brush', 'budget', 'buffer', 'build', 'bullet', 'bundle',
  'burden', 'burst', 'button', 'buyer', 'cabin', 'cable', 'cache', 'calm', 'camera', 'campus',
  'cancel', 'candle', 'canvas', 'capable', 'carbon', 'career', 'careful', 'cargo', 'carpet', 'carry',
  'carve', 'castle', 'casual', 'catch', 'cause', 'center', 'central', 'century', 'certain', 'chain',
  'chair', 'chalk', 'chance', 'change', 'channel', 'chaos', 'chapter', 'charge', 'chart', 'chase',
  'cheap', 'check', 'cheer', 'cheese', 'chest', 'chief', 'child', 'choice', 'choose', 'chord',
  'circle', 'citizen', 'city', 'claim', 'clamp', 'class', 'clean', 'clear', 'clerk', 'click',
  'client', 'cliff', 'climb', 'clock', 'close', 'cloth', 'cloud', 'clown', 'cluster', 'coach',
  'coast', 'cobalt', 'code', 'coffee', 'cohort', 'collect', 'colony', 'color', 'column', 'combat',
  'combine', 'comedy', 'comfort', 'command', 'comment', 'commit', 'common', 'compact', 'company', 'compare',
  'compile', 'complex', 'comply', 'compose', 'compute', 'concept', 'concern', 'concise', 'conduct', 'confirm',
  'connect', 'consent', 'consist', 'console', 'constant', 'contact', 'contain', 'content', 'contest', 'context',
  'control', 'convert', 'cookie', 'copper', 'copy', 'corner', 'correct', 'cosmic', 'cotton', 'council',
  'count', 'counter', 'country', 'couple', 'course', 'court', 'cover', 'craft', 'crane', 'crash',
  'crate', 'crawl', 'create', 'credit', 'creek', 'crest', 'crisis', 'crisp', 'critic', 'cross',
  'crowd', 'crown', 'crucial', 'cruise', 'crunch', 'crush', 'crystal', 'culture', 'curious', 'current',
  'curtain', 'curve', 'custom', 'cycle', 'daily', 'damage', 'dance', 'danger', 'dark', 'data',
  'dawn', 'debate', 'decade', 'decide', 'decimal', 'declare', 'decline', 'decode', 'decor', 'deep',
  'default', 'defeat', 'defend', 'define', 'degree', 'delay', 'delete', 'deliver', 'demand', 'demo',
  'denial', 'dense', 'depend', 'deploy', 'depth', 'derive', 'desert', 'design', 'desire', 'desktop',
  'detail', 'detect', 'device', 'devote', 'diagram', 'dial', 'dialog', 'diamond', 'diary', 'differ',
  'digest', 'digital', 'dinner', 'direct', 'discuss', 'display', 'dispute', 'distant', 'diverse', 'divide',
  'doctor', 'domain', 'donate', 'double', 'doubt', 'dozen', 'draft', 'dragon', 'drain', 'drama',
  'draw', 'dream', 'dress', 'drift', 'drill', 'drink', 'drive', 'driver', 'drop', 'drum',
  'duplex', 'during', 'dynamic', 'eager', 'eagle', 'early', 'earth', 'easily', 'echo', 'eclipse',
  'edge', 'edit', 'editor', 'educate', 'effect', 'effort', 'either', 'elastic', 'elbow', 'elder',
  'elect', 'element', 'elevate', 'elite', 'embark', 'emerge', 'emotion', 'empire', 'employ', 'empty',
  'enable', 'encode', 'encore', 'endless', 'endorse', 'energy', 'enforce', 'engage', 'engine', 'enhance',
  'enjoy', 'enough', 'ensure', 'enter', 'entire', 'entity', 'entry', 'envelope', 'equal', 'equip',
  'eraser', 'error', 'escape', 'essay', 'estate', 'estimate', 'ethic', 'evening', 'event', 'every',
  'evidence', 'evolve', 'exact', 'examine', 'example', 'exceed', 'excel', 'except', 'excess', 'exchange',
  'excite', 'exclude', 'excuse', 'execute', 'exercise', 'exhibit', 'exist', 'exit', 'expand', 'expect',
  'expense', 'expert', 'explain', 'explore', 'export', 'expose', 'express', 'extend', 'extra', 'extract',
  'fabric', 'facade', 'factor', 'factory', 'faculty', 'fail', 'fair', 'faith', 'falcon', 'fall',
  'false', 'family', 'famous', 'fancy', 'far', 'farm', 'fashion', 'fast', 'fatal', 'father',
  'fault', 'favor', 'feast', 'feature', 'federal', 'feedback', 'feel', 'fellow', 'female', 'fence',
  'ferry', 'fetch', 'fever', 'fiber', 'fiction', 'field', 'fierce', 'fifth', 'fifty', 'fight',
  'figure', 'file', 'fill', 'filter', 'final', 'finance', 'find', 'fine', 'finger', 'finish',
  'finite', 'fire', 'firm', 'fiscal', 'five', 'fixed', 'fixture', 'flag', 'flame', 'flash',
  'flat', 'flavor', 'fleet', 'flesh', 'flex', 'flight', 'flip', 'float', 'flock', 'flood',
  'floor', 'flora', 'flour', 'flow', 'flower', 'fluent', 'fluid', 'flush', 'focus', 'folder',
  'follow', 'font', 'food', 'foot', 'force', 'forest', 'forever', 'forget', 'forgive', 'fork',
  'form', 'formal', 'format', 'former', 'formula', 'fort', 'forth', 'fortune', 'forum', 'forward',
  'fossil', 'foster', 'found', 'four', 'fox', 'frame', 'frank', 'freeze', 'fresh', 'friend',
  'fright', 'front', 'frost', 'frozen', 'fruit', 'fuel', 'full', 'function', 'fund', 'funny',
  'furnace', 'further', 'fusion', 'future', 'gadget', 'galaxy', 'gallery', 'gallon', 'game', 'garage',
  'garden', 'garlic', 'garment', 'gather', 'gauge', 'gaze', 'gear', 'gender', 'general', 'genius',
  'gentle', 'genuine', 'gesture', 'ghost', 'giant', 'gift', 'ginger', 'given', 'glacial', 'glance',
  'glass', 'glide', 'glimpse', 'global', 'globe', 'glory', 'gloss', 'glove', 'glow', 'glue',
  'goal', 'gold', 'golden', 'golf', 'govern', 'grace', 'grade', 'grain', 'grand', 'grant',
  'grape', 'graph', 'grasp', 'grass', 'grateful', 'gravity', 'gray', 'great', 'green', 'greet',
  'grid', 'grief', 'grill', 'grind', 'grip', 'grocer', 'ground', 'group', 'grow', 'growth',
  'guard', 'guess', 'guest', 'guide', 'guitar', 'habit', 'hammer', 'handle', 'happen', 'happy',
  'harbor', 'hardly', 'hardware', 'harmony', 'harvest', 'haste', 'haven', 'hazard', 'header', 'health',
  'heart', 'heat', 'heavy', 'hedge', 'height', 'helmet', 'help', 'helpful', 'herald', 'hero',
  'hidden', 'high', 'highway', 'hinge', 'hint', 'history', 'hobby', 'holder', 'hollow', 'honest',
  'honey', 'honor', 'horizon', 'horror', 'horse', 'host', 'hotel', 'hour', 'house', 'hover',
  'human', 'humble', 'humor', 'hundred', 'hunger', 'hunter', 'hurry', 'hybrid', 'icon', 'idea',
  'ideal', 'identify', 'idle', 'ignite', 'ignore', 'image', 'imagine', 'impact', 'import', 'impose',
  'improve', 'impulse', 'inch', 'include', 'income', 'index', 'indicate', 'indoor', 'induce', 'infant',
  'inform', 'initial', 'inject', 'injury', 'inner', 'input', 'inquire', 'insect', 'insert', 'inside',
  'insight', 'insist', 'inspect', 'inspire', 'install', 'instant', 'instead', 'intact', 'intend', 'intense',
  'intent', 'interact', 'interest', 'interior', 'internal', 'invent', 'invest', 'invite', 'involve', 'iron',
  'island', 'isolate', 'issue', 'item', 'ivory', 'jacket', 'jaguar', 'jar', 'jargon', 'jazz',
  'jeans', 'jelly', 'jersey', 'jester', 'jewel', 'jigsaw', 'job', 'jockey', 'join', 'joint',
  'joke', 'jolly', 'journal', 'journey', 'joy', 'joyful', 'judge', 'juice', 'jumble', 'jump',
  'junction', 'jungle', 'junior', 'juror', 'just', 'justice', 'justify', 'kayak', 'keel', 'keep',
  'kernel', 'kettle', 'key', 'keyboard', 'keycap', 'kick', 'kidney', 'kind', 'kinetic', 'king',
  'kingdom', 'kitchen', 'kite', 'kitten', 'knack', 'knee', 'kneel', 'knife', 'knight', 'knit',
  'knock', 'knot', 'know', 'knowledge', 'knuckle', 'koala', 'label', 'labor', 'ladder', 'lady',
  'lake', 'lamp', 'land', 'landing', 'lane', 'language', 'lantern', 'laptop', 'large', 'laser',
  'last', 'late', 'later', 'latest', 'latter', 'laugh', 'launch', 'lavish', 'law', 'layer',
  'layout', 'lazy', 'lead', 'leader', 'leaf', 'league', 'lean', 'learn', 'lease', 'least',
  'leather', 'leave', 'lecture', 'ledger', 'left', 'legacy', 'legal', 'legend', 'lemon', 'length',
  'lens', 'less', 'lesson', 'letter', 'level', 'lever', 'lexical', 'liberty', 'library', 'license',
  'life', 'lift', 'light', 'likely', 'limit', 'linear', 'linger', 'link', 'lion', 'liquid',
  'list', 'listen', 'liter', 'little', 'live', 'lively', 'living', 'load', 'local', 'locate',
  'lock', 'lodge', 'logic', 'lonely', 'long', 'loop', 'loose', 'lounge', 'loyal', 'lucid',
  'luck', 'lucky', 'lunar', 'lunch', 'luxury', 'lyric', 'machine', 'macro', 'magic', 'magnet',
  'maiden', 'mail', 'main', 'major', 'maker', 'manage', 'manner', 'manual', 'maple', 'marble',
  'march', 'margin', 'marine', 'mark', 'market', 'marvel', 'mask', 'mason', 'master', 'match',
  'matrix', 'matter', 'mature', 'maxim', 'maximum', 'maybe', 'mayor', 'meadow', 'mean', 'measure',
  'medal', 'media', 'medium', 'melody', 'member', 'memory', 'mental', 'mention', 'menu', 'mercy',
  'merge', 'merit', 'message', 'metal', 'meter', 'method', 'metric', 'middle', 'midnight', 'mighty',
  'mild', 'mile', 'milk', 'million', 'mimic', 'mind', 'mineral', 'minimal', 'minimum', 'minor',
  'mint', 'minute', 'miracle', 'mirror', 'mission', 'mistake', 'mixed', 'mixer', 'mobile', 'modal',
  'mode', 'model', 'modern', 'modify', 'module', 'moment', 'monitor', 'monkey', 'month', 'mood',
  'moral', 'morning', 'mortal', 'mosaic', 'motion', 'motive', 'motor', 'mount', 'mountain', 'mouse',
  'mouth', 'move', 'movie', 'much', 'muddy', 'muffin', 'multiple', 'muscle', 'museum', 'music',
  'mutual', 'mystery', 'myth', 'name', 'narrow', 'nation', 'native', 'nature', 'naval', 'navigate',
  'near', 'nearby', 'nearly', 'neat', 'neck', 'need', 'needle', 'neither', 'nephew', 'nerve',
  'nest', 'network', 'neutral', 'never', 'newest', 'next', 'nice', 'nickel', 'night', 'nimble',
  'nine', 'noble', 'node', 'noise', 'nominal', 'normal', 'north', 'notable', 'note', 'nothing',
  'notice', 'notion', 'novel', 'nowhere', 'nozzle', 'nuclear', 'number', 'nurse', 'nutmeg', 'nylon',

  // Rich q, x, z, j, k, v, w coverage + technical/studio vocabulary
  'oasis', 'object', 'oblige', 'obscure', 'observe', 'obtain', 'obvious', 'ocean', 'octave', 'odd',
  'offend', 'offer', 'office', 'offset', 'often', 'olive', 'omega', 'omit', 'once', 'online',
  'open', 'opera', 'opinion', 'oppose', 'optic', 'optimal', 'option', 'orange', 'orbit', 'order',
  'organ', 'orient', 'origin', 'other', 'ounce', 'outer', 'output', 'outside', 'oval', 'oven',
  'overall', 'overcome', 'overlap', 'oxford', 'oxygen', 'ozone', 'pace', 'pack', 'package', 'packet',
  'paddle', 'page', 'paint', 'pair', 'palace', 'pale', 'palm', 'panel', 'panic', 'paper',
  'parade', 'parcel', 'parent', 'park', 'parse', 'parser', 'partial', 'partner', 'party', 'pass',
  'passage', 'passive', 'pasta', 'paste', 'patch', 'patent', 'path', 'patient', 'patrol', 'pattern',
  'pause', 'pave', 'peace', 'peak', 'peanut', 'pearl', 'pedal', 'pencil', 'pending', 'penny',
  'pepper', 'percent', 'perfect', 'perform', 'perhaps', 'period', 'permit', 'persist', 'person', 'petal',
  'phase', 'phone', 'photo', 'phrase', 'physics', 'piano', 'pick', 'picnic', 'picture', 'piece',
  'pilot', 'pinch', 'pine', 'pink', 'pioneer', 'pixel', 'pizza', 'place', 'plain', 'plan',
  'plane', 'planet', 'plank', 'plant', 'plastic', 'plate', 'plateau', 'player', 'please', 'pledge',
  'plenty', 'plot', 'plow', 'pluck', 'plug', 'plugin', 'plunge', 'plural', 'plus', 'pocket',
  'poem', 'poet', 'point', 'poise', 'polar', 'policy', 'polish', 'polite', 'poll', 'pond',
  'pool', 'popular', 'portal', 'portion', 'port', 'pose', 'position', 'positive', 'possess', 'post',
  'posture', 'pottery', 'pouch', 'pound', 'pour', 'powder', 'power', 'practice', 'praise', 'predict',
  'prefer', 'prefix', 'premier', 'prepare', 'present', 'preserve', 'press', 'pretty', 'prevail', 'prevent',
  'preview', 'price', 'pride', 'primary', 'prime', 'prince', 'print', 'prior', 'prism', 'privacy',
  'private', 'prize', 'probe', 'problem', 'proceed', 'process', 'produce', 'product', 'profile', 'profit',
  'program', 'project', 'promise', 'promote', 'prompt', 'proof', 'proper', 'propose', 'protect', 'protein',
  'proud', 'prove', 'provide', 'proxy', 'public', 'publish', 'pulse', 'pumpkin', 'punch', 'pupil',
  'puppet', 'pure', 'purple', 'purpose', 'pursue', 'push', 'puzzle', 'pyramid', 'quack', 'quad',
  'quail', 'quake', 'qualify', 'quality', 'quant', 'quantum', 'quarry', 'quart', 'quarter', 'quartz',
  'quash', 'queen', 'quell', 'quench', 'query', 'quest', 'queue', 'quick', 'quiet', 'quill',
  'quilt', 'quince', 'quintet', 'quip', 'quirk', 'quit', 'quite', 'quiver', 'quiz', 'quota',
  'quote', 'rabbit', 'race', 'radar', 'radial', 'radio', 'radius', 'rail', 'rain', 'raise',
  'rally', 'ramble', 'ramp', 'ranch', 'random', 'range', 'rank', 'rapid', 'rare', 'rate',
  'rather', 'ratio', 'raven', 'raw', 'razor', 'reach', 'react', 'read', 'ready', 'real',
  'realize', 'realm', 'reason', 'rebel', 'rebuild', 'recall', 'receive', 'recent', 'recipe', 'reckon',
  'record', 'recover', 'recruit', 'reduce', 'refine', 'reflect', 'reform', 'refresh', 'refuse', 'regard',
  'region', 'register', 'regret', 'regular', 'reject', 'relate', 'relax', 'release', 'relief', 'rely',
  'remain', 'remark', 'remedy', 'remind', 'remote', 'remove', 'render', 'renew', 'repair', 'repeat',
  'replace', 'reply', 'report', 'request', 'require', 'rescue', 'research', 'reserve', 'reset', 'reside',
  'resist', 'resolve', 'resort', 'resource', 'respect', 'respond', 'restore', 'result', 'resume', 'retail',
  'retain', 'retire', 'return', 'reveal', 'revenge', 'revenue', 'reverse', 'review', 'revise', 'revive',
  'reward', 'rhythm', 'ribbon', 'rice', 'rich', 'riddle', 'ridge', 'rifle', 'right', 'rigid',
  'ring', 'rinse', 'riot', 'ripple', 'rise', 'risk', 'ritual', 'rival', 'river', 'road',
  'roam', 'roast', 'robot', 'robust', 'rock', 'rocket', 'roller', 'roman', 'roof', 'room',
  'root', 'rope', 'rose', 'rotate', 'rough', 'round', 'route', 'routine', 'rover', 'royal',
  'rubber', 'ruby', 'rudder', 'rugby', 'ruin', 'rule', 'rumor', 'runner', 'rural', 'rust',
  'rustic', 'sack', 'sacred', 'saddle', 'safari', 'safe', 'safety', 'sage', 'sail', 'saint',
  'salad', 'salary', 'sale', 'salmon', 'salon', 'salt', 'salute', 'sample', 'sand', 'sandal',
  'sanity', 'sapphire', 'satin', 'satisfy', 'sauce', 'save', 'saving', 'savor', 'scale', 'scan',
  'scarce', 'scare', 'scarf', 'scene', 'scent', 'schedule', 'schema', 'scheme', 'school', 'science',
  'scope', 'score', 'scout', 'scrap', 'scrape', 'scratch', 'screen', 'script', 'scroll', 'sculpt',
  'search', 'season', 'seat', 'second', 'secret', 'section', 'sector', 'secure', 'seed', 'seek',
  'seem', 'segment', 'select', 'self', 'sell', 'seminar', 'senior', 'sense', 'sensor', 'sentence',
  'separate', 'sequel', 'sequence', 'series', 'serious', 'serve', 'server', 'service', 'session', 'settle',
  'seven', 'several', 'severe', 'shade', 'shadow', 'shaft', 'shake', 'shallow', 'shame', 'shape',
  'share', 'sharp', 'shatter', 'shave', 'shear', 'shed', 'sheep', 'sheer', 'sheet', 'shelf',
  'shell', 'shelter', 'shield', 'shift', 'shine', 'ship', 'shirt', 'shock', 'shoe', 'shoot',
  'shop', 'shore', 'short', 'should', 'shoulder', 'shout', 'shove', 'shovel', 'show', 'shower',
  'shred', 'shrewd', 'shrimp', 'shrine', 'shrink', 'shrug', 'shutter', 'shuttle', 'shy', 'sibling',
  'side', 'siege', 'sift', 'sigh', 'sight', 'sign', 'signal', 'silent', 'silk', 'silly',
  'silver', 'similar', 'simple', 'simply', 'since', 'sincere', 'single', 'sink', 'siren', 'sister',
  'site', 'situate', 'six', 'sixth', 'sixty', 'size', 'skate', 'sketch', 'skill', 'skim',
  'skin', 'skip', 'skirt', 'skull', 'sky', 'slab', 'slack', 'slam', 'slant', 'slap',
  'slash', 'slate', 'sled', 'sleek', 'sleep', 'sleet', 'sleeve', 'slice', 'slick', 'slide',
  'slight', 'slim', 'sling', 'slip', 'slope', 'slot', 'slow', 'slumber', 'small', 'smart',
  'smash', 'smell', 'smile', 'smoke', 'smooth', 'snack', 'snail', 'snake', 'snap', 'snare',
  'snatch', 'sneak', 'sniff', 'snow', 'snug', 'soak', 'soap', 'soar', 'sober', 'soccer',
  'social', 'socket', 'soda', 'sofa', 'soft', 'software', 'soil', 'solar', 'soldier', 'sole',
  'solid', 'solo', 'solve', 'somehow', 'someone', 'song', 'soon', 'soothe', 'sorry', 'sort',
  'soul', 'sound', 'soup', 'source', 'south', 'space', 'spade', 'span', 'spare', 'spark',
  'sparkle', 'speak', 'spear', 'special', 'species', 'specify', 'speech', 'speed', 'spell', 'spend',
  'sphere', 'spice', 'spider', 'spike', 'spill', 'spin', 'spine', 'spiral', 'spirit', 'splash',
  'split', 'spoil', 'spoke', 'sponge', 'sponsor', 'spoon', 'sport', 'spot', 'spout', 'spray',
  'spread', 'spring', 'sprint', 'sprout', 'spur', 'squad', 'square', 'squash', 'squeeze', 'stable',
  'stack', 'stadium', 'staff', 'stage', 'stain', 'stair', 'stake', 'stale', 'stalk', 'stall',
  'stamp', 'stand', 'standard', 'staple', 'star', 'stare', 'start', 'state', 'static', 'station',
  'statue', 'status', 'stay', 'steady', 'steak', 'steal', 'steam', 'steel', 'steep', 'steer',
  'stem', 'step', 'stereo', 'stern', 'stew', 'stick', 'stiff', 'still', 'sting', 'stink',
  'stir', 'stitch', 'stock', 'stomach', 'stone', 'stool', 'stoop', 'stop', 'storage', 'store',
  'storm', 'story', 'stove', 'strain', 'strand', 'strange', 'strap', 'straw', 'stray', 'streak',
  'stream', 'street', 'strength', 'stress', 'stretch', 'strict', 'stride', 'strike', 'string', 'strip',
  'stripe', 'strive', 'stroke', 'stroll', 'strong', 'struct', 'struggle', 'stub', 'studio', 'study',
  'stuff', 'stumble', 'stump', 'stunt', 'style', 'subject', 'submit', 'subtle', 'suburb', 'succeed',
  'success', 'such', 'sudden', 'suffer', 'sugar', 'suggest', 'suit', 'summer', 'summit', 'summon',
  'sun', 'sunday', 'sunset', 'super', 'supply', 'support', 'suppose', 'sure', 'surface', 'surge',
  'surgeon', 'surplus', 'surprise', 'survey', 'survive', 'suspect', 'suspend', 'sustain', 'swallow', 'swamp',
  'swan', 'swap', 'swarm', 'sway', 'swear', 'sweat', 'sweep', 'sweet', 'swell', 'swift',
  'swim', 'swing', 'swipe', 'switch', 'sword', 'symbol', 'syntax', 'syrup', 'system', 'table',
  'tablet', 'tackle', 'tactile', 'tag', 'tail', 'tailor', 'talent', 'talk', 'tall', 'tame',
  'tangent', 'tangle', 'tank', 'tap', 'tape', 'target', 'tariff', 'task', 'taste', 'taught',
  'tavern', 'tax', 'taxi', 'tea', 'teach', 'team', 'tear', 'tease', 'tech', 'temper',
  'temple', 'tempo', 'tenant', 'tend', 'tender', 'tennis', 'tenor', 'tense', 'tent', 'term',
  'terminal', 'terrain', 'terrace', 'test', 'text', 'texture', 'thank', 'that', 'theater', 'theme',
  'theory', 'therapy', 'thereby', 'thermal', 'thesis', 'thick', 'thief', 'thigh', 'thin', 'thing',
  'think', 'third', 'thirst', 'thirty', 'thorn', 'though', 'thought', 'thousand', 'thread', 'threat',
  'three', 'thrill', 'thrive', 'throat', 'throne', 'through', 'throw', 'thrust', 'thumb', 'thump',
  'thunder', 'thus', 'ticket', 'tidal', 'tide', 'tidy', 'tiger', 'tight', 'tile', 'till',
  'tilt', 'timber', 'timid', 'tiny', 'tip', 'tiptoe', 'tire', 'tissue', 'title', 'toast',
  'today', 'toe', 'together', 'toggle', 'token', 'tomato', 'tomb', 'tomorrow', 'tone', 'tongue',
  'tonight', 'tool', 'tooth', 'top', 'topic', 'topple', 'torch', 'torque', 'toss', 'total',
  'touch', 'tough', 'tour', 'toward', 'towel', 'tower', 'town', 'toxic', 'trace', 'track',
  'tractor', 'trade', 'traffic', 'tragic', 'trail', 'train', 'trait', 'tramp', 'transit', 'translate',
  'trap', 'trash', 'travel', 'tray', 'tread', 'treat', 'treaty', 'tree', 'trek', 'tremble',
  'trend', 'trial', 'tribe', 'trick', 'trifle', 'trigger', 'trim', 'trio', 'trip', 'triple',
  'triumph', 'trivial', 'trolley', 'trophy', 'tropic', 'trouble', 'trough', 'trout', 'truck', 'true',
  'truly', 'trumpet', 'trunk', 'trust', 'truth', 'tube', 'tuck', 'tuition', 'tulip', 'tumble',
  'tuna', 'tune', 'tunnel', 'turban', 'turbine', 'turf', 'turkey', 'turn', 'turtle', 'tutor',
  'tuxedo', 'twelfth', 'twelve', 'twenty', 'twice', 'twig', 'twilight', 'twin', 'twine', 'twirl',
  'twist', 'two', 'type', 'typical', 'tyrant', 'ugly', 'ultimate', 'umbrella', 'unable', 'unaware',
  'uncle', 'uncover', 'under', 'undergo', 'unfold', 'unhappy', 'uniform', 'union', 'unique', 'unit',
  'unite', 'unity', 'universe', 'unknown', 'unless', 'unlike', 'unlock', 'unpack', 'unrest', 'unseen',
  'until', 'unusual', 'unwind', 'update', 'upgrade', 'uphold', 'uplift', 'upon', 'upper', 'upright',
  'uproar', 'upset', 'upside', 'upward', 'urban', 'urge', 'urgent', 'usage', 'useful', 'user',
  'usual', 'utensil', 'utility', 'utmost', 'utter', 'vacant', 'vacation', 'vacuum', 'vague', 'vain',
  'valid', 'valley', 'valor', 'value', 'valve', 'van', 'vanish', 'vanity', 'vapor', 'variable',
  'variant', 'variety', 'various', 'varnish', 'vast', 'vault', 'vector', 'vegan', 'vehicle', 'veil',
  'vein', 'velocity', 'velvet', 'vendor', 'venture', 'venue', 'verb', 'verbal', 'verdict', 'verify',
  'verse', 'version', 'versus', 'vertex', 'vertical', 'very', 'vessel', 'vest', 'veteran', 'veto',
  'vex', 'viable', 'vibrant', 'vibrate', 'vicar', 'vice', 'victory', 'video', 'view', 'vigil',
  'vigor', 'viking', 'villa', 'village', 'vine', 'vinegar', 'vintage', 'violin', 'viper', 'viral',
  'virtue', 'virus', 'visa', 'visible', 'vision', 'visit', 'visitor', 'visual', 'vital', 'vivid',
  'vocal', 'vodka', 'vogue', 'voice', 'void', 'volcano', 'volley', 'volt', 'voltage', 'volume',
  'vortex', 'vote', 'vouch', 'vow', 'vowel', 'voyage', 'wade', 'wafer', 'waffle', 'wage',
  'wagon', 'waist', 'wait', 'waiter', 'waive', 'wake', 'walk', 'wall', 'wallet', 'walnut',
  'walrus', 'wander', 'want', 'ward', 'warm', 'warmth', 'warn', 'warp', 'warrant', 'warrior',
  'wash', 'wasp', 'waste', 'watch', 'water', 'wave', 'waver', 'wax', 'way', 'weak',
  'wealth', 'weapon', 'wear', 'weary', 'weather', 'weave', 'web', 'wedding', 'wedge', 'weed',
  'week', 'weekend', 'weekly', 'weigh', 'weight', 'weird', 'welcome', 'weld', 'welfare', 'well',
  'west', 'western', 'wet', 'whale', 'what', 'wheat', 'wheel', 'when', 'where', 'whereas',
  'whether', 'which', 'whiff', 'while', 'whim', 'whine', 'whip', 'whirl', 'whisk', 'whisper',
  'whistle', 'white', 'who', 'whole', 'wholesome', 'whom', 'whose', 'why', 'wicked', 'wide',
  'widget', 'widow', 'width', 'wife', 'wild', 'wilderness', 'will', 'willing', 'willow', 'wilt',
  'win', 'wince', 'wind', 'window', 'windy', 'wine', 'wing', 'wink', 'winner', 'winter',
  'wipe', 'wire', 'wisdom', 'wise', 'wish', 'wisp', 'wit', 'witch', 'with', 'withdraw',
  'wither', 'within', 'without', 'witness', 'wizard', 'wobble', 'wolf', 'woman', 'wonder', 'wood',
  'wooden', 'wool', 'word', 'work', 'worker', 'world', 'worm', 'worry', 'worse', 'worst',
  'worth', 'worthy', 'would', 'wound', 'woven', 'wrap', 'wrath', 'wreath', 'wreck', 'wren',
  'wrench', 'wrestle', 'wring', 'wrinkle', 'wrist', 'write', 'writer', 'wrong', 'wrote', 'xylem',
  'xenon', 'xerox', 'yacht', 'yak', 'yam', 'yank', 'yard', 'yarn', 'yawn', 'year',
  'yearn', 'yeast', 'yell', 'yellow', 'yes', 'yesterday', 'yet', 'yield', 'yoga', 'yogurt',
  'yoke', 'yonder', 'you', 'young', 'your', 'youth', 'zeal', 'zealous', 'zebra', 'zenith',
  'zero', 'zest', 'zigzag', 'zinc', 'zipper', 'zodiac', 'zombie', 'zone', 'zoom', 'zulu',
];

const CONNECTOR_WORDS = [
  'the', 'and', 'for', 'with', 'from', 'into', 'over', 'near', 'every', 'clear',
  'quick', 'while', 'under', 'then', 'that', 'this', 'more', 'keep', 'each', 'work',
];

const SYMBOL_TOKEN_MAP = {
  ';': ['item;', 'next;', 'done;', 'line;', 'true;'],
  ':': ['key:val', 'mode:fast', 'id:42', 'tag:v1', 'port:80'],
  ',': ['first,', 'alpha,', 'one,', 'red,', 'east,'],
  '.': ['a.b', 'v1.0', 'app.js', 'run.log', 'x.val'],
  '-': ['x-axis', 'off-line', 're-run', 'key-cap', 'sub-task'],
  '_': ['key_id', 'max_val', 'run_ms', 'user_ok', 'to_str'],
  '\'': ['don\'t', 'it\'s', 'can\'t', 'we\'ll', 'you\'re'],
  '"': ['"text"', '"fast"', '"mode"', '"zero"', '"code"'],
  '/': ['src/ui', 'a/b', 'per/min', 'ok/err', 'io/fs'],
  '\\': ['a\\b', 'n\\r', 'c\\app'],
  '(': ['fn(x)', '(true)', 'sum(a)', '(next)', 'go()'],
  ')': ['fn(x)', '(done)', 'map(v)', '(zero)', 'ok()'],
  '[': ['arr[0]', '[main]', 'key[i]', '[fast]', 'buf[n]'],
  ']': ['arr[0]', '[done]', 'key[i]', '[zero]', 'buf[n]'],
  '{': ['{ok}', '{id:1}', '{a,b}', '{run}'],
  '}': ['{ok}', '{id:1}', '{a,b}', '{run}'],
  '=': ['x=1', 'ok=true', 'n=10', 'v=2.5'],
  '+': ['a+b', 'x+1', 'n+k', 'c++'],
  '!': ['!flag', 'done!', 'fast!', '!null'],
  '?': ['why?', 'ok?', 'valid?', 'next?'],
  '@': ['@me', '@user', '@root'],
  '#': ['#tag', '#10', '#hex'],
  '$': ['$HOME', '$PATH', '$val'],
  '%': ['100%', '98%', 'a%b'],
  '&': ['a&b', 'r&d', 'x&&y'],
  '*': ['a*b', '*.js', '*ptr'],
  '<': ['a<b', '<tag>', 'x<=9'],
  '>': ['a>b', '<tag>', 'x=>y'],
  '`': ['`id`', '`cmd`', '`run`'],
};

function pickRandom(items, randomFn = Math.random) {
  return items[Math.floor(randomFn() * items.length)];
}

export function generateWordList(count = 50, randomFn = Math.random) {
  const safeCount = Math.max(1, Math.floor(count));
  const words = [];
  let prev = '';
  for (let i = 0; i < safeCount; i++) {
    let candidate = pickRandom(COMMON_WORDS, randomFn);
    if (COMMON_WORDS.length > 1) {
      let guard = 0;
      while (candidate === prev && guard < 8) {
        candidate = pickRandom(COMMON_WORDS, randomFn);
        guard++;
      }
    }
    words.push(candidate);
    prev = candidate;
  }
  return words;
}

export function generateWeakKeyDrill(weakKeys = [], count = 35, randomFn = Math.random) {
  const safeCount = Math.max(10, Math.floor(count));
  const normalizedInput = Array.isArray(weakKeys)
    ? weakKeys
        .map((k) => String(k || '').trim().toLowerCase())
        .filter((k) => k && k !== 'space' && k !== 'enter')
    : [];

  const targetKeys = normalizedInput.length > 0
    ? [...new Set(normalizedInput)].slice(0, 8)
    : ['q', 'z', 'x', 'p', 'v', 'b'];

  const alphaTargets = targetKeys.filter((k) => /^[a-z]$/.test(k));
  const symbolTargets = targetKeys.filter((k) => !/^[a-z]$/.test(k));

  // Rank COMMON_WORDS by relevance to alphaTargets (higher weight for earlier/more severe keys)
  let targetWordPool = [];
  if (alphaTargets.length > 0) {
    const scored = [];
    for (const word of COMMON_WORDS) {
      let score = 0;
      const seen = new Set();
      for (let idx = 0; idx < word.length; idx++) {
        const ch = word[idx];
        const keyPos = alphaTargets.indexOf(ch);
        if (keyPos !== -1) {
          const weight = Math.max(1, alphaTargets.length - keyPos);
          score += seen.has(ch) ? weight * 0.65 : weight * 1.4;
          seen.add(ch);
        }
      }
      if (score > 0) {
        scored.push({ word, score, distinctHits: seen.size });
      }
    }
    scored.sort((a, b) => b.distinctHits - a.distinctHits || b.score - a.score);
    targetWordPool = scored.slice(0, Math.max(36, Math.min(120, scored.length))).map((s) => s.word);
  }

  if (targetWordPool.length === 0) {
    targetWordPool = COMMON_WORDS;
  }

  const symbolTokens = [];
  for (const sym of symbolTargets) {
    if (/^[0-9]$/.test(sym)) {
      symbolTokens.push(`v${sym}.0`, `id_${sym}`, `n=${sym}2`, `${sym}00`);
    } else if (SYMBOL_TOKEN_MAP[sym]) {
      symbolTokens.push(...SYMBOL_TOKEN_MAP[sym]);
    }
  }

  const words = [];
  let prev = '';
  for (let i = 0; i < safeCount; i++) {
    let candidate;
    const roll = randomFn();
    if (symbolTokens.length > 0 && roll < 0.30) {
      candidate = pickRandom(symbolTokens, randomFn);
    } else if (roll < (symbolTokens.length > 0 ? 0.85 : 0.80)) {
      candidate = pickRandom(targetWordPool, randomFn);
    } else {
      candidate = pickRandom(CONNECTOR_WORDS, randomFn);
    }

    let guard = 0;
    while (candidate === prev && guard < 6) {
      candidate = pickRandom(targetWordPool, randomFn);
      guard++;
    }
    words.push(candidate);
    prev = candidate;
  }

  return {
    text: words.join(' '),
    words,
    targetKeys,
  };
}

const NUMBER_TOKENS = [
  '16', '24', '42', '64', '75%', '108', '120', '256',
  '3.14', '404', '512', '8.5', '900', '1998', '2026', '100%',
];

export function decorateWordsWithModifiers(
  words,
  { punctuation = false, numbers = false } = {},
  randomFn = Math.random
) {
  if (!Array.isArray(words) || words.length === 0) return [];
  if (!punctuation && !numbers) return [...words];

  const out = [];
  let capitalizeNext = punctuation;
  let sentenceLen = 0;
  let nextSentenceLimit = 6 + Math.floor(randomFn() * 6);

  for (let i = 0; i < words.length; i++) {
    let token = String(words[i] || '').trim();
    if (!token) continue;

    if (numbers && !capitalizeNext && randomFn() < 0.13) {
      token = pickRandom(NUMBER_TOKENS, randomFn);
    }

    if (punctuation) {
      if (capitalizeNext && /^[a-z]/.test(token)) {
        token = token[0].toUpperCase() + token.slice(1);
        capitalizeNext = false;
      } else {
        capitalizeNext = false;
      }

      sentenceLen += 1;
      const isLast = i === words.length - 1;
      const endsWithPunct = /[.,!?;:"']$/.test(token);

      if (!endsWithPunct) {
        if (isLast || sentenceLen >= nextSentenceLimit) {
          const roll = randomFn();
          const terminator = roll < 0.80 ? '.' : roll < 0.92 ? '?' : '!';
          token += terminator;
          sentenceLen = 0;
          nextSentenceLimit = 6 + Math.floor(randomFn() * 6);
          capitalizeNext = true;
        } else if (sentenceLen >= 2) {
          const midRoll = randomFn();
          if (midRoll < 0.10) {
            token += ',';
          } else if (midRoll < 0.13) {
            token += ';';
          } else if (midRoll < 0.15) {
            token += ':';
          } else if (midRoll < 0.175 && /^[a-zA-Z]+$/.test(token)) {
            token = `"${token}"`;
          }
        }
      }
    }

    out.push(token);
  }

  return out;
}

