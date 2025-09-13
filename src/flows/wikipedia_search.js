import { flow, node } from '../dsl.js';

export default flow('wikipedia_search', {
  platform: 'wikipedia',
  nodes: [
    node('search_input', { goal: "Find the main search input on wikipedia.org homepage.", action: 'fill', valueKey: 'query' }),
    node('submit_search', { goal: "Submit the search (click the Search button or icon).", action: 'click' }),
    node('verify_results', { goal: "Verify that the results page corresponds to the query (e.g., heading/title or first result contains the query).", action: 'probe' })
  ],
  sequence: ['search_input','submit_search','verify_results']
});


