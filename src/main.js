import { formatClock } from './environment/day-cycle.js';
import { createColosseum } from './colosseum/build.js';
import { createCity } from './city/build.js';
import { createEntities } from './entities/build.js';
import { createInterface } from './ui/interface.js';
import { startAnimation } from './core/animation.js';

import './style.css';



const { root, RX, RZ, ellipsoidPoint } = createColosseum();

const { traffic, urbanTraffic, treeCanopies, parkLamps, lampGlowMats, headlampMats } = createCity({ root, RX, RZ, ellipsoidPoint });

const { birds, skyClouds, dayCloudColor, nightCloudColor, sunsetCloudColor, visitors, parkPeople } = createEntities({ root, RX, RZ });

const clockState={dayMinute:660,cyclePlaying:true};
const ui=createInterface({
  formatClock,
  onTimeChange(value) {
    clockState.dayMinute=value;
    clockState.cyclePlaying=false;
  },
  onCycleToggle() {
    clockState.cyclePlaying=!clockState.cyclePlaying;
    return clockState.cyclePlaying;
  },
});

startAnimation({ clockState, ui, RX, RZ, traffic, urbanTraffic, treeCanopies, parkLamps, lampGlowMats, headlampMats, birds, skyClouds, dayCloudColor, nightCloudColor, sunsetCloudColor, visitors, parkPeople });
