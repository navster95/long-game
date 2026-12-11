// Test helper: amounts in skin tests are written for a 10M target; S() rescales them to the active MISSION.target.
import { MISSION } from './mission.js'
export const S = (v) => (v * MISSION.target) / 10_000_000
