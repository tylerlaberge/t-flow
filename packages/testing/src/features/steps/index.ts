/** The world, and every step that features of more than one package use. */
import { setWorldConstructor } from 'quickpickle';
import { TFlowWorld } from '../t-flow-world.js';
import './agents.steps.js';
import './starting.steps.js';
import './work.steps.js';

setWorldConstructor(TFlowWorld);
