const fs = require('fs');
const content = fs.readFileSync('src/features/faction-survival/services/faction-survival-bot-match.ts', 'utf8');

const pos = content.indexOf('function advanceObjectiveCapture(');
if (pos > 0) {
    const insertPos = content.lastIndexOf('  };', pos);
    if (insertPos > 0) {
        const insertPos2 = content.indexOf('}\n', insertPos) + 2;
        const newFunc = `
function advanceControlCapture(
  snapshot: BotPracticeSnapshot,
  deltaMs: number
): { snapshot: BotPracticeSnapshot; event: FsMatchEvent | null } {
  let players = snapshot.players;
  let scores = snapshot.scores;
  const controlPoints = { ...snapshot.controlPoints };
  let eventType = null;
  let actorPlayerId = BOT_PRACTICE_PLAYER_ID;
  let payload = {};

  // Control point capture logic (similar to server)
  const CONTROL_POINT_CAPTURE_RADIUS = 180;
  const CONTROL_POINT_CAPTURE_SPEED = 1000; // ms per 1% capture progress
  const deltaSeconds = deltaMs / 1000;

  for (const cpKey of Object.keys(controlPoints)) {
    const cp = controlPoints[cpKey];
    
    // Count players in capture radius per faction
    let blueCount = 0;
    let redCount = 0;
    for (const player of players) {
      if (!player.isAlive || player.isDowned || player.faction === 'ZOMBIE') continue;
      const dist = Math.hypot(player.x - cp.x, player.y - cp.y);
      if (dist <= CONTROL_POINT_CAPTURE_RADIUS) {
        if (player.faction === 'BLUE') blueCount += 1;
        else if (player.faction === 'RED') redCount += 1;
      }
    }
    
    // Update capture progress
    const captureSpeedPerSecond = (CONTROL_POINT_CAPTURE_SPEED / 1000) * 100; // percentage per second
    if (blueCount > 0 && redCount === 0) {
      cp.captureProgress.BLUE = Math.min(100.0, cp.captureProgress.BLUE + captureSpeedPerSecond * deltaSeconds);
      cp.captureProgress.RED = Math.max(0.0, cp.captureProgress.RED - captureSpeedPerSecond * deltaSeconds);
    } else if (redCount > 0 && blueCount === 0) {
      cp.captureProgress.RED = Math.min(100.0, cp.captureProgress.RED + captureSpeedPerSecond * deltaSeconds);
      cp.captureProgress.BLUE = Math.max(0.0, cp.captureProgress.BLUE - captureSpeedPerSecond * deltaSeconds);
    }
    // Contested - no progress change
    
    // Check for capture completion
    if (cp.captureProgress.BLUE >= 100.0 && cp.owner !== 'BLUE') {
      cp.owner = 'BLUE';
      eventType = 'CONTROL_POINT_CAPTURED';
      actorPlayerId = players.find(p => p.faction === 'BLUE' && p.isAlive)?.playerId ?? BOT_PRACTICE_PLAYER_ID;
      payload = { controlPointId: cp.id, owner: 'BLUE' };
      scores = { ...scores, blue: scores.blue + 1 };
    } else if (cp.captureProgress.RED >= 100.0 && cp.owner !== 'RED') {
      cp.owner = 'RED';
      eventType = 'CONTROL_POINT_CAPTURED';
      actorPlayerId = players.find(p => p.faction === 'RED' && p.isAlive)?.playerId ?? BOT_PRACTICE_PLAYER_ID;
      payload = { controlPointId: cp.id, owner: 'RED' };
      scores = { ...scores, red: scores.red + 1 };
    }
    
    // Check win condition: all control points owned by one faction
    const owners = Object.values(controlPoints)
      .filter(cp => cp.owner !== null)
      .map(cp => cp.owner);
    const uniqueOwners = [...new Set(owners)];
    if (uniqueOwners.length === 1 && owners.length === Object.keys(controlPoints).length) {
      const winner = uniqueOwners[0];
      eventType = 'MATCH_CONCLUDED';
      actorPlayerId = BOT_PRACTICE_PLAYER_ID;
      payload = { winner, reason: 'CONTROL_POINTS_CAPTURED', scores };
    }
  }

  const nextSnapshot = {
    ...snapshot,
    scores,
    controlPoints,
  };

  return {
    snapshot: nextSnapshot,
    event: eventType ? createEvent(nextSnapshot, eventType, actorPlayerId, payload) : null,
  };
}

`;
        const newContent = content.slice(0, insertPos2) + newFunc + content.slice(insertPos2);
        fs.writeFileSync('src/features/faction-survival/services/faction-survival-bot-match.ts', newContent);
        console.log('Done!');
    }
}