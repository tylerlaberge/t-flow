/** The world, and every step that features of more than one package use: each file of them here. */
import { setWorldConstructor } from 'quickpickle';
import { TFlowWorld } from '../t-flow-world.js';

import.meta.glob('./*.steps.ts', { eager: true });

setWorldConstructor(TFlowWorld);
