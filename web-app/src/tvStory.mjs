// A scripted example, isolated from the real queue and player.
export const loopSeconds = 25
export const startPoints = 240
export const proposalAward = 10
const voteTimes = [8.9,10.05,11,12.05,12.85]
const screens = [
  [0,'intro'], [1.65,'home'], [4.1,'search'], [7.85,'queue'],
  [15,'play'], [18.25,'award'], [22.65,'intro']
]

export function storyFrame(seconds) {
  const t = seconds % loopSeconds
  const screen = screens.findLast(([at]) => t >= at)[1]
  const votes = t < 7 ? 0 : 1 + voteTimes.filter(at => t >= at).length
  const progress = Math.min(1, Math.max(0, (t-18.45)/1.15))
  return {
    t, screen, english: Math.floor(seconds/loopSeconds)%2 === 1,
    votes, points:startPoints + Math.round(proposalAward * (1-(1-progress)**3)),
    // The existing requests win ties because they were entered first.
    position: votes ? 1 + Number(votes<=4) + Number(votes<=2) : 0,
    remaining: Math.max(0,Math.ceil(14.86-t)),
    query: 'AC/DC'.slice(0, Math.max(0,Math.floor((t-4.3)*5))),
    tap: (t>=3.37 && t<4.1) || (t>=6.28 && t<7)
  }
}
