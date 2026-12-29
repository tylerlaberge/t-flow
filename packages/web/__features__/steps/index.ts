/** Every step that the app's features use, loaded before each of them: the shared ones, then its own. */
import '@t-flow/testing/features/steps/index';
import './board/rows.steps';
import './board/sections.steps';
import './board/top-bar.steps';
import './views.steps';
