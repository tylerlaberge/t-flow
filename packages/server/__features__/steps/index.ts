/** Every step that the server's features use, loaded before each of them: the shared ones, then its own. */
import '@t-flow/testing/features/steps/index';
import './agents/files-of-the-work.steps.js';
import './agents/told.steps.js';
import './starting/home-lock.steps.js';
import './work/branch-names.steps.js';
import './work/gates.steps.js';
import './work/history.steps.js';
import './work/requests.steps.js';
import './work/standing.steps.js';
