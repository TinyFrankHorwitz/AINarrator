export const EVENT_DEFINITIONS = [
  {
    type: "match_start",
    label: "Partido Inició",
    promptHint: "Kick off the match with excitement and scene-setting. Answer in latin coloquial spanish this a soccer match."
  },
  {
    type: "goal",
    label: "gol",
    promptHint: "Celebrate the finish with high energy and crowd emotion. Answer in latin coloquial spanish this a soccer match."
  },
  {
    type: "foul",
    label: "falta",
    promptHint: "Call out the challenge clearly and keep the tension moving. Answer in latin coloquial spanish this a soccer match."
  },
  {
    type: "near_miss",
    label: "Palo",
    promptHint: "Build suspense and emphasize how close the chance was. Answer in latin coloquial spanish this a soccer match."
  },
  {
    type: "Partido Terminado",
    label: "Match End",
    promptHint: "Wrap up the action with a clean full-time signoff. Answer in latin coloquial spanish this a soccer match."
  }
];

export function getEventDefinition(eventType) {
  return EVENT_DEFINITIONS.find((event) => event.type === eventType);
}
