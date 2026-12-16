// The development dashboard. This list is written by hand from what was actually built and tested; update it with every release.
export const STATUS = {
  version: '11.0',
  tested: 'Automated browser run (desktop Chromium, phone-sized screen, software rendering). Not yet tested on a real Android phone or an Intel laptop.',
  completed: [
    'Hostel, campus, lectures, library, exams, shops, bank, clinic, borehole water and power cuts',
    'Phone: messages, timetable, portal, tasks, bank, CampusVault',
    'Football: playable 2-minute match with goalkeeper and defenders',
    'Coins, golden books, skins and 4-chapter story mode',
    'Male and female students, wardrobe, hairstyles and bags',
    'Sitting, resting and sleeping on beds and benches',
    'Cars that stop for people, traffic queues, hit and hospital system',
    'Smooth characters, smooth cars and rounded trees',
    'Drivable cars: buy, enter, drive, reverse, brake, steer, park, crash',
    'Music selection: Campus Chill, Afrobeat, Highlife, Hip-hop'
  ],
  inProgress: [
    'Realistic building details (buildings are still boxes with painted facades)',
    'Detailed hostel interiors (furniture is still simple)',
    'Smooth keke and bus models (they are still boxy)',
    'Mission categories (daily, weekly, academic, exploration) with progress bars: current tasks have a description, destination, deadline and reward, but no progress bar yet'
  ],
  upcoming: [
    'Doors that open and window glass with reflections',
    'Steering wheel and interior view while driving',
    'Fuel, car damage and repair costs',
    'Real campus event days and departmental clubs',
    'Save slots and settings screen'
  ],
  bugs: [
    'Parked-car parking bays are only marked on the ground; NPCs do not use them yet',
    'Static parked cars in the VIP lot and keke park can still be walked through',
    'Driving through the campus gate has not been tuned: the perimeter wall can feel tight',
    'Shadows are off on phones to keep the frame rate up',
    'No sound effects for engines or crashes yet'
  ]
};
export const progress = () => Math.round(STATUS.completed.length / (STATUS.completed.length + STATUS.inProgress.length + STATUS.upcoming.length) * 100);
