# Every feature, by category. This file is the list: edit it here, then run tools/features/build.sh.
# It feeds the page at /features/all/ and the PDF beside it. PUBLIC=1 leaves out what is tagged Coming (N).
# Take counts from the built apps, not from the guides.
import html,base64,json,glob,os,datetime
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
OUT=os.environ.get('OUT') or '/tmp/cls-features'
os.makedirs(OUT,exist_ok=True)
P='<b class="t p">Pro</b>';C='<b class="t c">Coach</b>';N='<b class="t n">Coming</b>'
def S(x):return f'<b class="t s">{x}</b>'
H=S('Hockey')
cats=[
('AI features','Optional. Uses your own Claude, ChatGPT or Gemini key, or your Claude app. All need the Coach level or higher, except AI answers in Help and the Claude skill.',[
('Describe a drill','Type or speak it. AI draws the players, routes, passes, steps and captions, then plays it. Keep it, change it, try again or discard it.',C),
('Photo to drill','Take or pick a photo of a whiteboard, paper or screenshot. AI draws the drill and writes the notes.',C),
('Practice from video','Pick up to 8 phone clips. AI turns each clip into a drill and builds the practice plan.',C+H),
('Change a drill by saying how','For example “make it a 3-on-2”. Put back returns the drill to how it was.',C),
('Easier, Harder, Age group','One tap reworks the drill for your players and rewrites its notes.',C),
('Plan a whole practice','Pick an age and a length. AI plans the practice, then draws every drill.',C),
('Plan a season','6 to 20 dated practices from your practice days and skills, with no drill repeated. Draw drills as you reach them, and re-plan the rest at any time.',C),
('Describe or photograph a play','The same tools, for a Playbook play.',C),
('Use your practice reviews','AI repeats what worked, skips what didn’t and works on your “next time” notes.',C),
('AI answers in Help','Ask a question in your own words and AI answers from the guide and the screen you are on. Works at every level.',''),
('Claude app, no key','Copy the request into Claude, then paste the answer back.',P),
('Claude skill','Add the skill to Claude once, then ask Claude for a drill or a practice. It answers with a link that opens in the planner.',''),
]),
('Drawing drills','Tap to place, drag to move.',[
('Players and coaches','Two teams with their own names and colors, positions for each sport, and automatic numbering.',''),
('Gear','Balls or pucks (one or a pile), nets and goals, cones, markers and training gear for each sport.',''),
('Text and numbers','Type on the drawing, or place numbered spots.',''),
('Lines for each sport','Such as skate, pass, shot, dribble, route, block, pitch or serve, in that sport’s usual diagram style. The table after category 16 lists them.',''),
('Straight or freehand','Line or Free drawing, by dragging or tapping points. Ends snap to players, pucks and other lines.',''),
('Line style','Color, four widths, and an arrow, stop, pivot or screen at the end.',''),
('Passing and shooting lanes','A shaded lane you can widen, fade or color.',P+H),
('One-timer, rebound, faceoff','Special hockey lines that play as the real action.',P+H),
('Edit','Undo and redo (150 changes), copy, paste, duplicate, select several, recolor, and rotate, resize or widen.',''),
('Views and zoom','Full, half or a closer view, left or right end, and pinch to zoom.',''),
('Stations','Split the surface into 2, 3 or 4 stations, each with a name, coach and focus, plus a rotation chart.',C),
]),
('Playing drills','Press Play and everyone moves.',[
('Steps','Lines in the same step move together, then the next step starts.',''),
('Player controls','Play, pause, one step at a time, back, loop, and 0.5× to 2× speed.',''),
('Timing','Delay a line up to 10 seconds, make it slow or fast, or choose who moves on it.',''),
('Captions','One line of text for each step, shown while it plays.',''),
('Highlight who has the puck or ball','Glow, ring with the pass target, pressure from the nearest defender, or spotlight.',C),
('Vary','Paths bend a little on each run, the way real players move. Keep a look you like.',C),
('Hide the lines','Show all lines, only this step’s, or none.',''),
('Camera views','Flat, long side, short side and 3D.',''),
]),
('Read aloud and your voice','The planner talks while the drill plays. In all seven sports.',[
('Reads the drill','Says the drill’s name and notes, then each step caption as that step starts.',C),
('Says players by number or name','F1 can be read as “F1”, “number 17”, “Jake”, “F1 Jake” or “17 Jake”, taken from your roster.',C),
('Choose what it reads','Notes and captions, notes only, or captions only.',C),
('Choose the voice','Female or male, six Apple voices with US, UK, Australian, Irish and South African accents, three Google voices in Chrome, and 0.6× to 1.6× speed.',C),
('Record your own voice','Up to 2 minutes a drill. It plays in place of the device voice. The recording stays on that device.',C),
('Works offline','Uses the voices already on your device, with no key and no cost.',C),
]),
('Drill sounds','In every sport.',[
('Hockey','Whistles, skating, passes, wrist, snap and slap shots, posts, saves and the goal horn.',C+H),
('Soccer','Whistle, passes, headers, shots, traps, dribble touches, saves, the post, the net and a cheering crowd.',C+S('Soccer')),
('Football','“Set… hut!”, throws, catches, running steps, pads, tackles, kicks and the whistle.',C+S('Football')),
('Basketball','Dribbles, passes, the swish, rim or backboard, sneaker squeaks and the buzzer.',C+S('Basketball')),
('Lacrosse','Cradles, passes, scoops, stick checks, shots, saves, the post and the net.',C+S('Lacrosse')),
('Baseball and softball','“Play ball!”, metal or wood bat, glove pops, grounders, slides, “Safe!” and “Out!”.',C+S('Baseball')),
('Volleyball','Serve, bump, set, spike, block, floor or sand, and sneaker squeaks.',C+S('Volleyball')),
('Volume and groups','Set the volume, turn groups on or off, and listen to every sound.',C),
('Pick a line’s sound','Choose the start and end sound by hand.',P),
]),
('3D view','Every sport. Needs the Pro level, or Show everything.',[
('Watch the drill in 3D','A 3D rink, field or court with your lines on it. Drag to turn, pinch to zoom.',P),
('Through a player’s eyes','Tap any player, or the coach, and ride along with them.',P),
('One-tap cameras','TV and Top in every sport, End in all but baseball, plus each sport’s own: Goalie, QB, Baseline, Passer, Catcher and more.',P),
('Lifelike players','They skate, throw, kick, dribble, spike, pitch and catch. Pick a lighter picture for an older phone.',P),
('Men, women or mixed','Pick who is playing. In every sport except hockey.',P),
('Your team on the jersey','Team or school name and colors, with numbers and last names from the roster.',P),
('Hockey arena','Scoreboard and clock, goal flash, ice spray, skate marks, crowd, and full goalie gear with numbers.',P+H),
('Officials and faceoffs','Real-looking referees and linesmen, and a real puck drop in USA Hockey or NHL style.',P+H),
('3D video','Record the drill from the camera you picked.',P),
]),
('Drill library','Drills you can reuse in any plan.',[
('Starter drills','230 ready-made drills across the seven sports, drawn, animated and with coaching notes.',''),
('Your own library','Save a drill, tag it, search it, and add it to any plan.',''),
('Last run and best rated','See when you last ran a drill, and sort by the ones that worked.',''),
('Drill exchange','Browse, copy and share drills with other coaches, with no account. Report a problem drill.',C+S('Hockey')+S('Basketball')+S('Volleyball')),
]),
('Practice plans','A plan is one practice, with its drills in order.',[
('New plan','Start blank, from your own template, from a ready-made outline, or from a starter practice.',''),
('Starter practices by age','41 whole practices, every drill drawn: 5 to 8 in each sport.',''),
('Times','Minutes for each drill, a start time, clock times for each drill and the end time.',''),
('Drill details','Notes, step captions, stations and a link to a video.',''),
('Reorder and duplicate','Drag drills into order. Duplicate a drill or a whole plan.',''),
('Versions','Go back to any of the last 30 saved versions.',''),
('Find a plan','With more than 10 plans: search by name, drill, note or date, star favorites, and see upcoming, season and past groups.',''),
('Plans panel','One screen at a time: all your plans, one practice, or one drill.',''),
('Calendar','With 4 plans or more, see your practices by month, and tap a day to see just its practices.',''),
]),
('Running practice','For the bench or the sideline.',[
('Run practice','One drill at a time with a countdown and beeps. The screen stays on where the device allows it.',''),
('Bench mode','A huge clock and big buttons, with a high-contrast look for sunlight.',C),
('Station rotations','A countdown, then a “Rotate!” card that shows where each group goes.',C),
('Attendance and groups','Mark who is away, then split the rest into 2, 3 or 4 groups and shuffle them.',C),
('Practice review','Rate the practice and each drill, and add notes for next time.',''),
('Next practice from this one','Keeps the drills that worked and swaps the ones that didn’t. No AI needed.',''),
]),
('Team and roster','Names stay on your device and are left out of drill and plan links.',[
('Roster','Number, name and position. Add players one at a time or paste a list.',C),
('Player labels','Show F1, 17, or 17F on the drill, each with or without the first name.',C),
('Names on a drill','Name one player, or all of them at once.',C),
('Attendance count','See how many practices each player came to.',C),
('Lines and lineups','Hockey: 4 forward lines, 3 D pairs, 2 goalies. Lacrosse: midfield lines, attack, defense, faceoff units and goalies. Baseball: 2 defenses, pitchers and catchers. Put a line on a drill in one step.',C+S('Hockey')+S('Lacrosse')+S('Baseball')),
]),
('Playbook','Your set plays, beside your practices. In football it shows at every level; in the other sports, at Coach and Pro.',[
('Formations','Start from a ready-made formation, a blank surface, or one you saved.',C),
('Play pack','262 ready-made plays across all seven sports, plus whole playbooks by age.',C),
('Name, call and tags','Search plays, or filter them by tag.',C),
('Flip a play','Make a mirror copy in one tap.',C),
('Add to practice','Run plays as a practice period, added from the play or from the practice. Select all picks a category or the whole Playbook, and it shows the time each rep gets. It follows the Playbook when a play changes.',C),
('Print for game day','Wristband cards, wristband cards with pictures, a call sheet and play sheets.',C),
('Routes and blocking','Pick a route from the 0 to 9 route tree, or a blocking call that draws the whole line.',C+S('Football')),
]),
('Sharing, printing and video','Players and parents need no app and no account.',[
('Send to team','Send the practice as a link, a one-page PDF, or one video of every drill, with a message.',''),
('Drill and plan links','The drill is packed inside the link. Nothing is uploaded.',''),
('Parent and player page','This week’s practices with drills they can play. One link for the season that updates itself, or a snapshot.',C),
('Practice as a PDF','The whole practice on one page, up to 12 drills.',''),
('Print','Full plan, one-page sheet, or a large-type bench card.',''),
('Picture or PDF of a drill','Save the drill at any step, with its notes.',''),
('Video of a drill','Save the animation to Photos or send it, flat or in 3D.',P),
]),
('Saving, sync and backup','Everything saves by itself on your device.',[
('Works offline','After the first visit, the planner opens with no signal.',''),
('Backup','Export and import one plan or all of them, with a reminder. A Mac or PC can save the backup by itself.',''),
('Old plans always open','Files from any earlier version still import.',''),
('Sync through GitHub','Automatic and encrypted, using a free GitHub account.',C),
('iCloud Drive','Save one file on one device and open it on the other.',C),
('Sync code','Type one short code on each device, with no account. It is built, but the sync server isn’t switched on yet.',N+C),
]),
('Help and videos','Under the ⋯ menu, then Help.',[
('Tutorial videos','Short videos with a voice and on-screen words. {hockey} for hockey, {other} for each other sport and {officials} for officiating, for Mac and iPhone.',''),
('Tour','Make and play your first drill in about a minute, step by step.',''),
('Ask a question','Type a question and get the matching part of the guide. Works offline.',''),
('How it works','Picture guides on sending, saving, sync, no signal, AI and parents.',''),
('How-to guide','A full written guide for every app.',''),
('What’s new','See what changed in each version.',''),
]),
('Settings and devices','Settings are kept on each device.',[
('Rookie, Coach and Pro','Choose how much of the planner shows. Everything is free at every level.',''),
('Looks','5 to 8 rink, field or court styles in each sport, and a separate one for printing. Pro shows all of them.','' ),
('Your logo','A team crest, shield, badge or your own picture at center.',''),
('Lock editing','View-only with a password, for when you hand over the iPad.',C),
('iPhone, iPad, Android, Mac, PC','Add to the Home Screen and it opens like an app. It has a layout for phones held sideways, and keyboard shortcuts on a Mac.',''),
('Updates','A popup says when a new version is ready.',''),
]),
('Hockey Officiating','A separate planner for referees and linesmen, on the USA Hockey 2025-29 rules.',[
('Make the call','213 plays on 20 subjects stop and ask for your call, then show the answer, the rule and the signal. It keeps score.',''),
('Show me the call','The same plays, with the officials making the call in 3D and a voice reading out penalties.',''),
('On-ice drills','64 drills: a clinic, skating, fights and injuries, and working with 2, 3 or 4 officials.',''),
('Signals','29 signals shown by a real-looking official, with arrows for the hands, and a quiz.',''),
('Rulebook quiz','166 questions in twelve parts, with lettered choices, as practice or as a test, and the reason and where it comes from.',''),
('Official’s eyes','29 plays in 3D from where the official stands, against a 5, 3 or 2 second clock, then a slow replay from above',''),
 ('Mixed game','Every kind of call in random order with a period clock, and a score by subject.',''),
('Tough moments','33 situations with coaches, captains, players and parents: pick what you would say or do, and see why.',''),
('Penalty clock','39 questions on coincidental, stacked and delayed penalties, on a running scoreboard.',''),
('Ready-made plans','41 plans: 16 for the ice, eleven of them following USA Hockey’s Basic, Intermediate, Advanced and Four-Official manuals, and 25 for making calls.',''),
('Add your own call','Stop one of your own drills and ask a question.',''),
('Release signal','After an end-zone faceoff the linesman signals that the blue line is covered. Drills you draw get it too.',''),
('Drills by manual','Tags for the USA Hockey basic, intermediate, advanced and four-official manuals.',''),
('My progress','Your score in each subject, from the quizzes and the plays you call, with a run of just the ones you missed.',''),
('Game log','Date, level, partners, what went well and what to work on after each game, with your season’s count as referee and linesman.',''),
('Checklists for before and after the game','Your bag, partners, ice, nets and equipment, then the handshake line, scoresheet and game report.',''),
('Referee and linesman icons','Drawn officials on the flat rink, with orange armbands on the referee. In the hockey planner too.',''),
]),
('Golf Stats','A score and stats tracker for iPhone, iPad, Android and Mac.',[
('Score a round','Score, fairway, putts, penalties and bunkers. Greens in regulation are worked out for you.',''),
('Clubs and GPS','Choose your bag, pick the club, and measure how far you hit it.',''),
('Playing partners','Up to four players, with skins, Nassau, handicap strokes and who owes what.',''),
('Stats','Trends, scoring average, handicap estimate, strokes gained, scrambling, sand saves, and hole by hole.',''),
('Goals','Set targets and see which rounds met them.',''),
('Courses','Shared course list with Near me, an online search, or add your own by pasting the scorecard.',''),
('Scorecards','Three styles, a picture to share, and print or PDF.',''),
('Sync, backup and help','GitHub sync, export and import, and Ask a question.',''),
]),
('Rink Rally','A party game. The iPad, Mac or TV is the rink, and each phone steers.',[
('Join','Scan a code or type four letters. Up to 8 drivers and 12 watchers.',''),
('Ways to play','Lap races or Clean the ice, on four tracks, with teams, power-ups and computer drivers. You can also play solo.',''),
('Steering','Buttons or tilt, with Kid assist for little ones.',''),
('After the race','Podium, season points, slow-motion replay, photo finish and a picture to share.',''),
('For a group','Coach lock with a PIN, a QR poster, and colorblind-safe colors.',''),
]),
('The website','centerlinesports.app',[
('App view','Add the homepage to your Home Screen and every sport opens from one folder.',''),
('Features and comparison','What each app does, and how it compares with eight other coaching apps.',''),
('Blog, FAQ, contact and privacy','Articles, quick answers, a contact form and a switch for usage counts.',''),
]),
]
sports=[
('Hockey','Skate, with puck, backward, backward with puck, pass, board pass, shot, one-timer, rebound, lane, faceoff','NHL or International','52 / 6','62 plays, 46 formations'),
('Soccer','Run, backpedal, dribble, pass, shot','Full field','32 / 6','25 plays, 27 formations'),
('Football','Route, backpedal, ball carrier, motion, block, pass, kick','High school, college, NFL, 8-man, flag','47 / 8','94 plays, 65 formations'),
('Basketball','Cut, dribble, slide, screen, pass, handoff, shot','High school, college, NBA','21 / 5','17 plays, 16 formations'),
('Lacrosse','Run, cradle, dodge, ground ball, backpedal, pick, pass, shot','Boys, girls or both','27 / 6','21 plays, 17 formations'),
('Volleyball','Move, shuffle, approach, block, serve, pass, set, attack','Indoor or beach','24 / 5','21 plays, 14 formations'),
('Baseball & Softball','Run, run with ball, slide, shuffle, throw, pitch, ground ball, fly ball','Little League, 50/70, high school, softball','27 / 5','22 plays, 16 formations'),
]
PUB=os.environ.get('PUBLIC')
if PUB: cats=[(t,l,[i for i in it if N not in i[2]]) for t,l,it in cats]
e=lambda s:html.escape(s,quote=False)
# Features that have a tutorial video, as "category|feature": "<sport>/<tutorial id>". The file name is made
# from the id, so a new recording keeps the link. The build stops if an id or a feature name no longer exists.
WATCH={}
def watch(cat,vid,*names):
    for n in names: WATCH[cat+'|'+n]=vid
watch('AI features','hockey/ai','Describe a drill','Photo to drill','Change a drill by saying how','Easier, Harder, Age group','Plan a whole practice')
watch('AI features','hockey/season','Plan a season')
watch('Drawing drills','hockey/create-drill','Players and coaches')
watch('Drawing drills','hockey/lines','Lines for each sport','Straight or freehand','Line style','Edit')
watch('Drawing drills','hockey/views','Views and zoom')
watch('Drawing drills','hockey/stations-pdf','Stations')
watch('Playing drills','hockey/steps','Steps','Player controls','Captions')
watch('Playing drills','hockey/advanced','Timing')
watch('Playing drills','hockey/views','Camera views')
watch('Read aloud and your voice','hockey/advanced','Reads the drill')
watch('Drill sounds','hockey/sounds','Hockey','Volume and groups')
watch('3D view','hockey/views','Watch the drill in 3D')
watch('Drill library','hockey/practice-plan','Starter drills','Your own library')
watch('Drill library','hockey/exchange','Drill exchange')
watch('Practice plans','hockey/practice-plan','New plan','Times','Reorder and duplicate')
watch('Practice plans','hockey/plans-panel','Find a plan','Plans panel','Calendar')
watch('Practice plans','hockey/advanced','Drill details')
watch('Running practice','hockey/run-practice','Run practice','Bench mode','Practice review')
watch('Team and roster','hockey/roster','Roster','Player labels','Names on a drill','Lines and lineups')
watch('Playbook','football/playbook','Formations','Play pack','Flip a play','Add to practice','Print for game day')
watch('Sharing, printing and video','hockey/share','Drill and plan links')
watch('Sharing, printing and video','hockey/parent-page','Parent and player page')
watch('Sharing, printing and video','hockey/stations-pdf','Practice as a PDF','Print','Picture or PDF of a drill')
watch('Saving, sync and backup','hockey/backup','Backup')
watch('Saving, sync and backup','hockey/sync','Sync through GitHub')
watch('Help and videos','hockey/tour','Tour')
watch('Settings and devices','hockey/level','Rookie, Coach and Pro')
watch('Settings and devices','hockey/views','Looks')
watch('Settings and devices','hockey/home-screen','iPhone, iPad, Android, Mac, PC')
watch('Hockey Officiating','hockey/of-icing','Make the call')
watch('Hockey Officiating','hockey/of-show','Show me the call')
watch('Hockey Officiating','hockey/of-systems','On-ice drills')
watch('Hockey Officiating','hockey/of-signals','Signals')
watch('Hockey Officiating','hockey/of-quiz','Rulebook quiz')
watch('Hockey Officiating','hockey/of-start','Ready-made plans')
watch('Hockey Officiating','hockey/of-add-call','Add your own call')
vids={}
for f in glob.glob(ROOT+'/*/tutorials/*.json'):
    sp=f.split('/')[-3]
    for v in json.load(open(f))['tutorials']:
        if all(v['videos'][d]['mp4']==f"{v['id']}-{d}.mp4" for d in ('mac','iphone')): vids[sp+'/'+v['id']]=v['title']
tut=lambda f:json.load(open(f'{ROOT}/{f}'))['tutorials']
n_other={len(tut(f'{x}/tutorials/tutorials.json')) for x in ('soccer','football','basketball','lacrosse','baseball','volleyball')}
assert len(n_other)==1,n_other
for c in cats:
    c[2][:]=[(a,b.format(hockey=len(tut('hockey/tutorials/tutorials.json')),other=min(n_other),officials=sum(v['id'].startswith('of-') for v in tut('hockey/tutorials/officials.json'))) if a=='Tutorial videos' else b,g) for a,b,g in c[2]]
have={c[0]+'|'+i[0] for c in cats for i in c[2]}
bad=[k for k in WATCH if k not in have]+[v for v in WATCH.values() if v not in vids]
assert not bad,bad
def wl(cat,name):
    v=WATCH.get(cat+'|'+name)
    if not v: return ''
    sp,i=v.split('/'); return f' <a class="w" href="https://centerlinesports.app/{sp}/tutorials/{i}-mac.mp4">▶ Watch</a>'
logo=base64.b64encode(open(ROOT+'/assets/center-line-sports-logo.png','rb').read()).decode()
total=sum(len(c[2]) for c in cats); coming=sum(1 for c in cats for i in c[2] if N in i[2])
sec=''
for n,(t,lead,items) in enumerate(cats,1):
    sec+=f'<section id="c{n}"><div class="hd"><h2><i>{n}</i>{e(t)}</h2><p>{e(lead)}</p></div>'
    for a,b,tg in items: sec+=f'<div class="it"><div class="nm">{e(a)}</div><div class="ds">{e(b)}{wl(t,a)}</div><div class="tg">{tg}</div></div>'
    sec+='</section>'
    if t=='Hockey Officiating':
        sec+='<section class="tb"><div class="hd"><h2>What each sport adds</h2><p>The parts that differ from one planner to the next.</p></div><table><tr><th>Sport</th><th>Lines you can draw</th><th>Sizes and markings</th><th>Starter drills / practices</th><th>Playbook</th></tr>'+''.join('<tr>'+''.join(f'<td>{e(x)}</td>' for x in r)+'</tr>' for r in sports)+'</table></section>'
toc=''.join(f'<a href="#c{n}"><i>{n}</i><span>{e(c[0])}</span><em>{len(c[2])}</em></a>' for n,c in enumerate(cats,1))
css='''@page{size:Letter;margin:13mm 15mm 15mm}*{box-sizing:border-box}body{font:9.6pt/1.42 Inter;color:#1e293b;margin:0}
.top img{height:62px;margin-left:-6px}h1{font:800 25pt/1.12 "Inter Display";color:#0b2447;margin:18px 0 8px;letter-spacing:-.01em}
.lead{font-size:11pt;max-width:165mm;margin:0 0 14px}.key{border-top:1.5px solid #0b2447;border-bottom:1px solid #cbd5e1;padding:10px 0;margin-bottom:16px}.key div{margin:4px 0}
.toc{columns:2;column-gap:12mm}.toc a{display:flex;gap:8px;color:inherit;text-decoration:none;padding:6.5px 0;border-bottom:1px solid #e2e8f0;break-inside:avoid;font-size:10.5pt}.toc span{flex:1;font-weight:600}.toc em{font-style:normal;color:#64748b}
i{font-style:normal;color:#b91c1c;font-weight:700;display:inline-block;min-width:1.7em}
.total{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 14px;margin:18px 0 0;padding:12px 16px;background:#0b2447;color:#fff;border-radius:6px;font:700 15pt/1.4 "Inter Display"}.total small{font:500 10pt/1.4 Inter;color:#dbeafe}
.w{color:#b91c1c;font-weight:700;text-decoration:none;white-space:nowrap}a.w{border-bottom:1px solid #b91c1c}.first{break-after:page}section{margin:0 0 15px}.hd{break-after:avoid;break-inside:avoid;border-bottom:1.5px solid #0b2447;padding-bottom:5px;margin-bottom:2px}h2{font:700 14.5pt/1.2 "Inter Display";color:#0b2447;margin:0 0 2px}.hd p{margin:0;color:#475569}
.it{display:grid;grid-template-columns:47mm 1fr 27mm;gap:4mm;padding:4.6px 0;border-bottom:1px solid #e2e8f0;break-inside:avoid}.hd+.it,.it:nth-last-child(2){break-after:avoid}.tg{text-align:right}.nm{font-weight:650;color:#0f172a}
.t{font:600 7.4pt/1 Inter;padding:2px 5px;border-radius:3px;margin-left:3px;white-space:nowrap;display:inline-block;vertical-align:1px}.c{background:#dbeafe;color:#1e3a8a}.p{background:#ede9fe;color:#5b21b6}.s{background:#e2e8f0;color:#334155}.n{background:#b91c1c;color:#fff}
.tb{break-inside:avoid}table{width:100%;border-collapse:collapse;font-size:8.8pt}th{text-align:left;color:#475569;font-weight:600;padding:6px 8px 5px 0;border-bottom:1px solid #94a3b8;vertical-align:bottom}td{padding:6px 8px 6px 0;border-bottom:1px solid #e2e8f0;vertical-align:top}td:first-child{font-weight:650;white-space:nowrap}td:nth-child(4){white-space:nowrap}'''
tot=f'<div class="total">Total number of features = {total}'+('' if PUB or not coming else f'<small>{total-coming} live now and {coming} coming</small>')+'</div>'
doc=f'''<!doctype html><html lang="en"><meta charset="utf-8"><title>Center Line Sports: all features by category</title><style>{css}</style>
<div class="first"><div class="top"><img src="data:image/png;base64,{logo}" alt="Center Line Sports"></div><h1>All features, by category</h1>
<p class="lead">Everything in the seven practice planners, Hockey Officiating, Golf Stats, Rink Rally and the website, as of {datetime.date.today():%B} {datetime.date.today().day}, {datetime.date.today().year}. Every app is free, with no ads and no account.</p>
<div class="key"><div>No tag: shows at every level, in all seven sports for a planner feature.</div><div>{C} shows at the Coach level and up. &nbsp; {P} shows at the Pro level.</div><div>{H} only in the sport or sports named.</div><div><b class="w">▶ Watch</b> opens a short video. {len(WATCH)} features have one.</div>{'' if PUB else f'<div>{N} built but not live yet. There are {coming} of these.</div>'}</div>
<nav class="toc">{toc}</nav>{tot}</div>{sec}</html>'''
open(OUT+'/list.html','w').write(doc);print(total,coming,len(WATCH),'with a video,',len(set(WATCH.values())),'videos')
json.dump([cats,sports,WATCH,vids],open(OUT+'/list.json','w'))
