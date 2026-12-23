// 🦓 Hockey Officiating: how each make-the-call play is acted out in "Show me the call", and where the face-off is.
//
// OF_SHOWN: play id -> [how, face-off spots]. The moments come from the play itself (showcall.js), for example the
// instant the puck crosses the blue line. Mechanics follow USA Hockey's Basic Officials Manual (February 2025):
//   off     offside: whistle and point to the face-off spot, in one motion (no raised arm, manual p. 33)
//   on      onside: washout as the puck crosses
//   tag     tag-up ages: arm up as the puck crosses, whistle at the end        tagdown / tagstay: the arm comes down / stays up
//   ice     icing: back linesman's arm up at the shot, front linesman whistles at the goal line, back linesman folds the arms
//   noice   the same start, then the front linesman's washout                  nowait: never a possible icing, no arm
//   short   short-handed team that may ice it: the back linesman's own washout goal    in the net: whistle and point
//   pen     a penalty, with the report at the penalty bench (c.pen has the player, the words and the minutes)
// A spot list with two dots means either one is right.
const osNEU=[[120,20.5],[120,64.5]], osMID=[[80,20.5],[80,64.5]], osRED=[[169,20.5],[169,64.5]], osBLU=[[31,20.5],[31,64.5]];
export const OF_SHOWN={
  'oc-of1':['on'],'oc-of2':['off',[osNEU[1]]],'oc-of3':['off',[osNEU[0]]],'oc-of4':['tagdown'],'oc-of5':['tag',[osNEU[0]]],'oc-of6':['off',[osNEU[1]]],'oc-of7':['on'],'oc-of8':['on'],
  'oc-of9':['on'],'oc-of10':['on'],'oc-of11':['off',[osNEU[1]]],'oc-of12':['on'],'oc-of13':['off',[osNEU[1]]],'oc-of14':['on'],'oc-of15':['off',[osNEU[0]]],'oc-of16':['off',[osNEU[0]]],'oc-of17':['off',[osNEU[1]]],
  'oc-of18':['off',[osBLU[0]]],'oc-of19':['off',[osNEU[1]]],'oc-of20':['tagstay'],'oc-of21':['tagstay'],'oc-of22':['ice',[osBLU[0]]],
  'oc-ic1':['ice',[osBLU[0]]],'oc-ic2':['nowait'],'oc-ic3':['noice'],'oc-ic4':['noice'],'oc-ic5':['noice'],'oc-ic6':['ice',[osBLU[1]]],'oc-ic7':['ice',[osBLU[0]]],'oc-ic8':['short'],
  'oc-ic9':['nowait'],'oc-ic10':['ice',[osBLU[1]]],'oc-ic11':['noice'],'oc-ic12':['ice',[osBLU[0]]],'oc-ic13':['noice'],'oc-ic14':['noice'],'oc-ic15':['goal',[[100,42.5]]],'oc-ic16':['ice',[osBLU[0]]],'oc-ic17':['noice'],'oc-ic18':['noice'],'oc-ic19':['ice',[osBLU[1]]],
  'oc-pn1':['pen',osRED],
  'oc-fo1':[0,[osRED[1]]],'oc-fo2':[0,[osNEU[1]]],'oc-fo3':[0,[osRED[1]]],'oc-fo4':[0,[osRED[0]]],'oc-fo5':[0,osRED],'oc-fo6':[0,osBLU],'oc-fo7':[0,osMID],'oc-fo8':[0,osMID],'oc-fo9':[0,osNEU],'oc-fo10':[0,osRED],'oc-fo11':[0,[osRED[1]]],'oc-fo12':[0,osRED],
  'oc-fo13':[0,[osMID[0]]],'oc-fo14':[0,[osNEU[0],osMID[0]]],'oc-fo15':[0,[[100,42.5]]],'oc-fo16':[0,[osBLU[1]]]};
// Everything else: play id -> what the officials do (showcall.js, ofActs). Who blows it follows rule 503(c) and (d): the linesmen stop play
// for a puck out of play, a hand pass, a high stick on the puck, a net off its pegs, a goalkeeper change too soon, too many players and things
// thrown from a bench. The rest is the referee's.
//   do      stop     whistle, arm up, (sig), point to the face-off spot         goal    whistle and point to the net
//           nogoal   (whistle) and washout, then the spot                       wash    washout, no whistle: play goes on
//           hold     the arm that was up stays up                               warn    no whistle, the referee says it
//           foul     whistle, then the report: stop near the player, point, say it, signal it, and again at the penalty bench
//           none     nothing to call and nothing to signal
//   by      who: R (the referee, unless it says otherwise), L1, L2
//   arm     [when, words] the arm goes up first, at the end of that step (a delayed penalty), or armIce for the back linesman on an icing
//   who     [team, role, number] who did it; bench: 'A' or 'B' for a bench minor        call, mins    the words
//   soon    the other team still has the puck: the play skips ahead to the whistle, and says so
//   to      a point on the rink to turn to                                               spots         the face-off
const osC=[[100,42.5]], osNets={A:[10,42.5],B:[190,42.5]}, M2='Two minutes';
const aStop=(by,spots,say,x)=>({do:'stop',by,spots,say,...x}), aGoal=(say,x)=>({do:'goal',spots:osC,say,...x}), aNo=(spots,say,x)=>({do:'nogoal',spots,say,...x}), aWash=(say,by='L1',x)=>({do:'wash',by,say,...x}), aNone=say=>({do:'none',say});
const aFoul=(who,call,x)=>({do:'foul',who,call,mins:M2,spots:who[0]==='A'?osBLU:osRED,...x}), aShot=(who,call,x)=>aFoul(who,call,{shot:1,spots:null,...x}), aBench=(t,call,x)=>({do:'foul',bench:t,call,mins:M2,spots:t==='A'?osBLU:osRED,...x});
const aHP=(by,spots,say)=>aStop(by,spots,say,{sig:'handpass',head2:'Hand pass'}), aHS=(by,spots,say,x)=>aStop(by,spots,say,{sig:'highstick',head2:'High stick on the puck',...x});
const DLY='delay of game', UP=(n,say)=>[n,say||'Red fouls, but Blue still has the puck. Play goes on.'], TOO='too many players on the ice';
export const OF_ACTS={
  'oc-fo1':aStop('R',0,'The goalkeeper has it. The referee blows it at the net.'),'oc-fo2':aStop('R',0,'An attacker is standing in the crease, so the referee stops play.'),'oc-fo3':aFoul(['B','D',4],DLY,{spots:0}),
  'oc-fo4':aStop('R',0,'Neither side can get it loose.'),'oc-fo5':aFoul(['B','D',4],'hooking',{spots:0,arm:UP(1)}),'oc-fo6':aFoul(['A','F',1],'tripping',{spots:0,say:'Blue 1 trips Red 4 and gets the puck back, so play stops now.'}),
  'oc-fo7':{do:'foul',by:'L1',who:['B','F',3],call:'slashing',mins:M2,spots:0,arm:UP(1),armIce:1,after:'icing',say:'The front linesman blows the icing as the puck crosses the goal line. Then the referee calls the slash.'},
  'oc-fo8':aHS('L1',0,'Blue 2 played it with a high stick and Blue 1 has it, so the linesman stops play.',{arm:UP(1)}),
  'oc-fo9':{...aStop('R',0,'The minor on Red 4 stops play. Everyone watches the players now.',{who:['B','D',4]}),at:1,say2:'Blue’s defenseman came in past the tops of the circles, so the face-off comes out of the zone.'},
  'oc-fo10':{...aStop('R',0,'The goalkeeper has it. The officials watch the players gather.'),at:1,say2:'Nobody new came in past the tops of the circles, so it stays in Red’s end.'},
  'oc-fo11':aFoul(['A','F',1],'slashing',{spots:0,also:['B','D',4],say:'Both players foul on the same play, so the whistle goes right away.'}),
  'oc-fo12':aNo(0,'Straight in off the linesman does not count.'),'oc-fo13':aStop('L2',0,'The puck is out of play.'),'oc-fo14':aStop('L1',0,'Someone on the bench touched the puck.'),
  'oc-fo15':aStop('L2',0,'The goalkeeper changed too soon. The rear linesman watches for that.'),'oc-fo16':aStop('L2',0,'The goalkeeper changed too soon, with the puck still in Blue’s end.'),
  'oc-dp1':{do:'hold',by:'R',arm:UP(1),say:'A rebound off the goalkeeper is not possession, so there is no whistle yet.'},'oc-dp2':aStop('R',osRED,'Red has the puck, so the delay is over.',{arm:UP(1),who:['B','D',4]}),
  'oc-dp3':aFoul(['A','F',1],'cross-checking',{say:'The team that fouled has the puck, so there is no delay.'}),'oc-dp4':aGoal('The goal ends the play. The minor is written down, but nobody serves it.',{arm:UP(1)}),
  'oc-dp5':aGoal('It counts for Red. Then the referee reports the Red penalty as usual.',{net:'A',arm:[1,'Red has fouled. Blue’s net is empty and play goes on.']}),'oc-dp6':aNo(osRED,'Red put it in, and Red is the team with the penalty.',{arm:[1,'Red has fouled. Blue’s net is empty and play goes on.']}),
  'oc-dp7':aNone('The arm stays down: a misconduct has no delayed signal. The referee calls it at the next whistle.'),'oc-dp8':aGoal('The goal ends Red’s signaled minor. Blue’s own penalty goes on.',{arm:UP(1)}),
  'oc-go1':aGoal('In off a skate that did not kick it.'),'oc-go2':aNo(osNEU,'It was kicked in.'),'oc-go3':aNo(osNEU,'It was kicked, and the shin pad does not change that.'),'oc-go4':aNo(osRED,'Straight in off the referee does not count.'),
  'oc-go5':aGoal('It touched the boards and the goalkeeper after the referee.'),'oc-go6':{do:'nogoal',play:1,say:'The puck never got all the way over the line. No whistle, and play goes on.'},'oc-go7':aNo(osNEU,'An attacker was in the crease before the puck.'),'oc-go8':aGoal('It counts when the defending team puts it in.'),
  'oc-hp1':aHP('L2',[osMID[0]],'Blue 2 has the puck, straight from a teammate’s hand.'),'oc-hp2':aWash('The hand pass started and finished in Blue’s own end.','L2'),'oc-hp3':aHP('L1',[osBLU[0]],'Blue 2 has it past the blue line.'),
  'oc-hp4':aHP('L1',[osNEU[1]],'It came off the goalkeeper to a teammate.'),'oc-hp5':aWash('Blue 1 played it back to Blue 1. That is not a pass.'),'oc-hp6':aWash('Red has the puck, so there is nothing to stop.'),'oc-hp7':aHP('L2',[osBLU[1]],'Blue 4 has the puck, straight from a teammate’s hand.'),
  'oc-hp8':aHP('L1',osBLU,'A goalkeeper may not throw it forward to a teammate.'),
  'oc-hs1':aHS('L2',osBLU,'Blue 2 has the puck off a teammate’s high stick.'),'oc-hs2':aWash('Red has the puck, so play goes on.','L2'),'oc-hs3':aNo(osBLU,'The puck went in after a Blue high stick.'),'oc-hs4':aGoal('The high stick was Red’s own.'),
  'oc-hs5':aHS('L1',osRED,'Red’s goalkeeper has it, and that is the same team.'),'oc-hs6':aNo(osBLU,'Part of the stick was above the shoulders, so the whole stick was high.'),'oc-hs7':aHS('L2',osBLU,'The puck is gone, so nobody can play it.'),
  'oc-hs8':aHS('L1',osBLU,'The goalkeeper covers it. That is not playing on.'),'oc-hs9':aWash('Red 3 has it with room to skate.','L2'),'oc-hs10':aHS('L1',osBLU,'Blue touches it first, so it is complete.'),
  'oc-cv1':aFoul(['B','G',1],DLY),'oc-cv2':aStop('R',[osRED[1]],'The goalkeeper made the save and holds it.'),'oc-cv3':aFoul(['B','G',1],DLY),'oc-cv4':aStop('R',[osRED[1]],'The goalkeeper covers it with Blue 1 closing in. That is fine.'),
  'oc-cv5':aFoul(['B','G',1],DLY),'oc-cv6':aFoul(['B','D',4],DLY),'oc-cv7':aShot(['B','D',4],'covering the puck in the crease'),'oc-cv8':aStop('R',[osRED[1]],'The puck is stuck in Red 4’s equipment.'),
  'oc-cv9':aGoal('Red 4 kept out a sure goal, so the referee awards it.'),'oc-cv10':aFoul(['B','G',1],DLY),
  'oc-op1':aStop('L2',[osRED[1]],'The puck is over the glass.'),'oc-op2':aStop('L2',[osRED[1]],'The puck is over the glass.'),'oc-op3':aStop('L1',osNEU,'The puck went straight out.'),
  'oc-op4':aStop('L1',[osBLU[1]],'It went over the goal line first, so it is icing.',{armIce:1,sig:'icing',head2:'Icing',by2:'L2',say2:'Linesman 2 points to where the puck will be dropped.'}),
  'oc-op5':aStop('L1',osRED,'Off the post and out of the rink.'),'oc-op6':aStop('L1',[osBLU[0]],'The puck is in Red’s bench.'),'oc-op7':aStop('L1',[osMID[0]],'A stick from the bench touched it, over the ice.'),
  'oc-op8':aStop('R',osRED,'Three seconds have gone, and the puck is still on the net.'),'oc-op9':aWash('A puck on top of the boards is still in play.','L2'),'oc-op10':aStop('R',osRED,'The puck slid under the frame.'),
  'oc-ps1':aShot(['B','D',4],'hooking'),'oc-ps2':aFoul(['B','D',4],'hooking',{arm:UP(1,'Red 4 fouls, but Blue 1 still has the puck. The referee lets the chance play out.')}),'oc-ps3':aFoul(['B','D',4],'hooking',{arm:UP(1)}),'oc-ps4':aFoul(['B','F',3],'tripping'),
  'oc-ps5':aGoal('A sure goal was taken away from an empty net, so the referee awards it.'),'oc-ps6':aShot(['B','G',1],'tripping'),'oc-ps7':aShot(['B','D',4],'holding the puck in the crease'),
  'oc-ps8':aGoal('Off the post and the goalkeeper is still the same shot.'),'oc-ps9':aNo(osRED,'The shot was over when the goalkeeper stopped it.'),'oc-ps10':aNone('The puck is still moving toward the goal line, so the referee follows it and lets it finish.'),
  'oc-ps11':{do:'nogoal',sig:'penshot',spots:null,head2:'Penalty shot again',say:'The goalkeeper left the crease early and the shot did not go in. Blue gets another one.'},
  'oc-in1':aFoul(['A','F',2],'interference'),'oc-in2':aFoul(['B','D',4],'interference'),'oc-in3':aNo(osNEU,'Blue 2 was in the crease ahead of the puck.'),'oc-in4':aGoal('Red 5 put Blue 2 in the crease.'),'oc-in5':aGoal('The goalkeeper was completely out of the crease.'),
  'oc-in6':aNone('Blue 2 was only passing through and touched nobody. The referee keeps watching.'),'oc-in7':aGoal('Inside the net is not in the crease.'),'oc-in8':aFoul(['B','F',9],'interference'),'oc-in9':aFoul(['B','D',4],'interference',{soon:1}),'oc-in10':aGoal('The stick kept out a sure goal, so the referee awards it.'),
  'oc-lc1':aNone('A legal change. Nobody signals anything.'),'oc-lc2':aBench('A',TOO,{by:'L2'}),'oc-lc3':aNone('The puck hit Blue 1 by accident. Nobody signals anything.'),'oc-lc4':aBench('A',TOO,{by:'L2',soon:1}),
  'oc-lc5':aStop('L2',osC,'The goalkeeper is not at the bench yet. There is no penalty.'),'oc-lc6':aBench('A',TOO,{by:'L2'}),'oc-lc7':aStop('L1',osC,'Red has one too many. Fix it, then drop the puck again.'),'oc-lc8':aBench('A',TOO,{by:'L2'}),
  'oc-lc9':aFoul(['B','D',4],'leaving the penalty bench early'),
  'oc-st1':aNone('Blue 1 dropped the broken stick at once. Nobody signals anything.'),'oc-st2':aFoul(['A','F',1],'playing with a broken stick',{soon:1}),'oc-st3':aNone('Blue 1 is next to the bench and out of the play. Nobody signals anything.'),'oc-st4':aNone('A teammate on the ice may hand over a stick. Nobody signals anything.'),
  'oc-st5':aBench('A','throwing a stick on the ice',{by:'L2'}),'oc-st6':aFoul(['A','F',1],'taking an illegal stick'),'oc-st7':aShot(['B','D',4],'throwing the stick'),'oc-st8':aFoul(['B','D',4],'throwing the stick'),'oc-st9':aFoul(['B','D',4],'interference',{soon:1}),
  'oc-st10':aNone('The stick slides to the goalkeeper, away from the puck. Nobody signals anything.'),'oc-st11':aGoal('A sure goal was taken away from an empty net, so the referee awards it.'),
  'oc-fz1':aNone('Both are playing the puck. The referee lets them work and stays close.'),'oc-fz2':aFoul(['B','D',4],DLY,{first:'Move it!'}),'oc-fz3':aStop('R',[osRED[1]],'A player is down on the puck.'),'oc-fz4':aFoul(['B','D',4],DLY),
  'oc-fz5':aShot(['B','G',1],'moving the net'),'oc-fz6':aStop('L1',[osRED[1]],'The net is off its pegs.'),'oc-fz7':aStop('L1',[osMID[0]],'Red 9 came on late and played it first.'),'oc-fz8':aStop('L2',[osRED[1]],'The second puck is in the way.'),
  'oc-fz9':{do:'warn',by:'R',voice:'Red, that is your warning. Next time it is a minor.',to:[122,3]},
  'oc-pn7':aWash('A clean poke check. “No!”','R'),'oc-pn13':aWash('A legal stick lift. “No!”','R'),'oc-pn14':aWash('Both are working for position at the puck. “No!”','R'),'oc-pb3':aWash('Blue 1 tried a gap that was too small. “No!”','R')};
// The players at a face-off (offcalls6.js). eject: the center is sent out of the face-off, in words, by the official who drops the puck.
//   by       who saw it: L2 (behind the one with the puck) blows the whistle and points to the end that team defends; L1 only points
const aOut=(team,say,by)=>({do:'eject',team,say,by});
Object.assign(OF_ACTS,{
  'oc-fa1':aOut('A','Blue 3 came into the circle behind Linesman 1, so Linesman 2 calls it.','L2'),'oc-fa2':aOut('B','Red 2 is over the hash mark, in front of Linesman 1.','L1'),
  'oc-fa3':aFoul(['A','W',3],DLY,{by:'L2',say:'The second time on the same face-off. Linesman 2 stops it and tells the referee.'}),'oc-fa4':aFoul(['A','C',1],'interference',{by:'L1',say:'Blue’s center hits Red’s center before the drop. Linesman 1 tells the referee.'}),
  'oc-fa5':aOut('B'),'oc-fa6':{do:'warn',by:'L1',voice:'Blue, stick down.',head:'Say whose stick goes first',to:[166.2,64.5]},
  'oc-fa7':aStop('L1',[osRED[1]],'The puck landed on a stick, so it was not a fair drop.'),'oc-fa8':aNone('Blue’s center played a live puck. The officials move with the play.'),
  // A player is hurt, which penalty ends, goal and assists (offcalls7.js). The arm goes up for a delayed penalty as in the plays above.
  'oc-hu1':aNone('Red still has the puck and Blue 2 is not badly hurt. The nearest official keeps an eye on Blue 2 and blows it when Blue gets the puck.'),'oc-hu2':aStop('R',[osMID[0]],'Blue 2 may be badly hurt, so the first official to see it stops play at once.',{who:['A','F',2]}),
  'oc-hu3':aStop('R',[osRED[0]],'Blue 2 is down and Red does not have the puck, so there is nothing to wait for.',{who:['A','F',2]}),'oc-hu4':aStop('L1',[osRED[1]],'Red 3 is bleeding, so play stops at once.',{who:['B','F',3]}),
  'oc-pe1':aGoal('Goal first. At the penalty bench the referee sends Red 5 back out.'),'oc-pe2':aGoal('One goal, one minor. Red 5 comes out and Red 8 stays.'),
  'oc-pe3':aGoal('The goal counts. Red 5 comes out, and the referee reports the new minor on Red 4.',{arm:UP(1)}),'oc-pe4':aGoal('The goal counts. Red 5 stays: it is a major.'),
  'oc-pe5':aGoal('The first minor is over. The second one starts at 2:00.'),'oc-pe6':aGoal('A short-handed goal. Blue 5 stays in.'),
  'oc-ga1':aGoal('The referee saw the puck change direction off Blue 2.'),'oc-ga2':aGoal('At the scorer: “Blue, one, from two and three.”'),'oc-ga3':aGoal('At the scorer: “Blue, one, from two.”'),'oc-ga4':aGoal('At the scorer: “Blue, one, from two.”')});
export const OF_NETS=osNets;
export const OF_DOTS=[...osBLU,...osMID,[100,42.5],...osNEU,...osRED];
