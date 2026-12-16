# Interact Web App

<img width="1118" height="570" alt="image" src="https://github.com/user-attachments/assets/e28374e8-4fba-4f75-8d0b-7bc2524b5638" />


This is a web app developed for Handley Interact that manages event assignment, statistics tracking, image galleries, attendance, etc.

# Documents

- [Plan document](https://docs.google.com/document/d/1xNgnj4VVsPmD6l7NP7qOFHzgQaGNSYlaP3isZKisvBY/edit?tab=t.wc9r3tof9rg#heading=h.lfb5r5p30pkk)
- [Design files](https://www.figma.com/design/ND37r7Qi7n8mm88WnGAew2/Interact-Website?node-id=4-12&t=HHh4fkdohQ68qXCm-0)

# Making changes

- `npm run build`
- `firebase deploy` (make sure you're logged in to the correct account that has access to this project)

# Problems
1. Paper signups based on who arrived first were generally unfair and chaotic. This web app assigns events based on preference, total spots, and other constraints (e.g., friends going together and overlapping event times).
2. Members didn't have a single place to see events with open spots, and they can now see those listed on the main page.
3. Members didn't have an easy way to see their statistics and more accurate hours. The website now tracks and displays these, including a leaderboard and event projections.
4. There wasn't an easy way for members to send the officers images taken at events. The website includes a place to upload them for the officers to access.

# Features & functionality
1. Event management - officers and the club sponsor can create meetings and events, including restrictions on signups (minimum event count, required events done last week, events not done last week, and maximum shifts), shift events, etc.
2. Attendance - the option to require users to enter their name on an officer's device to be able to sign up for events (can be disabled).
3. Signup - select and rank weekly events and choose friends you want to go with. Members can see the events they would get if the meeting were to end. This has the added benefit of allowing remote meetings (e.g., during snow days)
  1. The algorithm creates directed graphs of users for each event (edges represent friend constraints, nodes represent users, and weights represent preference ranks)
  2. It uses the ILP solver to first maximize the number of people selected (within the cardinality constraint for each event's total spots) and then minimize the total rank weight while requiring at least one friend (successor), if any, to also be selected.
  3. The algorithm prevents users from getting events that overlap, ensures users meet requirements, and favors members with no events until they get their first.
4. Statistics - the website can be used to track members' events and hours. This includes an officer and member leaderboard, event projections, and total club statistics.
5. Management - the club sponsor can manage many parts of the functionality, including the attendance requirement, officer users (additional privileges), events and meetings, member statistics, banned users, etc.

# Challenges
_Balancing event assignment:_ Every algorithm has drawbacks depending on what it optimizes for. For example, maximizing the percentage of users who get at least one event can lead to more people getting events but can disadvantage more dedicated members who enter more preferences. As a compromise, the algorithm currently minimizes the rank for each event individually and favors members with no events so they can get their first.

_Attendance:_ Allowing members to sign up remotely also has a side effect: it can lead to lower attendance if users leave before the meeting ends. Disabling attendance and manually opening/closing meetings during a brief window after the presentation mitigates this.

_Usage limits:_ The web app uses the free Firebase tier, and live connections for all users would easily exceed document read/write limits. This was fixed by adding more caching for data that didn't necessarily need to be up-to-date and by restructuring Firestore reduce reads and writes required.

# Future improvements
_IP address attendance:_ Adding the option to block signups from non-school IP addresses to limit the number of members who sign up without being at the meeting, even though it doesn't fully block them.

_Optimizing across all events at once:_ Rather than the current greedy approach, where each event is optimized individually, the solver could be used on all events at once for a more globally-optimal solution. This could still be based on the sum of ranks or some other cost function (e.g., member satisfaction as a function of their ranked preferences and assigned events).
