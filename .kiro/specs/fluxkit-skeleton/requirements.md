# Requirements Document

## Introduction

FluxKit Skeleton is a configuration-driven, modular web application template built on the FluxKit platform stack (Angular 17+, Node.js/Express, Three.js, Unity WebGL). Its purpose is to allow developers to spin up fully functional, themed websites from a single codebase through minimal configuration file changes and zero TypeScript source modifications for standard deployments.

The skeleton ships with two ready-to-use platform types:

1. **Learning Game Platform** — A Halloween-themed educational website where learners progress through courses by playing 3D games. Course content (titles, topics, summaries) is supplied via developer-managed text configuration files. The skeleton includes a predefined game format called "Antivirus Quest" and an extensible game format registry so future developers can add new game formats.

2. **Vehicle Design & Order Platform** — A website where authenticated users visually configure custom car or bike models in a real-time 3D viewer using drag-and-drop, then save their design and place a manufacturing order. Vehicle parts and style options are supplied via developer-managed configuration files.

Both platform types share a common authentication system, a common in-memory data store, and the same underlying module and engine infrastructure.

---

## Glossary

- **Skeleton_System**: The configuration-driven template mechanism that activates either platform type and all its features based on a root configuration file, without requiring changes to TypeScript source files.
- **Platform_Configuration**: The root developer-supplied configuration file that specifies the active platform type and global application settings.
- **Authentication_System**: The shared open-access login and session management subsystem used by all platform types. No registration form or password is required; any visitor who submits a non-empty name or email is immediately granted a session.
- **Learning_Platform**: The Halloween-themed educational game website platform type delivered by the skeleton.
- **Vehicle_Platform**: The vehicle design and manufacturing order website platform type delivered by the skeleton.
- **Course**: A developer-configured unit of educational content containing an ordered collection of topics, a course title, and a designated game format.
- **Course_Configuration**: A developer-supplied configuration file defining a course's title, ordered topic list, topic summaries, and game format identifier.
- **Topic**: A single unit of learning content within a Course, defined by a topic title and a topic summary string.
- **Level**: A playable game segment derived from one Topic, using the topic title as its level title and the topic summary as its content source.
- **Level_Details_Page**: The authenticated page that displays all Levels for a selected Course together with each level's completion and lock status.
- **Game_Format**: A self-contained, independently deployable gameplay module that accepts Course and Topic data as input and delivers an interactive educational experience, emitting a level-complete signal on success.
- **Game_Format_Registry**: The developer-editable registration file that maps game format identifier strings to their implementing Game_Format modules.
- **Game_Format_System**: The runtime dispatcher that reads the Game_Format_Registry, resolves the correct Game_Format module for a Course, and manages level lifecycle events.
- **Antivirus_Quest_Format**: The predefined Game_Format shipped with the skeleton, featuring first-person 3D zombie-shooter gameplay where the player collects ingredient keys to build an antivirus.
- **Level_Environment**: One of five predefined 3D scene configurations used by the Antivirus_Quest_Format, each with distinct lighting, surroundings, and zombie types.
- **Key**: An in-game collectible object within the Antivirus_Quest_Format representing one word from the topic summary; the total key count equals the word count of the topic summary.
- **Key_Puzzle**: A challenge presented to the player when reaching a box in the Antivirus_Quest_Format; solving it reveals the corresponding word and awards the Key.
- **Boss_Zombie**: A giant zombie enemy spawned behind the final door in each Antivirus_Quest_Format level; defeating it completes the level and awards the ingredient.
- **Vehicle_Configurator**: The interactive 3D vehicle design component within the Vehicle_Platform that integrates the Three_JS_Scene with drag-and-drop part assignment.
- **Vehicle_Parts_Configuration**: A developer-supplied configuration file specifying the vehicle type, its parts, and the style types and colors available for each part.
- **Designer**: An authenticated user of the Vehicle_Platform.
- **Player**: An authenticated user of the Learning_Platform.
- **In_Memory_DB**: The in-process data store implemented as JavaScript Maps, initialised as a singleton in `backend/src/config/db.ts`.
- **Repository_Layer**: The data-access layer (`backend/src/repositories/`) providing all read and write operations to the In_Memory_DB; no service or controller accesses the Maps directly.
- **Backend_API**: The Node.js/Express REST server exposing all endpoints under the `/api/v1/` prefix, returning JSON responses.
- **Three_JS_Scene**: The Three.js-powered 3D rendering component (`modules/engine/three-js-scene/`) used for the vehicle live preview and lightweight 3D UI elements.
- **Unity_WebGL_Build**: A Unity-exported WebGL game scene embedded by the `UnityBridgeComponent` (`modules/engine/unity-bridge/`) used for the Antivirus_Quest_Format gameplay.
- **Model_Cache_Service**: The singleton service in `core/services/` that caches loaded 3D model files to prevent duplicate network loads within a session.
- **Seed_Data_Module**: The module at `backend/src/config/seed.ts` that populates the In_Memory_DB with predefined development data at server startup.
- **Order_Repository**: The repository file managing Order records in the In_Memory_DB for the Vehicle_Platform.
- **Human_Zombie**: The humanoid zombie 3D model and audio set used in hospital room and bridge Level_Environments.
- **Spider_Zombie**: The arachnid zombie 3D model and audio set used in the house room Level_Environment.
- **Dog_Zombie**: The canine zombie 3D model and audio set used in the street Level_Environment.
- **Cat_Zombie**: The feline zombie 3D model and audio set used in the street Level_Environment.
- **Zackile_Zombie**: The unique creature zombie 3D model and audio set used in the forest Level_Environment.

---

## Requirements

### Requirement 1: Configuration-Driven Platform Selection

**User Story:** As a developer, I want to specify the active platform type in a single configuration file, so that the entire application activates the correct feature set without any TypeScript source modifications.

#### Acceptance Criteria

1. WHEN the application starts, THE Skeleton_System SHALL read the Platform_Configuration file and determine the active platform type from the `platformType` field before registering any routes or loading any platform modules.
2. WHEN the Platform_Configuration `platformType` field equals `"learning-game"`, THE Skeleton_System SHALL register all Learning_Platform routes and make all Learning_Platform components renderable, and SHALL NOT register any Vehicle_Platform routes, such that direct navigation to a Vehicle_Platform route URL renders the not-found view.
3. WHEN the Platform_Configuration `platformType` field equals `"vehicle-platform"`, THE Skeleton_System SHALL register all Vehicle_Platform routes and make all Vehicle_Platform components renderable, and SHALL NOT register any Learning_Platform routes, such that direct navigation to a Learning_Platform route URL renders the not-found view.
4. IF the Platform_Configuration file is absent or the `platformType` field is missing or empty, THEN THE Skeleton_System SHALL halt application initialisation before registering any routes, log an error message identifying the missing or empty `platformType` field, and render a startup failure indicator in place of the application UI.
5. IF the Platform_Configuration `platformType` value does not match any identifier in the Platform_Registry, THEN THE Skeleton_System SHALL halt application initialisation before registering any routes, log an error message that includes the unrecognised `platformType` value and all valid Platform_Registry identifiers, and render a startup failure indicator in place of the application UI.
6. WHERE a developer registers a new entry in the Platform_Registry without modifying existing Platform_Registry entries or the Skeleton_System bootstrap code, THE Skeleton_System SHALL recognise and activate the new platform type when its identifier is specified in the `platformType` field of the Platform_Configuration.
7. WHEN the application starts, THE Skeleton_System SHALL set the browser tab title to the value of the `siteName` field from the Platform_Configuration on every page of the active platform, where `siteName` is a string between 1 and 100 characters.
8. IF the Platform_Configuration `siteName` field is absent, empty, or exceeds 100 characters, THEN THE Skeleton_System SHALL halt application initialisation and log an error message indicating that `siteName` is required and must be between 1 and 100 characters.

---

### Requirement 2: User Authentication

**User Story:** As a visitor, I want to enter my name or email and immediately access the platform, so that I can start using platform features without any registration process.

#### Acceptance Criteria

1. THE Authentication_System SHALL provide a dedicated login page for both the Learning_Platform and the Vehicle_Platform that is accessible to unauthenticated visitors without a session token.
2. THE Authentication_System login page SHALL include a single text input field labelled "Name or Email" with no password field and no signup form.
3. WHEN a visitor submits the login form with a non-empty name or email value, THE Authentication_System SHALL find an existing user record matching that value in the In_Memory_DB or automatically create a new user record if none is found, then create a session token, store it server-side in the In_Memory_DB, return the token to the client, and redirect the visitor to the platform home page.
4. THE Authentication_System SHALL treat a session token as valid from the moment of creation until it is explicitly invalidated by sign-out, with no time-based expiry while the server process is running.
5. WHILE a user holds a session token that exists in the In_Memory_DB and has not been invalidated, THE Authentication_System SHALL grant that user access to all protected routes without redirection to the login page.
6. IF a request to a protected route arrives without a session token that exists in the In_Memory_DB, THEN THE Authentication_System SHALL redirect the request to the login page.
7. WHEN an authenticated user activates the signout control, THE Authentication_System SHALL invalidate the user's session token in the In_Memory_DB and redirect the user to the login page.
8. THE Authentication_System SHALL surface the signout control on every authenticated page of both platform types.

---

### Requirement 3: Learning Platform — Home Page

**User Story:** As an authenticated Player, I want to see all developer-configured courses displayed on the home page, so that I can choose a course to study.

#### Acceptance Criteria

1. WHEN an authenticated Player navigates to the Learning_Platform home page, THE Learning_Platform SHALL display each Course defined in the Course_Configuration as a distinct, focusable, and activatable course panel.
2. THE Learning_Platform home page SHALL apply a Halloween visual theme — including dark background surfaces, Halloween-appropriate typography, and at least one seasonal decorative element — to all visible UI areas, such that no visible UI area renders without the Halloween theme applied.
3. THE Learning_Platform home page SHALL render course panels in a responsive grid layout with 1 column for viewport widths below 576px, 2 columns for viewport widths from 576px to 767px, and 3 columns for viewport widths of 768px and above.
4. THE Learning_Platform home page SHALL display the course title on each course panel, as defined in the corresponding Course_Configuration.
5. WHEN a Player clicks, taps, or presses Enter while a course panel has keyboard focus, THE Learning_Platform SHALL navigate to the Level_Details_Page for that course.
6. IF a Course_Configuration entry is missing a required field (course identifier or course title) or contains a value that cannot be parsed, THEN THE Learning_Platform SHALL exclude that course from the home page and log an error message to the browser console identifying the affected Course_Configuration entry and the specific field that failed validation.
7. IF the Course_Configuration contains zero valid course entries, THEN THE Learning_Platform home page SHALL display a message indicating that no courses are currently available.
8. IF an unauthenticated user navigates to the Learning_Platform home page, THEN THE Learning_Platform SHALL redirect the user to the login page without displaying any course content.

---

### Requirement 4: Learning Platform — Course and Level Configuration

**User Story:** As a developer, I want to define courses using text configuration files, so that I can supply educational content and choose a game format without writing or modifying TypeScript code.

#### Acceptance Criteria

1. THE Course_Configuration SHALL be a JSON file containing the following required fields: `courseTitle` (non-empty string of at most 200 characters), `topics` (non-empty ordered array of 1 to 100 objects each containing a non-empty `topicTitle` string of at most 200 characters and a `topicSummary` string of at most 2000 characters), and `gameFormat` (non-empty string matching a registered Game_Format identifier).
2. THE Learning_Platform SHALL derive one Level from each entry in the `topics` array of a Course_Configuration, preserving the array order as the level sequence.
3. THE Learning_Platform SHALL use the `topicTitle` value from each topic entry as the display title for the corresponding Level.
4. WHEN a Level is initialised, THE Learning_Platform SHALL pass the `topicSummary` value from the corresponding topic entry to the Game_Format_System.
5. WHEN a Course_Configuration specifies a `gameFormat` value that matches a registered Game_Format identifier, THE Game_Format_System SHALL use that Game_Format for all Levels within that Course.
6. IF a Course_Configuration specifies a `gameFormat` value that does not match any registered Game_Format identifier, THEN THE Learning_Platform SHALL exclude that Course from the home page at startup and log an error message listing the valid Game_Format identifiers.
7. THE Learning_Platform SHALL allow multiple Courses to reference the same `gameFormat` identifier in their respective Course_Configuration files.
8. THE Learning_Platform SHALL allow multiple Courses to reference different `gameFormat` identifiers in their respective Course_Configuration files.
9. WHEN a developer adds a new Course_Configuration JSON file to the courses configuration directory and restarts the server, THE Learning_Platform SHALL include the new Course on the home page without any other source code changes.
10. THE Learning_Platform SHALL read all Course_Configuration JSON files from the courses configuration directory at server startup, where the directory path is specified via an environment variable.
11. IF a Course_Configuration file in the courses configuration directory contains invalid JSON syntax or is missing any required field (`courseTitle`, `topics`, or `gameFormat`), THEN THE Learning_Platform SHALL exclude that Course from the home page at startup and log an error message identifying the file name and the specific field or syntax error.

---

### Requirement 5: Learning Platform — Level Progress and Navigation

**User Story:** As a Player, I want to see my progress through the levels of a course and select levels according to my completion status, so that I can continue from where I stopped.

#### Acceptance Criteria

1. WHEN an authenticated Player navigates to the Level_Details_Page for a Course, THE Learning_Platform SHALL display all Levels for that Course in ascending level-index order, showing each level's title and one of three statuses: locked, available, or completed.
2. WHEN an authenticated Player navigates to the Level_Details_Page for a Course, IF no CourseProgress record exists in the In_Memory_DB for that Player-Course pair, THEN THE Learning_Platform SHALL create a CourseProgress record for that Player-Course pair with the first Level marked as available.
3. WHEN the Game_Format_System emits a level-completion signal for a Level, THE Learning_Platform SHALL mark that Level as completed in the In_Memory_DB under the Player's CourseProgress record.
4. WHEN the Game_Format_System emits a level-completion signal for a Level, IF that Level is not the last Level in its Course, THEN THE Learning_Platform SHALL mark the immediately following Level as available in the In_Memory_DB under the Player's CourseProgress record.
5. WHILE a Level is in the locked status for a Player, THE Learning_Platform SHALL disable the activation control for that Level and display a locked indicator on the level entry.
6. WHEN a Player activates a Level in available or completed status, THE Learning_Platform SHALL launch the Game_Format_System for that Level, passing the topic title, topic summary, and level index.
7. WHEN the Game_Format_System emits a level-completion signal for a Level, IF that Level is the last Level in its Course, THEN THE Learning_Platform SHALL mark that Course as complete in the In_Memory_DB under the Player's CourseProgress record and display a course-completion indicator on the Level_Details_Page.
8. THE Learning_Platform SHALL retrieve and display Level completion status from the In_Memory_DB so that progress is consistent across browser sessions for the duration of the same server run.
9. IF the Game_Format_System fails to launch for a Level, THEN THE Learning_Platform SHALL display an error message indicating the Level could not be started and return the Player to the Level_Details_Page without modifying the Player's CourseProgress record.

---

### Requirement 6: Game Format System

**User Story:** As a developer, I want a pluggable game format registry, so that new game formats can be added and activated without modifying existing game format implementations or the core Learning_Platform code.

#### Acceptance Criteria

1. THE Game_Format_System SHALL define a `GameFormat` TypeScript interface specifying the contract a Game_Format module must satisfy, including an `initialize` method that accepts a topic title string, a topic summary string, and a zero-based integer level index, and returns void; and a `levelComplete$` Observable that emits exactly once when the player completes the level.
2. THE Game_Format_Registry SHALL be a developer-editable configuration that maps non-empty string identifiers to Game_Format module references.
3. WHEN a new Game_Format module is added to the Game_Format_Registry with a unique identifier, THE Learning_Platform SHALL make that format available for Course_Configuration without modifying any existing Game_Format module, the Game_Format_System, or the Learning_Platform feature component.
4. WHEN the Game_Format_System initialises a Level, THE Game_Format_System SHALL invoke the `initialize` method of the Game_Format module resolved from the Level's configured format identifier, passing the Level's topic title, topic summary, and zero-based level index.
5. WHEN the active Game_Format module emits on its `levelComplete$` Observable, THE Game_Format_System SHALL update the Player's Level completion state in the In_Memory_DB via the Repository_Layer and navigate back to the Level_Details_Page.
6. IF the Game_Format_System receives a `levelComplete$` emission from a Game_Format module that is not the currently active module for the current Level, THEN THE Game_Format_System SHALL log a warning and take no state-change action.
7. IF a Game_Format identifier in the Game_Format_Registry duplicates an existing registered identifier, THEN THE Game_Format_System SHALL throw a startup error indicating the conflicting identifier and prevent the application from initializing.
8. IF the resolved Game_Format module's `initialize` method throws an error, THEN THE Game_Format_System SHALL display an error message indicating initialization failure and navigate back to the Level_Details_Page without updating the Player's Level completion state.
9. IF the Repository_Layer returns an error when updating Level completion state following a `levelComplete$` emission, THEN THE Game_Format_System SHALL display an error message indicating the save failure and not navigate away from the current page.

---

### Requirement 7: Antivirus Quest — Game Story and Level Structure

**User Story:** As a Player, I want to experience a coherent game narrative across all Levels, so that the gameplay context reinforces the educational content.

#### Acceptance Criteria

1. WHEN a Player launches any Level in a Course for the first time, THE Antivirus_Quest_Format SHALL display the overarching game story introduction stating that a virus has turned people into zombies and the Player must collect one ingredient per Level to prepare an antivirus that will end the outbreak.
2. THE Antivirus_Quest_Format SHALL frame each Level as the collection of one ingredient, so that completing all Levels in a Course means all ingredients have been gathered and the antivirus is complete.
3. WHEN the Player defeats the Boss_Zombie, THE Antivirus_Quest_Format SHALL display a level-completion summary screen showing the collected ingredient name and the topic summary content for that Level.
4. WHEN a Level initializes, THE Antivirus_Quest_Format SHALL generate one Key for each whitespace-delimited word in that Level's topic summary string, with a minimum of 1 Key and a maximum of 50 Keys per Level.
5. WHEN a Level initializes, THE Antivirus_Quest_Format SHALL place each Key inside a separate box at a distinct position within the Level_Environment's navigable play space, ensuring no two boxes occupy the same position.
6. WHEN the Player's character makes contact with a box, THE Antivirus_Quest_Format SHALL present the Key_Puzzle associated with that box.
7. WHEN the Player successfully completes a Key_Puzzle, THE Antivirus_Quest_Format SHALL add the corresponding Key to the Player's inventory and reveal the word associated with that Key.
8. IF the Player fails to complete a Key_Puzzle, THEN THE Antivirus_Quest_Format SHALL dismiss the Key_Puzzle, leave the Key uncollected in its box, and allow the Player to reattempt by returning to the same box.
9. WHEN the Player collects all Keys for a Level, THE Antivirus_Quest_Format SHALL make the final door visible and prompt the Player to arrange the collected Keys in the correct order.
10. WHEN the Player submits a Key arrangement that matches the word sequence of the topic summary, THE Antivirus_Quest_Format SHALL open the final door and reveal the Boss_Zombie encounter area.
11. IF the Player submits a Key arrangement that does not match the topic summary word sequence, THEN THE Antivirus_Quest_Format SHALL display an error indication, preserve the Player's current Key inventory and health, and allow the Player to rearrange and resubmit with no limit on the number of attempts.
12. WHEN the Player defeats the Boss_Zombie, THE Antivirus_Quest_Format SHALL emit on its `levelComplete$` Observable and display the level-completion screen.

---

### Requirement 8: Antivirus Quest — Combat and Player Movement

**User Story:** As a Player, I want to move through the game environment and shoot zombies blocking my path, so that I can progress toward the objectives.

#### Acceptance Criteria

1. WHILE a gameplay session is active, THE Antivirus_Quest_Format SHALL present a first-person 3D perspective with the Player's equipped firearm model visible within the Player's viewport.
2. WHILE a gameplay session is active, THE Antivirus_Quest_Format SHALL respond to W/A/S/D or arrow key input by moving the Player forward, backward, left, and right respectively within the game world.
3. WHILE a gameplay session is active, THE Antivirus_Quest_Format SHALL rotate the camera view in the direction of mouse or pointer movement input, with horizontal rotation unrestricted and vertical rotation clamped between −90 degrees and +90 degrees from the horizon.
4. WHEN the Player fires the firearm and the shot trajectory intersects a zombie character within the firearm type's configured maximum effective range, THE Antivirus_Quest_Format SHALL reduce that zombie's health by the firearm's configured damage value and play a hit reaction animation on the zombie model.
5. WHEN a zombie's health value reaches zero, THE Antivirus_Quest_Format SHALL immediately remove the zombie's collision volume from the scene, play the zombie-type's death animation and death sound effect concurrently, and remove the zombie's visible model from the scene once the death animation has completed.
6. WHILE one or more zombies with active collision volumes are present on the designated pathway to the next navigable objective, THE Antivirus_Quest_Format SHALL block player movement past that pathway segment.
7. WHEN the Player fires the firearm, THE Antivirus_Quest_Format SHALL play the firearm's configured discharge sound effect.
8. WHEN a zombie character's attack animation intersects the Player's collision bounds, THE Antivirus_Quest_Format SHALL reduce the Player's health by the attacking zombie type's configured damage value and display the updated health value in the HUD.
9. IF the Player's health reaches zero during a Level, THEN THE Antivirus_Quest_Format SHALL pause gameplay and display a game-over screen with an option to restart the current Level from the beginning.
10. THE Antivirus_Quest_Format SHALL render all gameplay within a Unity_WebGL_Build embedded by the UnityBridgeComponent and, WHEN the Player clears the final pathway segment of a Level, SHALL dispatch an OnLevelComplete message to the Angular shell via the Unity-to-Angular messaging protocol.
11. WHEN the Player selects restart from the game-over screen, THE Antivirus_Quest_Format SHALL reload the current Level with the Player's health restored to its maximum configured value, the Player repositioned at the Level's designated start position, and all zombies respawned at their initial positions.
12. WHEN the Player fires the firearm, THE Antivirus_Quest_Format SHALL enforce a minimum interval between successive shots equal to the firearm type's configured fire rate, discarding any fire inputs received before that interval has elapsed.

---

### Requirement 9: Antivirus Quest — Level Environments

**User Story:** As a Player, I want each level to take place in a distinct and atmospheric environment, so that the game remains visually varied and immersive across levels.

#### Acceptance Criteria

1. THE Antivirus_Quest_Format SHALL cycle through five Level_Environment configurations in repeating sequence order — abandoned hospital room (index 0), abandoned house room (index 1), abandoned street (index 2), abandoned forest (index 3), abandoned bridge (index 4) — assigning the environment at position `(levelIndex modulo 5)` to each Level.
2. THE Antivirus_Quest_Format SHALL apply to the abandoned hospital room Level_Environment a blinking light effect in which the primary light source alternates between full illumination and an unlit state at irregular intervals, with no single continuous illuminated or unlit period lasting longer than 2 seconds.
3. THE Antivirus_Quest_Format SHALL apply to the abandoned house room Level_Environment a reduced ambient lighting level such that environmental objects and surfaces located more than 5 metres from the Player are not fully distinguishable.
4. THE Antivirus_Quest_Format SHALL spawn Human_Zombie characters in the abandoned hospital room Level_Environment.
5. THE Antivirus_Quest_Format SHALL spawn Spider_Zombie characters in the abandoned house room Level_Environment.
6. THE Antivirus_Quest_Format SHALL spawn Dog_Zombie characters and Cat_Zombie characters in the abandoned street Level_Environment.
7. THE Antivirus_Quest_Format SHALL spawn Zackile_Zombie characters in the abandoned forest Level_Environment.
8. THE Antivirus_Quest_Format SHALL spawn Human_Zombie characters in the abandoned bridge Level_Environment.
9. THE Antivirus_Quest_Format SHALL provide a 3D model for each zombie character type (Human_Zombie, Spider_Zombie, Dog_Zombie, Cat_Zombie, Zackile_Zombie) that is visually distinct from all other zombie types and whose body shape, proportions, and surface textures correspond to the named character concept of that type.
10. WHILE a Level is active, THE Antivirus_Quest_Format SHALL play the ambient sound loop designated for the current Level_Environment continuously without audible silence between loop repetitions, stopping playback within 1 second of the Level ending.
11. WHEN a zombie detects the Player, attacks, or dies, THE Antivirus_Quest_Format SHALL play the vocalisation sound effect designated for that zombie's type for the triggering event, with no more than one vocalisation sound effect per zombie instance playing at any given time and a minimum interval of 1 second between consecutive vocalisation triggers of the same event type from the same zombie instance.
12. IF the ambient sound file for the current Level_Environment fails to load, THE Antivirus_Quest_Format SHALL continue Level gameplay without ambient sound, without displaying an error message to the Player.

---

### Requirement 10: Vehicle Platform — Home Page and Layout

**User Story:** As an authenticated Designer, I want to see the 3D vehicle preview and the parts configuration panel side by side on the home page, so that I can design a vehicle visually.

#### Acceptance Criteria

1. WHEN an authenticated Designer navigates to the Vehicle_Platform home page, THE Vehicle_Platform SHALL display a two-panel layout with the Three_JS_Scene 3D vehicle preview on the left and the vehicle parts panel on the right.
2. IF the Designer's viewport width is less than 992px, THEN THE Vehicle_Platform home page SHALL stack the parts panel below the 3D preview panel, with the 3D preview panel appearing first.
3. WHEN the Vehicle_Platform home page finishes loading, THE Three_JS_Scene SHALL render the 3D model of the configured vehicle type using the model file's built-in default materials and colors, with no user-applied customization overrides.
4. WHEN the Vehicle_Platform application starts, THE Vehicle_Platform SHALL load the vehicle type and all part definitions from the Vehicle_Parts_Configuration without requiring TypeScript source code changes to add or modify vehicle types or parts.
5. WHEN the Vehicle_Parts_Configuration is updated and the server is restarted, THE Vehicle_Platform SHALL load and display the updated vehicle type and part definitions on the next page load without any TypeScript source code changes.
6. THE Vehicle_Platform SHALL display the signout control on every authenticated page, including the home page.
7. IF an unauthenticated user navigates to any Vehicle_Platform page, THEN THE Vehicle_Platform SHALL redirect the user to the authentication page.
8. WHILE the Three_JS_Scene is loading the vehicle 3D model on the home page, THE Vehicle_Platform SHALL display a loading indicator in place of the 3D preview panel.

---

### Requirement 11: Vehicle Platform — Parts Panel Configuration

**User Story:** As a developer, I want to define the vehicle type, parts, style types, and color options in a configuration file, so that the same codebase can serve both car and bike design websites.

#### Acceptance Criteria

1. THE Vehicle_Parts_Configuration SHALL be a JSON-formatted file accepting the following fields: `vehicleType` (string, value must be exactly `"car"` or `"bike"`); and `parts` (ordered array of 1 to 20 objects, each containing `partName` (string, 1 to 50 characters), and `styleTypes` (array of 1 to 20 objects, each containing `styleId` (string, 1 to 50 characters, unique within its parent part's `styleTypes` array), `styleName` (string, 1 to 50 characters), and `colors` (array of 1 to 20 strings, each a 7-character hex color string in `#RRGGBB` format))).
2. THE Vehicle_Platform parts panel SHALL render one selectable style item per `styleType` entry within each part section, permitting at most one selected style type per part at any time.
3. THE Vehicle_Platform parts panel SHALL display, for each style type, one selectable color swatch per entry in its `colors` array alongside the `styleName` label, permitting at most one selected color per style type at any time.
4. WHEN a developer adds a new part entry to the Vehicle_Parts_Configuration and restarts the server, THE Vehicle_Platform SHALL display the new part section in the parts panel without requiring source code changes.
5. WHEN a developer adds a new style type or color to an existing part entry in the Vehicle_Parts_Configuration and restarts the server, THE Vehicle_Platform SHALL display the new style type or color option in the parts panel without requiring source code changes.
6. IF the Vehicle_Parts_Configuration file is absent, contains invalid JSON, is missing any required field, contains a `vehicleType` value other than `"car"` or `"bike"`, contains an empty `parts`, `styleTypes`, or `colors` array, contains a `colors` entry that does not match the `#RRGGBB` 7-character hex format, or contains a duplicate `styleId` within any single part's `styleTypes` array, THEN THE Vehicle_Platform SHALL log an error message identifying the specific invalid field or condition and halt application initialisation.
7. WHEN the Vehicle_Platform parts panel first renders, THE Vehicle_Platform SHALL pre-select the first `styleType` of each part as its active style selection and pre-select the first entry in that style type's `colors` array as its active color selection.

---

### Requirement 12: Vehicle Platform — Drag-and-Drop 3D Design

**User Story:** As a Designer, I want to drag part style options from the panel onto the 3D vehicle model, so that I can customise the vehicle's appearance interactively.

#### Acceptance Criteria

1. WHEN a Designer initiates a drag operation on a style type item in the parts panel, THE Vehicle_Configurator SHALL display a persistent, visually distinct highlight indicator on each valid drop zone on the Three_JS_Scene vehicle model that corresponds to that part type, visually distinguishable from non-highlighted zones.
2. WHEN a Designer drops a dragged style type onto the corresponding drop zone on the Three_JS_Scene vehicle model, THE Vehicle_Configurator SHALL update the 3D model mesh or material for that part to reflect the dropped style type within 100 milliseconds of the drop event.
3. IF a style type has been applied to the vehicle model, WHEN a Designer selects a color swatch for that style type, THE Vehicle_Configurator SHALL update the material color of that part's mesh on the Three_JS_Scene within 100 milliseconds of the selection event without requiring a re-drag.
4. WHEN a Designer clicks and drags on the 3D preview area, THE Vehicle_Configurator SHALL rotate the Three_JS_Scene camera around the vehicle model across a full 360-degree horizontal axis using Three.js OrbitControls.
5. WHEN a Designer activates the dedicated reset button, THE Vehicle_Configurator SHALL restore all vehicle parts to their factory-default style configuration as established at session initialisation and update the Three_JS_Scene to reflect the reset state within 200 milliseconds.
6. WHILE a drag operation is in progress over an invalid drop target on the Three_JS_Scene, THE Vehicle_Configurator SHALL display a visually distinct rejection indicator on the invalid drop target that is visually differentiated from both the neutral state and the valid drop zone highlight indicator.
7. IF a drag operation is released before reaching a valid drop zone, THEN THE Vehicle_Configurator SHALL revert the Three_JS_Scene vehicle model to the style state it held before the drag operation began and remove all drop zone highlight indicators.
8. IF a style type has not yet been applied to the vehicle model, WHEN a Designer selects a color swatch for that style type, THE Vehicle_Configurator SHALL retain the selected color as the pending color for that style type so that it is applied on the next successful drop of that style type onto its corresponding drop zone.

---

### Requirement 13: Vehicle Platform — Save Design and Place Order

**User Story:** As a Designer, I want to save my vehicle design and place a manufacturing order, so that the manufacturing team can build my custom vehicle.

#### Acceptance Criteria

1. WHEN a Designer activates the save button, THE Vehicle_Configurator SHALL persist the current vehicle design — containing the applied style type and selected color for each part — to the In_Memory_DB associated with the authenticated Designer's user record, overwriting any previously saved design for that user, and display a save confirmation indicator to the Designer.
2. WHEN a Designer activates the place order button, THE Vehicle_Configurator SHALL create an Order record in the In_Memory_DB containing the vehicle design snapshot, the authenticated Designer's user identifier, and an ISO 8601 timestamp.
3. IF the authenticated Designer has a saved design stored in the In_Memory_DB for their user record, THEN THE Vehicle_Configurator SHALL enable the place order button.
4. WHEN an Order is successfully created, THE Vehicle_Platform SHALL display a confirmation message to the Designer containing the unique Order identifier.
5. THE Order_Repository SHALL expose a `findAll` method that returns all Order records from the In_Memory_DB so that manufacturing team tooling can retrieve the full order list via a backend API endpoint.
6. WHILE the authenticated Designer has at least one Order record in the In_Memory_DB, WHEN the Designer activates the save button, THE Vehicle_Platform SHALL update the saved design in the In_Memory_DB without creating a new Order record.
7. IF the authenticated Designer does not have a saved design stored in the In_Memory_DB for their user record, THEN THE Vehicle_Configurator SHALL disable the place order button and display a tooltip indicating that the design must be saved before placing an order.
8. IF the In_Memory_DB write operation fails during design save, THEN THE Vehicle_Configurator SHALL display an error message indicating the save failed, and the previously saved design for that user record SHALL remain unchanged in the In_Memory_DB.
9. IF the In_Memory_DB write operation fails during Order creation, THEN THE Vehicle_Configurator SHALL display an error message indicating the order could not be placed, and no Order record SHALL be created in the In_Memory_DB.

---

### Requirement 14: In-Memory Data Storage

**User Story:** As a developer, I want all application data stored in a zero-configuration in-memory store, so that the skeleton application runs without any external database dependencies.

#### Acceptance Criteria

1. THE In_Memory_DB SHALL maintain separate `Map<string, T>` collections for the following entities: `users`, `sessions`, `learnerProgress`, `vehicleDesigns`, and `orders`.
2. THE Repository_Layer SHALL be the sole access point for all reads and writes to the In_Memory_DB; no service, controller, or other module SHALL import the `db` object directly.
3. WHEN the backend server starts, THE Seed_Data_Module SHALL populate the In_Memory_DB with at least one record in each of the following collections: `users`, `learnerProgress`, and `vehicleDesigns`, where each seeded record includes a unique `id` field generated by `crypto.randomUUID()`.
4. IF a repository `findById` or `update` operation is called with an entity identifier that does not exist in the In_Memory_DB, THEN THE Repository_Layer SHALL return `undefined` without throwing an unhandled exception.
5. THE Repository_Layer SHALL generate all new entity identifiers using `crypto.randomUUID()` from the Node.js built-in `crypto` module.
6. THE In_Memory_DB data store SHALL not persist across backend server restarts; this is an expected and designed behaviour at the skeleton stage.
7. THE Repository_Layer SHALL provide a TypeScript interface named `[Entity]Repository` (e.g., `UserRepository`) for each entity, declaring at minimum `findAll`, `findById`, `create`, `update`, and `delete` method signatures; services and controllers SHALL reference these interface types as their repository dependencies, not the concrete in-memory implementations.
8. IF a repository `delete` operation is called with an entity identifier that does not exist in the In_Memory_DB, THEN THE Repository_Layer SHALL return `false` without throwing an unhandled exception.

---

### Requirement 15: Backend API Structure

**User Story:** As a developer, I want a consistent, versioned REST API, so that the Angular frontend can communicate with the backend for all data operations via a predictable contract.

#### Acceptance Criteria

1. THE Backend_API SHALL expose all endpoints under the `/api/v1/` URL prefix.
2. THE Backend_API SHALL return all responses as JSON objects with a `data` key on successful responses and an `error` object containing `code` and `message` keys on error responses.
3. THE Backend_API SHALL implement the following endpoint groups, where endpoints marked as `[protected]` require a valid session token: user registration — `POST /api/v1/auth/register` [public]; user login — `POST /api/v1/auth/login` [public]; user logout — `POST /api/v1/auth/logout` [protected]; learner progress retrieval — `GET /api/v1/progress/:courseId` [protected]; learner progress update — `PATCH /api/v1/progress/:courseId/levels/:levelIndex` [protected]; vehicle design retrieval — `GET /api/v1/designs` [protected]; vehicle design save — `PUT /api/v1/designs/:id` [protected]; order creation — `POST /api/v1/orders` [protected]; order list retrieval — `GET /api/v1/orders` [protected].
4. WHEN a request arrives at a protected endpoint and the request header does not contain a valid session token, THEN THE Backend_API SHALL return a 401 Unauthorized response with an `error.code` of `"UNAUTHENTICATED"`.
5. WHEN a request body fails field-level validation on any endpoint, THEN THE Backend_API SHALL return a 400 Bad Request response with an `error.code` of `"VALIDATION_ERROR"` and an `error.message` identifying the specific field name and the reason for rejection.
6. THE Backend_API error middleware SHALL catch all unhandled errors thrown by controllers and services, log them server-side, and return a 500 Internal Server Error response with an `error.code` of `"INTERNAL_ERROR"` and an `error.message` that does not include stack traces, file paths, or internal implementation details.
7. THE Backend_API SHALL apply CORS middleware configured from an environment variable (`ALLOWED_ORIGINS`) so that allowed origins are not hardcoded in source files.
8. IF a request body cannot be parsed as valid JSON on any endpoint that expects a JSON request body, THEN THE Backend_API SHALL return a 400 Bad Request response with an `error.code` of `"INVALID_REQUEST"` and an `error.message` indicating the request body is malformed.
9. IF the `ALLOWED_ORIGINS` environment variable is not set or is empty at server startup, THEN THE Backend_API SHALL reject all cross-origin requests by returning a CORS error response indicating the request origin is not permitted.

---

### Requirement 16: 3D Asset and Model Extensibility

**User Story:** As a developer, I want to reference custom 3D model files in configuration, so that I can replace default models or add new ones without modifying TypeScript source files.

#### Acceptance Criteria

1. THE Skeleton_System SHALL resolve all 3D model file paths relative to a base directory specified in the environment configuration (`MODEL_BASE_URL`), not hardcoded in TypeScript source files.
2. WHEN the Three_JS_Scene receives a model filename referencing a `.glb` or `.gltf` file via Platform_Configuration or Vehicle_Parts_Configuration, THE Three_JS_Scene SHALL resolve the full model URL by concatenating `MODEL_BASE_URL` with that filename and load the model for display.
3. THE Model_Cache_Service SHALL cache each loaded 3D model in memory by its resolved URL so that the same model file is not fetched more than once per browser session.
4. WHEN a Three_JS_Scene component is destroyed, THE Three_JS_Scene SHALL dispose of all Three.js geometries, materials, and textures associated with that scene instance to prevent memory leaks.
5. THE Three_JS_Scene canvas element SHALL carry a `role="img"` attribute and an `aria-label` attribute whose value is a non-empty string that names the 3D scene and identifies the type of content it displays, to satisfy WCAG 2.1 accessibility requirements for non-text content.
6. THE Unity_WebGL_Build embed area SHALL contain a text element that is hidden from visual display but accessible to screen readers, whose content is a non-empty string that names the game scene and describes its learning objective, to satisfy WCAG 2.1 accessibility requirements.
7. IF `MODEL_BASE_URL` is absent or empty in the environment configuration at application startup, THEN THE Skeleton_System SHALL halt startup and emit an error indicating that `MODEL_BASE_URL` is required before any 3D scene can be loaded.
8. IF a 3D model file is not found at the resolved URL or fails to load within 15 seconds of the load attempt being initiated, THEN THE Three_JS_Scene SHALL remove the loading indicator, display an error message in the model viewport, and emit a load error event carrying the resolved URL.

---

### Requirement 17: Extensibility for Future Developers

**User Story:** As a future developer, I want clear extension points for new platform types, game formats, and 3D models, so that I can build new website types from the skeleton without modifying existing feature code.

#### Acceptance Criteria

1. THE Game_Format_System SHALL document the `GameFormat` interface contract in a dedicated developer guide file within the `docs/` directory, covering all required interface methods and properties with their expected inputs and return types, the registration procedure for the Game_Format_Registry, and a complete example implementation.
2. WHEN a future developer adds a new Game_Format module satisfying the `GameFormat` interface and registers it in the Game_Format_Registry with a unique string identifier between 1 and 50 characters containing only alphanumeric characters and hyphens, THE Learning_Platform SHALL treat that identifier as a valid `gameFormat` value in Course_Configuration files and activate the corresponding Game_Format module when a course specifying that format is started, without any changes to the Antivirus_Quest_Format module or the Game_Format_System core.
3. WHEN a future developer adds a new platform type module, registers it in the platform registry with a unique `platformType` string between 1 and 50 characters containing only alphanumeric characters and hyphens, and sets that `platformType` value in the Platform_Configuration, THE Skeleton_System SHALL initialize and render that platform type without changes to the Learning_Platform, Vehicle_Platform, or Authentication_System modules.
4. THE Skeleton_System developer documentation SHALL describe the structure of the Platform_Configuration, Course_Configuration, and Vehicle_Parts_Configuration schemas with the name, type, allowed values, and a usage example for each field, covering all fields required to configure and launch any supported platform type.
5. WHEN a developer updates model references in the Platform_Configuration to point to replacement `.glb` or `.gltf` files located in the configured model base directory, THE Skeleton_System SHALL load and render those replacement models without any TypeScript source changes.
6. IF a new Game_Format module is registered in the Game_Format_Registry with an identifier that already exists in the registry, THEN THE Game_Format_System SHALL reject the registration and emit an error message indicating the duplicate identifier, leaving the existing registry entry unchanged.
7. IF a model reference in the Platform_Configuration points to a file that does not exist in the configured model base directory or is not a valid `.glb` or `.gltf` file, THEN THE Skeleton_System SHALL display an error message indicating the missing or invalid model reference and fall back to the default placeholder model for that slot.
