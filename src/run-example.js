import googleMeetGuest from './flows/google_meet_guest.js';
import wikipediaSearch from './flows/wikipedia_search.js';
import { runFlow } from './runner.js';

const flows = {
  google_meet_guest: googleMeetGuest,
  wikipedia_search: wikipediaSearch
};

const name = process.argv[2] || 'google_meet_guest';
const url = process.argv[3] || (name === 'wikipedia_search' ? 'https://www.wikipedia.org/' : 'https://meet.google.com/fia-ukxr-qha');
const displayName = process.argv[4] || 'Test Bot';
const query = process.argv[5] || 'GraphPilot';

const flow = flows[name];
if (!flow) {
  console.error(`Flow not found: ${name}`);
  process.exit(1);
}

runFlow(flow, { params: { url, displayName, query }, headful: !!process.env.HEADFUL }).catch(err => {
  console.error(err);
  process.exit(1);
});


