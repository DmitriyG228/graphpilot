import { flow, node, edge } from '../dsl.js';

export default flow('google_meet_guest', {
  platform: 'google_meet',
  nodes: [
    node('check_meeting_exists', { goal: "Detect if meeting exists or user is blocked.", action: 'probe', required: false }),
    node('continue_without_camera', { goal: "Find control to proceed without camera.", action: 'click', required: false }),
    node('name_input', { goal: "Find display name input.", action: 'fill', valueKey: 'displayName' }),
    node('join_meeting', { goal: "Find Ask to join / Join now.", action: 'click' }),
    node('admitted', { goal: "Detect admitted/in-meeting state.", action: 'probe', required: false }),
    node('leave_meeting', { goal: "Find Leave button.", action: 'click', required: false })
  ],
  edges: [
    edge('check_meeting_exists', 'continue_without_camera'),
    edge('continue_without_camera', 'name_input'),
    edge('name_input', 'join_meeting'),
    edge('join_meeting', 'admitted'),
    edge('admitted', 'leave_meeting')
  ],
  sequence: ['check_meeting_exists','continue_without_camera','name_input','join_meeting','admitted']
});


