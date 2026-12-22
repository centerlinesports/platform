---
name: centerline-drill-links
description: Make a hockey, soccer, football, basketball, lacrosse, baseball or volleyball drill or full practice plan for the Centerline Sports planner (centerlinesports.app), drawn and animated, and give the coach a link that opens it there.
---
# Centerline Sports drill links

Use this when a coach asks for a drill, a play or a practice plan (in words, or as a photo of a whiteboard
or paper diagram) and wants it in the Centerline Sports planner at centerlinesports.app.

You design the drill as JSON, run the script below to turn it into a link, and give the coach the link.
The whole drill rides inside the link (after the #), so there is no server, account or API key. Opening it
shows a preview in the planner with buttons to add it to a plan, play it, change it and save it.

## Steps

1. Work out the sport (`hockey`, `soccer`, `football`, `basketball`, `lacrosse`, `baseball`, `volleyball`). If the coach did not say and it is not clear, ask.
2. For a single drill, write one drill object. For a practice, write a plan object
   `{"name":"U12 breakouts, 60 min","drills":[drill, drill, …]}` with every drill fully drawn.
3. Save the script in the last section as `make_link.py` (once per conversation), save the JSON to a
   file, and run `python3 make_link.py <sport> <file.json>`. It prints the link, a summary, the link
   length, and `CHECK:` lines for anything it had to drop or fix. Fix the JSON and run it again until no
   CHECK lines are left.
4. Reply with the result (see "How to reply").

This needs the code tool (Settings → Capabilities → Code execution and file creation). If you cannot run
code, say so and ask the coach to turn it on. Never type a link code by hand: it is compressed, and a
made-up code opens as "That link is damaged or incomplete".

## How to reply

- One drill: its name and minutes, 2 to 4 short lines on what happens, then the link as
  `[▶ Open “<name>” in the <Planner>](<link>)`. Add the coaching points from the notes.
- A plan: a short table (#, drill, minutes, focus), the total, then one link for the whole plan:
  `[▶ Open the whole practice in the <Planner>](<link>)`. Do not also give a link per drill unless asked.
- One line under the link: "On iPhone or iPad with the planner on your Home Screen, links open in
  Safari. To open it in the app, copy the link, then in the planner tap ⋯ → 🔗 Share → 📥 Open a shared link…".
- Do not show the JSON unless the coach asks. If the coach asks for a change, change the JSON (keep the
  ids of anything that stays), run the script again and give the new link.

## Designing a drill

Coordinates are in the sport's surface units below, x left to right, y top to bottom, as seen from above.
Every drill is one JSON object in exactly this shape:

```json
{"name":"…","minutes":10,"view":"full","notes":"…","objects":[{"id":"F1","type":"player","role":"F","team":"A","num":1,"x":0,"y":0}],"lines":[{"kind":"skate","step":1,"by":"F1","points":[[0,0],[10,10]]}],"captions":{"1":"…"}}
```

Drill fields: "name" (short, a name coaches know, like "2-on-0 rush"), "minutes" (typical length, 5-20),
"view" (see each sport), "notes" (2-4 short coaching points, one per line, separated by \n), "captions"
(an object mapping each step number to a short caption, such as {"1":"F1 carries up the wall"}),
"objects" and "lines".

Objects: give every object a short unique "id" such as "F1", "F2", "G1", "puck1", "cone1". Players need
"role" (from the sport's roles), "team" ("A" = the players doing the drill, "B" = opponents, defenders
and goalies) and "num" (1, 2, 3… counted separately for each team and role, so the app shows F1, F2, D1,
G1). A "text" object needs "text"; a "number" object needs "n" (0-9). A "line" of waiting players (a
queue) is 3 players of that line standing close together (about 3 apart) at that spot. Only the first
player in each line moves unless the coach says otherwise. Put a puck/ball object (type "puck" in every
sport) about 2.5 in front of each player who starts with it. A pile ("pucks") can sit near a line.

Lines:
Each line has "kind", "step", "by", optional "to", and "points": a list of [x,y] points (2 to 6), first point where the line starts.
- "by" is the id of the player who moves, passes, or shoots. "to" is the id of the player who receives a pass.
- "step" orders the drill: everything in step 1 happens at the same time, then step 2, and so on. A player's line in a later step starts where that player ended the step before. A pass in step N goes from where the passer is at the start of step N to where the receiver is at the end of step N, so a receiver can move to a spot in the same step as the pass.
- Movement lines can bend: give 3 to 5 points for a curved route.
- Optional "end": "stop" (hard stop), "pivot" (turn), or "screen" (stop in front of the goalie). Optional "delay" in seconds (0-10) to start a line later within its step.
- Use 2 to 6 steps for most drills. Keep players apart (at least 4) unless they are meant to meet.

Ages: Fitting a drill to an age group: 8 and under (U8) and U10 use small areas (a third or half of the surface), short lines so nobody waits long, lots of puck or ball touches, one simple skill per drill, games and races, no complicated patterns. U12 adds simple decisions (2-on-1, give and go) and passing on the move. U14 and older play at game speed with more reads, pressure, and position play. Adults can take full game-like drills and conditioning.

Practice plans: start with a warm-up and finish with a cooldown, a fun competitive game or a small-area
game, unless the coach says otherwise. The drills' minutes add up to the practice length (60 if not
given). Most drills run 6 to 15 minutes; plan 4 to 8 drills, from simple to game-like, most of them on the
focus the coach asked for (name the focus in the plan name). Use the number of players and the space the
coach gives.

A photo or screenshot of a drill diagram: read it as a drill diagram (each sport says how), work out
which part of the surface is drawn (it may be rotated or lopsided) and map it onto the coordinates. The
notes first say what the drill does in 2 to 4 plain sentences, then a blank line, then 2 to 4 coaching
points.

## Hockey (`hockey`, Hockey Plans)

The rink is an NHL rink seen from above: x runs 0 to 200 feet from the left boards to the right boards, y runs 0 to 85 feet from the top boards to the bottom boards. Corners are rounded (radius 28), so keep players at least 6 feet from the corner curve and 3 feet from the boards.
Landmarks: center ice and the center faceoff dot (100,42.5); red center line x=100; blue lines x=75 (left) and x=125 (right); goal lines x=11 and x=189.
Nets are drawn automatically on the goal lines at (11,42.5) (left net, opening faces right) and (189,42.5) (right net, opening faces left). Do NOT add "net" objects unless the coach asks for extra or mini nets. To shoot at the right net, end the shot at about (188.5,42.5); at the left net, (11.5,42.5).
A goalie stands in the crease just in front of the net: (185.5,42.5) for the right net, (14.5,42.5) for the left net.
End-zone faceoff dots: (31,20.5), (31,64.5), (169,20.5), (169,64.5). Corners for lining players up: top-left (12,12), bottom-left (12,73), top-right (188,12), bottom-right (188,73). Benches are along the top boards near center.
"Down the rink" or "down the ice" means skating the length of the rink toward the far net.
All coordinates are in feet, x from 0 to 200, y from 0 to 85. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "ref" (Referee), "linesman" (Linesman), "puck" (Puck), "pucks" (Pucks), "cone" (Cone), "net" (Net), "text" (Text), "number" (Number), "tire" (Tire), "stick" (Stick), "bumper" (Bumper).
Roles: F, C, LW, RW, W, D, LD, RD, G.

Line kinds ("kind"): "skate" (Skate: moving forward without the puck), "carry" (With puck: moving with the puck), "back" (Backward: moving backward (defenders facing the play)), "backpuck" (Back + puck: moving backward with the puck), "pass" (Pass: a pass from one player to another), "bank" (Board pass: a pass off the boards: points go passer → a point on the boards → receiver), "shot" (Shot: a shot on goal), "onetimer" (One-timer: a pass that is shot right away: 3 points, passer → shooter → net), "rebound" (Rebound: a shot that bounces off the goalie: 3 points, shooter → net → where the rebound goes), "lane" (Lane: a shaded shooting or passing lane, not a movement: 2 points, from the player with the puck to the net or to a teammate; use red for a shooting lane and blue for a passing lane), "drop" (Faceoff: a faceoff puck drop: 2 points, from a referee or linesman holding the puck (put a puck on the official) to the faceoff dot between the two centers; it goes in step 1 and the draw comes in step 2).

View: "full" for the whole rink; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full".

Reading a sketch: X, O or letters (F, D, LW, RW) mark skaters and G the goalie; a small triangle is usually a cone, and C or CO is a coach; R or REF is the referee. A shaded wedge from a player to the net or to a teammate is a shooting or passing lane. A solid line is skating, a wavy (squiggly) line is skating with the puck, a dashed line is a pass, a chain of short C-shaped arcs (C-cuts) or a zigzag is skating backward (with dots along it, backward with the puck), and a line ending in two short bars or a double arrow into the net is a shot. Faceoff circles, the blue lines and the red line show which part of the rink is drawn.

## Soccer (`soccer`, Soccer Plans)

The field is a 105 × 68 metre pitch seen from above, drawn in units: x runs 0 to 200 from the left goal line to the right goal line, y runs 0 to 129.52 from the top touchline to the bottom touchline (1 metre = 1.905 units).
Landmarks: center spot (100,64.76); halfway line x=100; center circle radius 17.4.
Goals are drawn automatically in the middle of each goal line at (0,64.76) (left) and (200,64.76) (right), 14 units wide. Do NOT add "net" objects unless the coach asks for extra goals; use "minigoal" for small goals. To shoot at the right goal, end the shot at about (199,64.76); at the left goal, (1,64.76).
Penalty areas: x 0 to 31.4 (left) and 168.6 to 200 (right), y 26.4 to 103.2. Goal areas: x 0 to 10.5 and 189.5 to 200, y 47.3 to 82.2. Penalty spots (21,64.76) and (179,64.76).
A goalkeeper stands just in front of the goal: (196,64.76) right, (4,64.76) left. Corners: top-left (2,2), bottom-left (2,127.5), top-right (198,2), bottom-right (198,127.5).
"Down the field" means toward the far goal. The "puck" object type is the ball and "pucks" is a pile of balls.
All coordinates are in units (1 metre = 1.905 units), x from 0 to 200, y from 0 to 129.52. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "puck" (Ball), "pucks" (Balls), "cone" (Cone), "disc" (Marker), "pole" (Pole), "net" (Goal), "minigoal" (Mini goal), "text" (Text), "number" (Number), "hurdle" (Hurdle), "ladder" (Ladder), "mannequin" (Mannequin).
Roles: F, W, M, D, G.

Line kinds ("kind"): "skate" (Run: moving forward without the ball), "back" (Backpedal: moving backward (defenders facing the play)), "carry" (Dribble: moving with the ball), "pass" (Pass: a pass from one player to another), "shot" (Shot: a shot on goal).

View: "full" for the whole field; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full".

Reading a sketch: X, O or numbers mark players and GK the goalkeeper; a small triangle or dot is usually a cone, and C is a coach. A solid line is a run without the ball, a wavy (squiggly) line is dribbling, a dashed line is a pass, and a double or thick arrow is a shot. The penalty box, the halfway line and the center circle show which part of the field is drawn.

## Football (`football`, Football Playbook)

The field is an American football field seen from above, drawn in units: x runs 0 to 200 from the left end line to the right end line, y runs 0 to 88.89 from the top sideline to the bottom sideline (1 yard = 1.667 units).
Landmarks: goal lines x=16.67 (left) and x=183.33 (right); the end zones are behind them. Yard lines every 5 yards; the 50-yard line is x=100. The right team's 20-yard line is x=150 and 40-yard line x=116.66. Hash marks at y=29.63 and y=59.26; the middle of the field is y=44.45.
Goalposts are drawn automatically on the end lines at (0,44.45) and (200,44.45). Do NOT add "net" objects (net means a goalpost) unless the coach asks for one.
Unless the coach says otherwise, the offense (team A) attacks to the RIGHT. Put the line of scrimmage at about x=133 (the right team's 30-yard line) with the ball on it at (133.5,44.45). Offensive linemen stand 5 units apart just left of the ball, e.g. the center C at (131.5,44.45) and guards and tackles at y=34.45, 39.45, 49.45, 54.45. The QB is under center at (128,44.45) or in shotgun at (124,44.45); running backs about 7 yards deep (122,44.45). Wide receivers line up near the numbers (y about 15 or 73.89). The defense (team B) lines up just right of the ball.
A snap is a short "pass" from the center to the QB. A handoff is a short "pass" from the QB to the running back, who then runs with a "carry" line. A pass play: routes ("skate") first, then a "pass" from the QB to where the receiver ends up. A "block" line is a short move that ends in a block. "motion" is a receiver moving before the snap.
"Down the field" means toward the right end zone. The "puck" object type is the football and "pucks" is a bag of balls.
All coordinates are in units (1 yard = 1.667 units), x from 0 to 200, y from 0 to 88.89. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "puck" (Ball), "pucks" (Balls), "cone" (Cone), "disc" (Marker), "pole" (Pole), "net" (Goalpost), "text" (Text), "number" (Number), "dummy" (Dummy), "sled" (Sled), "bag" (Bag), "ladder" (Ladder), "hurdle" (Hurdle).
Roles: QB, RB, FB, WR, TE, OL, C, DL, LB, CB, S, K, P.

Line kinds ("kind"): "skate" (Route: moving forward without the ball), "back" (Backpedal: moving backward (defenders facing the play)), "carry" (Ball carrier: moving with the ball), "block" (Block: Block), "motion" (Motion: Motion), "pass" (Pass: a pass from one player to another), "shot" (Kick: a shot on goal).

View: "full" for the whole field; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full".

Reading a sketch: O marks offensive players (often a square or a circle with a line for the center), X or V marks defenders, and letters (QB, RB, WR, TE, C) may label them. A solid line with an arrow is a route or run, a line ending in a short perpendicular bar (a T) is a block, a zigzag line before the snap is motion, a dashed line is a pass, and a thick line is the ball carrier's path. Yard lines and hash marks show which part of the field is drawn.

## Basketball (`basketball`, Basketball Plans)

The court is a basketball court seen from above, 94 × 50 feet, drawn in units: x runs 0 to 200 from the left baseline to the right baseline, y runs 0 to 106.38 from the top sideline to the bottom sideline (1 foot = 2.128 units).
Landmarks: the half-court line is x=100 with the center circle at (100,53.19). The baskets are drawn automatically at (11.17,53.19) and (188.83,53.19); do NOT add "net" objects (net means a portable hoop) unless the coach asks for one. The right free-throw line is x=159.57; the lane (the paint) runs from the right baseline to it, between y=40.42 and y=65.96. The 3-point line is about 42.02 units from the basket (top of the key at x=146.81); the corners are at y≈11.17 and y≈95.21 near the baseline.
Unless the coach says otherwise, the offense (team A) attacks the RIGHT basket and plays are drawn in the right half (x 100 to 200). Spots: point/top of the key (137.77,53.19); wings (152.66,17.02) and (152.66,89.36); corners (193.62,8.51) and (193.62,97.87); low blocks (182.98,37.23) and (182.98,69.15); elbows (159.57,40.42) and (159.57,65.96). The defense (team B) stands between its player and the basket, a step or two off.
Line kinds: "skate" is a cut without the ball, "carry" is a dribble, "back" is a defensive slide, "screen" is a player moving to set a screen (ends in a T), "pass" moves the ball through the air, "handoff" moves the ball hand to hand between two players standing next to each other, "shot" goes from the shooter to the basket at (188.83,53.19).
"Down the court" means toward the right basket. The "puck" object type is the basketball and "pucks" is a ball rack.
All coordinates are in units (1 foot = 2.128 units), x from 0 to 200, y from 0 to 106.38. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "puck" (Ball), "pucks" (Ball rack), "cone" (Cone), "disc" (Spot marker), "pole" (Pole), "net" (Hoop), "text" (Text), "number" (Number), "chair" (Chair), "rebounder" (Rebounder), "pad" (Contact pad), "ladder" (Ladder), "hurdle" (Hurdle).
Roles: PG, SG, SF, PF, C, G, F.

Line kinds ("kind"): "skate" (Cut: moving forward without the ball), "back" (Slide: moving backward (defenders facing the play)), "carry" (Dribble: moving with the ball), "screen" (Screen: Screen), "pass" (Pass: a pass from one player to another), "handoff" (Handoff: Handoff), "shot" (Shot: a shot on goal).

View: "full" for the whole court; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full".

Reading a sketch: Offensive players are numbers 1 to 5 (sometimes in circles) and defenders are X or X1 to X5. A solid line with an arrow is a cut, a zigzag (wavy) line is a dribble, a dashed line is a pass, a line ending in a short perpendicular bar (a T) is a screen, and a line to the basket marked "shot" or with a double line is a shot. Two short parallel bars across a line can mean a handoff. The lane, free-throw circle and 3-point arc show which part of the court is drawn.

## Lacrosse (`lacrosse`, Lacrosse Plans)

The field is a 110 × 60 yard field lacrosse field seen from above, drawn in units: x runs 0 to 200 from the left end line to the right end line, y runs 0 to 109.09 from the top sideline to the bottom sideline (1 yard = 1.818 units).
Landmarks: the midfield line is x=100 with the center X (faceoff spot) at (100,54.55). Goal lines (the goal mouths) are at x=27.27 (left goal) and x=172.73 (right goal), both centered at y=54.55, 15 yards in from the end lines, so players can go behind the goal. Each goal has a crease circle of radius 5.45 around it that attackers may not step into. Boys' restraining lines are at x=63.64 and x=136.36 (the offensive and defensive areas are between them and the end lines); boys' wing lines are at y=18.19 and y=90.91 near midfield. Girls' fields have restraining lines at x=81.82 and x=118.18, a center circle of radius 18.18, and an 8-meter arc (radius 15.91) in front of each goal.
Goals are drawn automatically on the goal lines at (27.27,54.55) (left goal, opening faces right) and (172.73,54.55) (right goal, opening faces left). Do NOT add "net" objects unless the coach asks for extra goals; use "minigoal" for small practice (pug) goals. To shoot at the right goal, end the shot at about (171.73,54.55); at the left goal, (28.27,54.55).
A goalie (role G) stands in the crease just in front of the goal: (170.73,54.55) for the right goal, (29.27,54.55) for the left goal. "X" is the spot right behind the goal: (181.73,54.55) for the right goal. "Goal line extended" (GLE) is the line x=172.73 carried out to the sidelines. "Up top" is about 12 yards in front of the goal (x≈150.73); "the wings" are at about y=34.55 and y=74.55.
Unless the coach says otherwise, the offense (team A) attacks the RIGHT goal and settled offense happens in the right offensive area (x 136.36 to 184.73). Positions: A attack, M midfield, D close defense (long pole), G goalie, FOGO faceoff specialist, LSM long-stick midfielder, SSDM short-stick defensive midfielder.
A "carry" line is cradling (running with the ball), "dodge" is a ball carrier's change of direction (split, roll, face or bull dodge) and also moves the ball, "ground" is a player running to scoop a loose ball, "pick" is a player setting a pick (screen) for a teammate, "skate" is a run or cut without the ball, "back" is a defender backpedaling, "pass" moves the ball through the air and "shot" is a shot on goal. "Down the field" means toward the right goal. The "puck" object type is the ball and "pucks" is a bucket of balls.
All coordinates are in units (1 yard = 1.818 units), x from 0 to 200, y from 0 to 109.09. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "puck" (Ball), "pucks" (Balls), "cone" (Cone), "disc" (Marker), "pole" (Pole), "net" (Goal), "minigoal" (Pug goal), "text" (Text), "number" (Number), "rebounder" (Rebounder), "ladder" (Ladder), "hurdle" (Hurdle), "dummy" (Defender dummy).
Roles: A, M, D, G, FOGO, LSM, SSDM.

Line kinds ("kind"): "skate" (Run: moving forward without the ball), "back" (Backpedal: moving backward (defenders facing the play)), "carry" (Cradle: moving with the ball), "dodge" (Dodge: Dodge), "ground" (Ground ball: Ground ball), "pick" (Pick: Pick), "pass" (Pass: a pass from one player to another), "shot" (Shot: a shot on goal).

View: "full" for the whole field; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full".

Reading a sketch: O or letters (A, M, D) mark offensive players, X marks defenders, and G the goalie; a small triangle is usually a cone. A solid line with an arrow is a run or cut, a wavy (squiggly) line is cradling with the ball, a sharp zigzag near the end is a dodge, a line ending in a short bar (a T) is a pick, a dashed line is a pass, and a double or thick arrow into the goal is a shot. The goal with its crease circle, goal line extended and the restraining line show which part of the field is drawn.

## Baseball (`baseball`, Baseball & Softball Plans)

The field is a baseball diamond seen from above, home plate at the bottom and center field at the top: x runs 0 to 200 from left to right, y runs 0 to 212 from the top (the center field fence) to the bottom (behind home plate). On a 90 ft diamond 1 foot = 0.42 units; on smaller fields the infield is drawn the same size.
Landmarks: home plate (100,180), first base (126.87,153.13), second base (100,126.26), third base (73.13,153.13), the pitcher's rubber (100,154.46). The first-base foul line runs from home up and to the right, the third-base line up and to the left, both at 45°, out to the foul poles (on a 90 ft field near (2,82) and (198,82)). Fair territory is between the foul lines. The center field fence is near (100,12).
Usual spots: P (100,155.51), C (100,184.22), 1B (124.49,145.38), 2B (113.51,123), SS (86.49,123), 3B (75.51,145.38), LF (36.67,78.67), CF (100,53.33), RF (163.33,78.67). A right-handed batter (B) stands at (97.47,179.58), a left-handed one at (102.53,179.58). Base runners (R) lead off toward the next base: a runner on first at (121.96,147.91), on second at (96.41,129.84), on third at (75.22,156.4). Base coaches stand in the coach's boxes at (135.47,158.04) (first) and (64.53,158.04) (third).
Team A is the defense (the fielders, roles P, C, 1B, 2B, 3B, SS, LF, CF, RF) and team B the offense (B batter, R runners). A coach hitting fungoes stands at home plate with a "pucks" bucket of balls beside him.
A "pass" line is a throw, "pitch" is a pitch to the catcher, "grounder" is a ground ball (a batted or fungo ball on the ground), "fly" is a fly ball or pop-up, "skate" is a run (a fielder or a runner), "carry" is a fielder running with the ball (to tag a runner or a base), "slide" is a runner sliding into a base, and "back" is a shuffle (a lead-off, a shuffle step). The "puck" object type is the ball, "pucks" is a bucket of balls, "net" is an L-screen in front of the pitcher, "minigoal" is a hitting net, and "tee", "base" (a loose base for drills) are training gear.
All coordinates are in units (on a 90 ft diamond, 1 foot = 0.42 units), x from 0 to 200, y from 0 to 212. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "puck" (Ball), "pucks" (Bucket of balls), "cone" (Cone), "disc" (Marker), "net" (L-screen), "minigoal" (Hitting net), "base" (Base), "tee" (Batting tee), "text" (Text), "number" (Number), "rebounder" (Pitchback), "ladder" (Ladder), "hurdle" (Hurdle).
Roles: P, C, 1B, 2B, 3B, SS, LF, CF, RF, IF, OF, B, R.

Line kinds ("kind"): "skate" (Run: moving forward without the ball), "back" (Shuffle: moving backward (defenders facing the play)), "carry" (Run with ball: moving with the ball), "slide" (Slide: Slide), "pass" (Throw: a pass from one player to another), "pitch" (Pitch: Pitch), "grounder" (Ground ball: Ground ball), "fly" (Fly ball: Fly ball).

View: "full" for the whole field, "half" for the infield and "zone" for home plate and the mound.

Reading a sketch: The diamond is drawn as a square standing on one corner (home plate at the bottom) with the foul lines going out. Fielders are written as circles or position numbers (1 pitcher, 2 catcher, 3 first base, 4 second base, 5 third base, 6 shortstop, 7 left field, 8 center field, 9 right field) or letters (P, C, 1B, SS…); runners are often R or a filled circle. A solid arrow is a run, a dashed line a throw, a wavy or bouncing line a ground ball, and a curved dashed arc a fly ball.

## Volleyball (`volleyball`, Volleyball Plans)

The court is an indoor volleyball court seen from above, drawn in units: x runs 0 to 200 and y runs 0 to 108.33 (1 meter = 8.33 units). The 18 × 9 m court runs from the left end line x=25 to the right end line x=175, between the sidelines y=16.67 (top) and y=91.67 (bottom); outside it is the free zone (3 m behind each end line for serving, 2 m beside the sidelines).
The net is drawn automatically across the court at x=100 (posts just outside the sidelines); do NOT add "net" objects (a net object is a portable net for side games) unless the coach asks for one. The attack lines are 3 m from the net: x=75 and x=125. The front row plays between the net and the attack line; the back row behind it.
Unless the coach says otherwise, OUR team (team A) is on the RIGHT side of the net (x 100 to 175) facing left toward the net, and the opponent (team B) is on the left side. Our six zones (facing the net, the top sideline is on our right): zone 2 right front (112.5,29.17), zone 3 middle front (112.5,54.17), zone 4 left front (112.5,79.17), zone 1 right back (158.33,29.17), zone 6 middle back (158.33,54.17), zone 5 left back (158.33,79.17). The setter's target is at the net just right of the middle, about (106.67,41.67). Our server stands behind our end line at about (183.33,29.17); the opponent's server at about (16.67,79.17). The opponent's zones mirror ours: their zone 4 (left front) is at (87.5,29.17) and their zone 2 at (87.5,79.17).
Line kinds: "skate" is a player moving (run, cover, transition), "back" is a shuffle or backpedal (defenders getting to base), "approach" is a hitter's attack approach to the net (ends where they jump), "block" is a blocker moving along the net to block, "serve" is a serve from behind the end line over the net, "pass" is a forearm pass or dig, "set" is a set (usually from the setter at the target to a hitter at the net), and "shot" is an attack (spike, tip or roll shot) over the net into the other court.
A rally usually goes serve → pass → set → attack, with each line starting where the ball is. "Down the line" means along the sideline; "cross-court" is diagonal. The "puck" object type is the volleyball and "pucks" is a ball cart.
All coordinates are in units (1 meter = 8.33 units), x from 0 to 200, y from 0 to 108.33. Keep everything inside.

OBJECTS you can place (field "type"): "player" (Player), "coach" (Coach), "puck" (Ball), "pucks" (Ball cart), "cone" (Cone), "disc" (Spot marker), "pole" (Pole), "net" (Net), "text" (Text), "number" (Number), "box" (Coach box), "mat" (Target mat), "pad" (Block pad), "ladder" (Ladder), "hurdle" (Hurdle).
Roles: S, OH, MB, OPP, L, DS.

Line kinds ("kind"): "skate" (Move: moving forward without the ball), "back" (Shuffle: moving backward (defenders facing the play)), "approach" (Approach: Approach), "block" (Block: Block), "serve" (Serve: Serve), "pass" (Pass: a pass from one player to another), "set" (Set: Set), "shot" (Attack: a shot on goal).

View: "full" for the whole court; "half" or "zone" show only the right end, and "halfL"/"zoneL" only the left end; most drills that go end to end use "full".

Reading a sketch: Players are usually written as letters for their positions (S, OH, MB, OPP, L, DS) or as numbers 1 to 6 for the rotation zones, sometimes in circles; the other team may be X. The net is a line across the middle, and a dashed line near it is the attack line. A solid arrow is a player moving, a curved dashed arrow is a pass or set (a high arc is a set), a straight sharp or double arrow into the other court is an attack, a long arrow from behind the end line is a serve, and a short line along the net (or a T) is a blocker moving to block. Small triangles are cones, rectangles are targets or boxes.

## make_link.py

```python
#!/usr/bin/env python3
# Centerline Sports drill links: turns drill JSON into a link that opens in the planner.
# Usage: python3 make_link.py <sport> <file.json>
#   file.json is one drill {"name":…,"objects":[…],"lines":[…]} or a practice plan
#   {"name":…,"drills":[drill, drill, …]}. Prints the link, then a short check report.
# It mirrors the planner's own AI import (aiBuildDrill in shared/planner/ai.js) and link
# packing (packDrill/linkCode in shared/planner/share.js): deflate-raw + base64url in #drill= or #plan=.
# Generated by tools/claude-skill/build.mjs from the sport packs. Do not edit by hand.
import base64, json, math, sys, zlib

SPORTS = {"hockey":{"url":"https://centerlinesports.app/hockey/hockey.html","w":200,"h":85,"types":["player","coach","ref","linesman","puck","pucks","cone","net","text","number","tire","stick","bumper"],"roles":["F","C","LW","RW","W","D","LD","RD","G"],"colors":["#111827","#dc2626","#2563eb","#16a34a","#ea580c","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach","ref","linesman","resurfacer"],"kinds":{"skate":[14,True,False],"carry":[12,True,True],"back":[9,True,False],"backpuck":[8,True,True],"pass":[45,False,False],"bank":[40,False,False],"shot":[75,False,False],"onetimer":[55,False,False],"rebound":[50,False,False],"lane":[30,False,False],"drop":[30,False,False]}},"soccer":{"url":"https://centerlinesports.app/soccer/soccer.html","w":200,"h":129.52,"types":["player","coach","puck","pucks","cone","disc","pole","net","minigoal","text","number","hurdle","ladder","mannequin"],"roles":["F","W","M","D","G"],"colors":["#111827","#ffffff","#dc2626","#2563eb","#facc15","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach"],"kinds":{"skate":[14,True,False],"back":[8,True,False],"carry":[11,True,True],"pass":[34,False,False],"shot":[60,False,False]}},"football":{"url":"https://centerlinesports.app/football/football.html","w":200,"h":88.89,"types":["player","coach","puck","pucks","cone","disc","pole","net","text","number","dummy","sled","bag","ladder","hurdle"],"roles":["QB","RB","FB","WR","TE","OL","C","DL","LB","CB","S","K","P"],"colors":["#111827","#ffffff","#dc2626","#2563eb","#facc15","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach"],"kinds":{"skate":[13,True,False],"back":[7,True,False],"carry":[12,True,True],"block":[5,True,False],"motion":[8,True,False],"pass":[30,False,False],"shot":[40,False,False]}},"basketball":{"url":"https://centerlinesports.app/basketball/basketball.html","w":200,"h":106.38,"types":["player","coach","puck","pucks","cone","disc","pole","net","text","number","chair","rebounder","pad","ladder","hurdle"],"roles":["PG","SG","SF","PF","C","G","F"],"colors":["#111827","#ffffff","#dc2626","#2563eb","#facc15","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach"],"kinds":{"skate":[20,True,False],"back":[10,True,False],"carry":[17,True,True],"screen":[7,True,False],"pass":[50,False,False],"handoff":[10,False,False],"shot":[50,False,False]}},"lacrosse":{"url":"https://centerlinesports.app/lacrosse/lacrosse.html","w":200,"h":109.09,"types":["player","coach","puck","pucks","cone","disc","pole","net","minigoal","text","number","rebounder","ladder","hurdle","dummy"],"roles":["A","M","D","G","FOGO","LSM","SSDM"],"colors":["#111827","#ffffff","#dc2626","#2563eb","#facc15","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach"],"kinds":{"skate":[13,True,False],"back":[7,True,False],"carry":[11,True,True],"dodge":[10,True,True],"ground":[12,True,False],"pick":[6,True,False],"pass":[32,False,False],"shot":[55,False,False]}},"baseball":{"url":"https://centerlinesports.app/baseball/baseball.html","w":200,"h":212,"types":["player","coach","puck","pucks","cone","disc","net","minigoal","base","tee","text","number","rebounder","ladder","hurdle"],"roles":["P","C","1B","2B","3B","SS","LF","CF","RF","IF","OF","B","R"],"colors":["#111827","#ffffff","#dc2626","#2563eb","#facc15","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach"],"kinds":{"skate":[11,True,False],"back":[5,True,False],"carry":[10,True,True],"slide":[9,True,False],"pass":[34,False,False],"pitch":[42,False,False],"grounder":[24,False,False],"fly":[22,False,False]}},"volleyball":{"url":"https://centerlinesports.app/volleyball/volleyball.html","w":200,"h":108.33,"types":["player","coach","puck","pucks","cone","disc","pole","net","text","number","box","mat","pad","ladder","hurdle"],"roles":["S","OH","MB","OPP","L","DS"],"colors":["#111827","#ffffff","#dc2626","#2563eb","#facc15","#9333ea"],"views":["full","half","zone","halfL","zoneL"],"movers":["player","coach"],"kinds":{"skate":[24,True,False],"back":[14,True,False],"approach":[30,True,False],"block":[16,True,False],"serve":[70,False,False],"pass":[45,False,False],"set":[36,False,False],"shot":[95,False,False]}}}

def num(v, d=0.0):
    try:
        n = float(v)
        return n if math.isfinite(n) else d
    except (TypeError, ValueError):
        return d

def jsround(v):  # JavaScript Math.round
    return math.floor(v + 0.5)

def clamp(v, lo, hi):
    return min(hi, max(lo, v))

def build(j, S, warn):
    if not isinstance(j, dict):
        raise ValueError('a drill must be a JSON object')
    W, H = S['w'], S['h']
    cx = lambda x: clamp(jsround(num(x) * 10) / 10, 0, W)
    cy = lambda y: clamp(jsround(num(y) * 10) / 10, 0, H)
    def pt(p):
        if isinstance(p, (list, tuple)) and len(p) >= 2:
            return [cx(p[0]), cy(p[1])]
        p = p if isinstance(p, dict) else {}
        return [cx(p.get('x')), cy(p.get('y'))]
    kinds = S['kinds']
    skate = lambda k: kinds[k][1]
    carry = lambda k: kinds[k][2]
    d = {'n': str(j.get('name') or 'AI drill')[:60],
         'm': clamp(jsround(num(j.get('minutes'), 10)), 1, 90),
         't': str(j.get('notes') or '').replace('\\n', '\n')[:1200],
         'v': j.get('view') if j.get('view') in S['views'] else 'full', 'k': 1, 'o': [], 'l': []}
    if j.get('view') and j.get('view') not in S['views']:
        warn.append(f"view {j.get('view')!r} is not one of {S['views']}: used full")
    ids, by_num, objs = {}, {}, d['o']
    for o in j.get('objects') or []:
        if not isinstance(o, dict) or o.get('type') not in S['types']:
            warn.append(f"dropped object {o.get('id') if isinstance(o, dict) else o!r}: type {o.get('type') if isinstance(o, dict) else '?'!r} is not one of {S['types']}")
            continue
        t = o['type']
        n = {'type': t, 'x': cx(o.get('x')), 'y': cy(o.get('y'))}
        if t == 'player':
            n['role'] = o.get('role') if o.get('role') in S['roles'] else S['roles'][0]
            if o.get('role') not in S['roles']:
                warn.append(f"player {o.get('id')}: role {o.get('role')!r} is not one of {S['roles']}: used {S['roles'][0]}")
            n['team'] = 'B' if o.get('team') == 'B' else 'A'
            k = n['team'] + n['role']
            n['num'] = clamp(jsround(num(o.get('num'), 0)) or (by_num.get(k, 0) + 1), 1, 99)
            by_num[k] = max(by_num.get(k, 0), n['num'])
        if t == 'coach':
            n['num'] = clamp(jsround(num(o.get('num'), 1)), 1, 9)
        if t == 'text':
            n['text'] = str(o.get('text') or '')[:60]
            if not n['text']:
                continue
        if t == 'number':
            n['n'] = clamp(jsround(num(o.get('n'), 1)), 0, 9)
        if t in ('net', 'minigoal'):
            r = jsround(num(o.get('rot'), 0) / 90) * 90
            if r:
                n['rot'] = r % 360
        if o.get('id') is not None:
            ids[str(o['id'])] = len(objs)
        objs.append(n)
    if not objs:
        raise ValueError('the drill has no objects')
    mover = lambda i: objs[i]['type'] in S['movers']
    pos = {i: list((o['x'], o['y'])) for i, o in enumerate(objs)}
    raw = []
    for l in j.get('lines') or []:
        if not isinstance(l, dict) or l.get('kind') not in kinds or not isinstance(l.get('points'), list):
            warn.append(f"dropped line {l.get('kind') if isinstance(l, dict) else l!r}: kind must be one of {list(kinds)} with points")
            continue
        raw.append(dict(l, step=clamp(jsround(num(l.get('step'), 1)), 1, 30)))
    steps = sorted({l['step'] for l in raw})
    lines = []  # [l, out, by]
    for si, s in enumerate(steps):
        built, ends = [], {}
        for l in (x for x in raw if x['step'] == s):
            by = ids.get(str(l.get('by'))) if l.get('by') is not None else None
            out = {'kind': l['kind'], 'color': l.get('color') if l.get('color') in S['colors'] else S['colors'][0],
                   'step': si + 1, 'stop': l.get('end') in ('stop', 'screen'),
                   'end': l.get('end') if l.get('end') in ('pivot', 'screen') else '', 'actor': None,
                   'delay': clamp(num(l.get('delay'), 0), 0, 10), 'points': [pt(p) for p in l['points']]}
            if l.get('by') is not None and by is None:
                warn.append(f"line by {l.get('by')!r}: no object has that id")
            built.append([l, out, by])
        for l, out, by in built:  # movement first: it starts where the player is now and moves them
            if not skate(l['kind']):
                continue
            if by is not None and mover(by):
                out['actor'] = by
                out['points'][0] = list(pos[by])
                ends[by] = out['points'][-1]
        for l, out, by in built:  # passes and shots start at the passer and end at the receiver
            if skate(l['kind']):
                continue
            P = out['points']
            if by is not None:
                P[0] = list(pos[by])
            to = ids.get(str(l.get('to'))) if l.get('to') is not None else None
            if to is not None and to != by:
                P[-1] = list(ends.get(to, pos[to]))
        def move_t(out):
            P = out['points']
            return sum(math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]) for i in range(1, len(P))) / kinds[out['kind']][0]
        for l, out, by in built:  # a pass to a moving player waits so it arrives as they do
            if skate(l['kind']) or l.get('delay') is not None:
                continue
            to = ids.get(str(l.get('to'))) if l.get('to') is not None else None
            if to is None or to not in ends or (by is not None and by in ends):
                continue
            run = next((x for x in built if x[1]['actor'] == to and skate(x[0]['kind'])), None)
            if run:
                out['delay'] = clamp(jsround((move_t(run[1]) - move_t(out)) * 10) / 10, 0, 10)
        for l, out, by in built:
            P = out['points']
            if len(P) < 2:
                warn.append(f"dropped a {l['kind']} line in step {s}: it needs 2 or more points")
                continue
            if len(P) == 2 and math.hypot(P[0][0] - P[-1][0], P[0][1] - P[-1][1]) < 0.5:
                warn.append(f"dropped a {l['kind']} line in step {s}: it does not go anywhere")
                continue
            lines.append(out)
        for i, e in ends.items():
            pos[i] = list(e)
    if not any(o['type'] == 'puck' for o in objs):  # passes or shots need a puck/ball: put one in front of the first player who has it
        f = next((l for l in lines if not skate(l['kind']) or carry(l['kind'])), None)
        if f:
            p, q = f['points'][0], f['points'][1]
            ln = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
            objs.append({'type': 'puck', 'x': cx(p[0] + (q[0] - p[0]) / ln * 2.5), 'y': cy(p[1] + (q[1] - p[1]) / ln * 2.5)})
    for l in lines:
        q = {'k': l['kind'], 'c': l['color'], 's': l['step'], 'p': [[jsround(x * 10) / 10, jsround(y * 10) / 10] for x, y in l['points']]}
        if l['stop']: q['x'] = 1
        if l['end']: q['e'] = l['end']
        if l['delay']: q['dl'] = l['delay']
        if l['actor'] is not None: q['a'] = l['actor']
        d['l'].append(q)
    cap = j.get('captions') if isinstance(j.get('captions'), dict) else {}
    cp = {}
    for si, s in enumerate(steps):
        c = cap.get(str(s), cap.get(s))
        if c and str(c).strip():
            cp[str(si + 1)] = str(c)[:140]
    if cp:
        d['cp'] = cp
    for o in objs:  # whole numbers as ints, like JSON.stringify
        for k, v in list(o.items()):
            if isinstance(v, float) and v.is_integer(): o[k] = int(v)
    for l in d['l']:
        l['p'] = [[int(v) if float(v).is_integer() else v for v in pnt] for pnt in l['p']]
        if 'dl' in l and float(l['dl']).is_integer(): l['dl'] = int(l['dl'])
    return d

def code(obj):
    raw = json.dumps(obj, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    z = c.compress(raw) + c.flush()
    return 'z' + base64.urlsafe_b64encode(z).decode('ascii').rstrip('=')

def make(sport, data):
    S = SPORTS[sport]
    warn = []
    if isinstance(data, dict) and isinstance(data.get('drills'), list):
        drills = [build(x, S, warn) for x in data['drills'][:40]]
        link = S['url'] + '#plan=' + code({'n': str(data.get('name') or 'Practice')[:80], 'd': drills})
        summary = [f"{i+1}. {x['n']} ({x['m']} min, {len(x['o'])} objects, {len(x['l'])} lines)" for i, x in enumerate(drills)]
        summary.append(f"Total {sum(x['m'] for x in drills)} min")
    else:
        d = build(data, S, warn)
        link = S['url'] + '#drill=' + code(d)
        summary = [f"{d['n']} ({d['m']} min, {len(d['o'])} objects, {len(d['l'])} lines)"]
    return link, summary, warn

if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in SPORTS:
        sys.exit('usage: make_link.py <' + '|'.join(SPORTS) + '> <file.json>')
    with open(sys.argv[2], encoding='utf-8') as fh:
        data = json.load(fh)
    link, summary, warn = make(sys.argv[1], data)
    print(link)
    print('\n'.join(summary))
    print(f'{len(link):,} characters')
    for w in warn:
        print('CHECK:', w)
```
