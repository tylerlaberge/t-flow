# Trust, the key, the settings and starting

Which scenario covers each test of these files. Each row of a test's table counts as a test. A test that
several scenarios cover has a row for each. `npm run parity` checks that nothing here is missing or
misspelled.

## e2e/test/api/trust.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a repository T-Flow has never worked in > is not trusted, and start says that the app asks | server/developers/trust/until-the-human-trusts-it | T-Flow starts there, and says that the app asks |
| a repository T-Flow has never worked in > can be looked at: its flows, its settings, the models and the page | server/developers/trust/until-the-human-trusts-it | The human can look at all that there is |
| a repository T-Flow has never worked in > takes no work: nothing is made for it, and no agent starts | server/developers/trust/until-the-human-trusts-it | It takes no work, and makes nothing for it |
| a repository T-Flow has never worked in > takes no file either | server/developers/trust/until-the-human-trusts-it | It takes no file either |
| what the repository brings > is told as nothing when it brings nothing | server/developers/trust/what-a-repository-brings | Of a repository that brings nothing it says just that, and where agents will work |
| what the repository brings > is each hook, with its event and its command | server/developers/trust/what-a-repository-brings | Each hook comes with its event and its command |
| what the repository brings > is each MCP server, with its command and what it is given, or its address | server/developers/trust/what-a-repository-brings | Each MCP server comes with its command and what that is given, or with its address |
| what the repository brings > is what else it sets of Claude Code, by name: some of that runs commands too | server/developers/trust/what-a-repository-brings | What else it sets of Claude Code comes by name, since some of that runs commands too |
| what the repository brings > names a file that cannot be parsed, and still tells of the others | server/developers/trust/files-that-are-hard-to-read | A file is named, with why it could not be read: JSON that breaks off |
|  | server/developers/trust/files-that-are-hard-to-read | The others are told of all the same |
| what the repository brings > names a file that is no file, and does not wait for it | server/developers/trust/files-that-are-hard-to-read | One that never ends is not waited for |
| what the repository brings > is told as committed too, since that is what an agent’s worktree has | server/developers/trust/what-a-repository-brings | What is in the last commit alone is told |
| what the repository brings > is read again each time it is asked for, until the repository is trusted | server/developers/trust/what-a-repository-brings | The files are read anew each time that the human is asked |
| once the human trusts the repository > what was refused works | server/developers/trust/trusting-a-repository | What was refused can be done |
|  | server/developers/trust/trusting-a-repository | They are asked no more, and told no more of what it brings |
| once the human trusts the repository > the app is told, wherever it is open | server/developers/trust/trusting-a-repository | The app is told, wherever it is open |
| once the human trusts the repository > it stays trusted after a restart and after a crash, and start says no more of it | server/developers/trust/trusting-a-repository | Not after a restart |
|  | server/developers/trust/trusting-a-repository | Not after a crash |
| once the human trusts the repository > it is not asked again when what it brings has changed | server/developers/trust/trusting-a-repository | Not when the repository brings something else by now |
| once the human trusts the repository > saying so again changes nothing | server/developers/trust/trusting-a-repository | To say so again changes nothing |
| trust in one repository > is not trust in a clone of it | server/developers/trust/trusting-a-repository | A clone of it is not trusted, though every file of the folder was committed |
| trust in one repository > is not trust in a copy of its folder, git’s own included | server/developers/trust/trusting-a-repository | A copy of its folder is not trusted, though git's own folder is in it |
| trust in one repository > is trust in every worktree of it | server/developers/trust/trusting-a-repository | Another worktree of it is trusted |
| trust in one repository > is given only with the key: an agent cannot give it with a plain request | server/developers/trust/trusting-a-repository | It takes the key, so no agent can say so with a plain request |
| a repository that is not trusted, on a board with one that is > is asked about alone: nothing starts in it, and the other takes work as before | server/developers/trust/beside-other-repositories | Nothing starts in it |
|  | server/developers/trust/beside-other-repositories | The other takes work as before |
| a repository that is not trusted, on a board with one that is > has its work shown as it was left, which holds no place and waits on nobody | server/developers/trust/beside-other-repositories | Its work is shown as it was left, holds no place and waits for nobody |
| a repository that is not trusted, on a board with one that is > has none of its work changed or taken up, while that of the other is, at each start | server/developers/trust/beside-other-repositories | At a restart only the work of the other is taken up |
|  | server/developers/trust/beside-other-repositories | The human cannot change its work, after a restart either |
| a repository that is not trusted, on a board with one that is > is taken up by your answer for it, and by no other | server/developers/trust/beside-other-repositories | To trust the other does not take it up |
|  | server/developers/trust/beside-other-repositories | To trust it does |
| a board that a version of T-Flow kept which did not ask > is shown as it was left, and taken up once the repository is trusted | server/developers/trust/until-the-human-trusts-it | The work is shown as it was left, and its agent does not go on |
|  | server/developers/trust/until-the-human-trusts-it | Once the human trusts the repository, the work is taken up |
| a board that a version of T-Flow kept which did not ask > changes in no way before that, whatever is asked | server/developers/trust/until-the-human-trusts-it | Nothing of it changes before that, whatever is asked |
| a repository whose hook and MCP server would leave a mark, with Claude > has run neither when T-Flow has started, and has told what they are | server/developers/trust/nothing-runs-before | T-Flow starts Claude Code, and tells the human of both, and neither has run |

## e2e/test/api/key.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a caller without the key > reads nothing: not the board, not a session, not even that the server is well | server/developers/access/without-the-key | They are not told the board |
|  | server/developers/access/without-the-key | They are not told the session of the work |
|  | server/developers/access/without-the-key | They are not told the repository |
|  | server/developers/access/without-the-key | They are not told whether T-Flow is well |
| a caller without the key > is told how to open T-Flow with it | server/developers/access/without-the-key | They are told how to open T-Flow with the key |
| a caller without the key > starts no agent, and sends no file | server/developers/access/without-the-key | They start no agent |
|  | server/developers/access/without-the-key | They send no file |
| a caller without the key > approves nothing and answers nothing, though it knows the work | server/developers/access/without-the-key | They approve nothing, though they know the work |
|  | server/developers/access/without-the-key | They allow no agent anything |
| a caller without the key > hears no events, and gets no attached file | server/developers/access/without-the-key | They do not hear what changes |
|  | server/developers/access/without-the-key | They do not get a file that is attached to work |
| a caller without the key > pulls no puppet’s strings | server/developers/access/without-the-key | They cannot act for Claude in a T-Flow that is being tested: what an agent does |
|  | server/developers/access/without-the-key | They cannot act for Claude in a T-Flow that is being tested: what the plan is |
| a caller without the key > is refused however it spells the address, and whether the address exists or not | server/developers/access/without-the-key | "\<address>" is refused, whether T-Flow has it or not |
|  | server/developers/access/without-the-key | To ask for the head of an answer alone is refused too |
| a caller without the key > still gets the page, which is the same for everybody and knows nothing | server/developers/access/without-the-key | A caller without the key gets the same page as the human |
| a caller without the key > is refused as one of another site when it is that too | server/developers/access/without-the-key | The page of another site is told that this server is not for it |
| a caller with a key that is not the one > is refused as one without | server/developers/access/without-the-key | A caller is refused who shows the key with another last letter |
|  | server/developers/access/without-the-key | A caller is refused who shows the key with one more letter |
|  | server/developers/access/without-the-key | A caller is refused who shows "x" for the key |
|  | server/developers/access/without-the-key | A caller is refused who shows nothing for the key |
| a caller with a key that is not the one > is refused when the key is right and the cookie is of another port | server/developers/access/without-the-key | A caller is refused who shows the key, in the cookie of another port |
| the key > is 32 random bytes, and opens the board from every repository | server/developers/access/the-key | It is as long as 32 bytes are, so that nobody can guess it |
|  | server/developers/access/the-key | It opens the board from every repository |
| the key > is another for another home folder: no two developers have the same | server/developers/access/the-key | No two developers have the same |
| the key > is the same after a restart, and after a crash | server/developers/access/the-key | After a restart |
|  | server/developers/access/the-key | After a crash |
| the key > is kept in a file of its own, for the developer alone | server/developers/access/the-key | Its file holds it, for the human alone |
| the key > is made anew when its file is deleted, and the one before opens nothing | server/developers/access/the-key | Only when its file is deleted is another made, and the one before opens nothing |
| a page address that carries the key > gives the browser a cookie, and sends it on to the same address without the key | server/developers/access/addresses-that-open-the-app | The browser is sent on to the same page, and to no address with the key in it |
| a page address that carries the key > gives nothing for a key that is not the one, and takes it out of the address all the same | server/developers/access/addresses-that-open-the-app | A key that is not the one gives nothing, and is taken out of the address all the same |
| a page address that carries the key > sends nobody to another site | server/developers/access/addresses-that-open-the-app | No address leads the browser to another site |
| a page address that carries the key > is not needed again: the cookie it gave opens the API | server/developers/access/addresses-that-open-the-app | The cookie is enough from then on |
| the commands > start prints the address with the key on a line after the one that says it listens | server/developers/starting/starting | It says where it listens, and which address opens the app, and serves the app there |
| the commands > status, and a second start, print where it runs and the address with the key | server/developers/starting/one-server | It says where T-Flow runs, and which address opens the app |
|  | server/developers/starting/one-server | In the same repository |
| the commands > status before T-Flow ever ran makes no key | server/developers/access/the-key | To ask how T-Flow stands makes none, where it never ran |
| an agent > is not given the key: not in what it is told, and not in its environment | server/agents/access/no-key-for-an-agent | The key is neither in what the agent is told nor in what its shell can read |
| an agent > approves nothing with what its shell has | server/agents/access/no-key-for-an-agent | An agent approves nothing when its shell shows no key |
|  | server/agents/access/no-key-for-an-agent | An agent approves nothing when its shell shows the key for turns |
|  | server/agents/access/no-key-for-an-agent | An agent approves nothing when its shell shows the key for turns, in the cookie |
| an agent > has its heavy commands take turns all the same, which no stranger can ask for | server/agents/access/no-key-for-an-agent | A heavy command gets its turn, with no key of the human's |
|  | server/agents/access/no-key-for-an-agent | No stranger can ask for a turn |

## e2e/test/api/settings-from-others.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| settings that say bypass, and a start that does not > is refused: it says what bypass does, who may have asked, and what to type to mean it | server/developers/settings/settings-that-need-a-word | A start that does not say so is refused, with what bypass is and what to type to mean it |
| settings that say bypass, and a start that does not > in a repository T-Flow has never run in > starts no server, and writes nothing | server/developers/settings/settings-that-need-a-word | Such a start writes nothing |
| settings that say bypass, started with --allow-bypass > start, and say that agents run with no permission checks | server/developers/settings/settings-that-need-a-word | With it T-Flow starts, and says once more what that means |
| settings that say bypass, started with --allow-bypass > are in force, and the project says so | server/developers/settings/settings-that-need-a-word | With it T-Flow starts, and says once more what that means |
| settings that say bypass, started with --allow-bypass > are refused by the next start that leaves the flag out: it holds for one start | server/developers/settings/settings-that-need-a-word | It holds for one start |
| --allow-bypass, with settings that do not say bypass > but auto > changes nothing, and says nothing | server/developers/settings/settings-that-need-a-word | Where the settings say "auto" it changes nothing, and T-Flow says nothing of it |
| --allow-bypass, with settings that do not say bypass > but accept-edits > changes nothing, and says nothing | server/developers/settings/settings-that-need-a-word | Where the settings say "accept-edits" it changes nothing, and T-Flow says nothing of it |
| --allow-bypass, with settings that do not say bypass > but ask > changes nothing, and says nothing | server/developers/settings/settings-that-need-a-word | Where the settings say "ask" it changes nothing, and T-Flow says nothing of it |
| what agents may do without asking > is auto in the project when the settings do not say | server/developers/settings/the-settings-file | Agents are left to Claude Code's auto mode where the settings do not say |
| what agents may do without asking > is printed by t-flow settings, with the flag that bypass needs | server/developers/settings/settings-that-need-a-word | "t-flow settings" says that bypass needs it |
| settings that name puppets for agents > are refused outside of T-Flow’s own tests | server/developers/settings/settings-that-need-a-word | Outside of them a start is refused |
| settings that name puppets for agents > are refused with --allow-bypass too: that word is for bypass alone | server/developers/settings/settings-that-need-a-word | The word that allows bypass does not let them in |
| settings that name Claude for agents > leave no way to a puppet, even where the environment lets puppets in | server/developers/settings/settings-that-need-a-word | Where Claude runs as agents there are none, though the environment lets them in: what an agent does |
|  | server/developers/settings/settings-that-need-a-word | Where Claude runs as agents there are none, though the environment lets them in: what the plan is |

## e2e/test/api/startup.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| starting T-Flow > says where it listens, and serves the app there | server/developers/starting/starting | It says where it listens, and which address opens the app, and serves the app there |
| starting T-Flow > answers a health check with its version | server/developers/starting/starting | It answers that it is well, with its version |
| starting T-Flow > serves the app for a page address it does not know, and refuses an unknown API path | server/developers/starting/starting | It serves the app at an address that only the app knows |
|  | server/developers/starting/starting | It refuses what the app cannot ask |
| starting T-Flow > works outside a git repository too: the board is yours, and not a repository’s | server/developers/starting/starting | It starts in a folder that is in no repository too |
| the first start in a repository > brings no flows of its own, and writes no flows file | server/developers/starting/starting | It says so, and where the human adds one, and writes no file for them |
| the first start in a repository > says that there are no flows yet, and where one is added | server/developers/starting/starting | It says so, and where the human adds one, and writes no file for them |
| a later start > says nothing of flows when the repository has some | server/developers/starting/starting | It says nothing of flows when there are some, and does not write their file |
| a later start > never overwrites the flows file that is there | server/developers/starting/starting | It says nothing of flows when there are some, and does not write their file |
| a later start > keeps its own state out of git | server/developers/starting/starting | All that git sees of T-Flow in the repository is the file by which it ignores the rest |
| one server for the developer > a second start points at the server that is running, and starts no other | server/developers/starting/one-server | In the same repository |
| one server for the developer > status says where the server is | server/developers/starting/one-server | It says where T-Flow runs, and which address opens the app |
| one server for the developer > status says so when no server is running | server/developers/starting/one-server | It says so when T-Flow does not run |
| one server for the developer > stop ends the running server | server/developers/starting/one-server | From quietloop/switchyard |
| one server for the developer > status and stop find it from another repository, and from a folder that is none | server/developers/starting/one-server | It finds T-Flow from quietloop/ledger |
|  | server/developers/starting/one-server | It finds T-Flow from a folder that is in no repository |
|  | server/developers/starting/one-server | From quietloop/ledger |
|  | server/developers/starting/one-server | From a folder that is in no repository |
| one server for the developer > status adds no repository to the board: only a start does | server/developers/starting/one-server | It puts no repository on the board: only a start does |
| one server for the developer > stop says so when there is nothing to stop | server/developers/starting/one-server | It says so when there is nothing to stop |
| one server for the developer > a server that was killed does not block the next start | server/developers/starting/one-server | A T-Flow that was killed does not stand in the way of the next |

## e2e/test/api/opening.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the address that start opens in the browser > holds a pass and not the key, which only the terminal shows | server/developers/access/addresses-that-open-the-app | It holds a pass, and only the terminal shows the key |
| the address that start opens in the browser > gives the browser the key in a cookie, once | server/developers/access/addresses-that-open-the-app | It gives the browser the key |
|  | server/developers/access/addresses-that-open-the-app | It does that once |
| the address that start opens in the browser > opens nothing at the next server | server/developers/access/addresses-that-open-the-app | It is worth nothing once T-Flow was started again |
| a server started with --no-open > opens nothing, and takes no pass | server/developers/access/addresses-that-open-the-app | Then one that is made up is taken for no pass |
|  | server/developers/access/addresses-that-open-the-app | Then the key is taken for no pass |
| t-flow status, with a check that failed at the start > says which, and how to put it right | server/developers/starting/one-server | It says what T-Flow found wrong at the start, and how to put it right |

## e2e/test/api/project.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the project > is named for the repository’s GitHub remote | server/developers/starting/what-t-flow-says-of-itself | By the name that the repository has on GitHub |
| the project > is named for its folder when it has no remote | server/developers/starting/what-t-flow-says-of-itself | By its folder when it has no remote |
| the project > says when its server started, which is later after each restart | server/developers/starting/what-t-flow-says-of-itself | It says the same moment each time that it is asked |
|  | server/developers/starting/what-t-flow-says-of-itself | After a restart that is later |
| the project > counts the agents that run, against the limit of the settings | server/developers/starting/what-t-flow-says-of-itself | Agents are counted against the limit of the settings |
| the project > counts what waits on the human: gates, questions, failures | server/developers/starting/what-t-flow-says-of-itself | A gate, a question and a failure wait for the human, and an agent at work does not |
| the project > with no work, has nothing running and nothing waiting | server/developers/starting/what-t-flow-says-of-itself | With no work there is nothing to count |
| the checks at start-up > say that agents can run, that worktrees work, and the limit | server/developers/starting/what-t-flow-says-of-itself | That agents can run, that git can make worktrees, and how many agents may run |
| the settings > set how many agents may run at once | server/developers/settings/the-settings-file | As many agents may run at once as they say |
| a repository with no settings file > runs up to 4 agents, with Claude | server/developers/settings/the-settings-file | With no file all of it is |
| a repository with no settings file > a settings file that is not valid is refused, and the problem is named | server/developers/settings/the-settings-file | none is no limit |
| what an agent may do without asking > is left to Claude Code’s auto mode when the settings do not say | server/developers/settings/the-settings-file | With no file all of it is |
| what an agent may do without asking > can be set to auto by name | server/developers/settings/the-settings-file | What T-Flow would do by itself can be said by name |
| what an agent may do without asking > any other word is refused, and the four settings there are get named | server/developers/settings/the-settings-file | everything is no permissions |

## e2e/test/api/response-headers.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an address that cannot be read is refused as any bad input is | server/developers/access/what-a-browser-is-told | An address that cannot be read is refused as any bad input is |
| no other site may frame, and the browser may not guess or tell > the page | server/developers/access/what-a-browser-is-told | That holds for the page |
| no other site may frame, and the browser may not guess or tell > the page at the address of a view | server/developers/access/what-a-browser-is-told | That holds for the page at the address of a view |
| no other site may frame, and the browser may not guess or tell > what the API says | server/developers/access/what-a-browser-is-told | That holds for what T-Flow says |
| no other site may frame, and the browser may not guess or tell > what the API refuses | server/developers/access/what-a-browser-is-told | That holds for what T-Flow does not have |
| no other site may frame, and the browser may not guess or tell > an address the API does not have | server/developers/access/what-a-browser-is-told | That holds for an address that is none of T-Flow's |
| no other site may frame, and the browser may not guess or tell > an address that cannot be read | server/developers/access/what-a-browser-is-told | That holds for an address that cannot be read |
| no other site may frame, and the browser may not guess or tell > the stream of events | server/developers/access/what-a-browser-is-told | That holds for the stream of what changes |
| no other site may frame, and the browser may not guess or tell > the refusal of a caller without the key | server/developers/access/what-a-browser-is-told | That holds for the refusal of a caller with no key |
| no other site may frame, and the browser may not guess or tell > the refusal of another site’s request | server/developers/access/what-a-browser-is-told | That holds for the refusal of another site's page |
| no other site may frame, and the browser may not guess or tell > a built file of the app | server/developers/access/what-a-browser-is-told | That holds for the script of the app |
| the policy of the app > allows what the server serves and icons kept as data, and nothing else | server/developers/access/what-a-browser-is-told | The policy of the page says just that |
| an attachment > has a policy of its own: no script, and nothing loaded from anywhere | server/developers/access/what-a-browser-is-told | The policy of an attached page is its own |
| an attachment > carries the headers of every other answer, whole or in part | server/developers/access/what-a-browser-is-told | No other site may frame the whole of it |
|  | server/developers/access/what-a-browser-is-told | No other site may frame a part of it |
|  | server/developers/access/what-a-browser-is-told | No other site may frame the refusal of a part it has not |

## e2e/test/api/git-before-trust.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a repository whose git config runs programs, before you trust it > has none of them run: not at the start, and not when the app is opened | server/developers/trust/nothing-runs-before | Not when T-Flow starts |
|  | server/developers/trust/nothing-runs-before | Not when the app is opened, while T-Flow runs |
| a repository whose git config runs programs, before you trust it > is told apart by what could not be read, and asks as any other does | server/developers/trust/nothing-runs-before | Not when the app is opened, while T-Flow runs |
| a repository whose git config runs programs, before you trust it > has none run by status and settings either | server/developers/trust/nothing-runs-before | Not when the human types "t-flow status" |
|  | server/developers/trust/nothing-runs-before | Not when the human types "t-flow settings" |
| a partial clone of your own, which has git fetch what it lacks > gets worktrees as before once it is trusted: git may fetch for those | server/developers/trust/nothing-runs-before | Work in a partial clone gets a whole worktree |
| with Claude Code, which T-Flow starts there to ask who is signed in > none is run either | server/developers/trust/nothing-runs-before | Not when T-Flow starts Claude Code there, to ask who is signed in |

## e2e/test/api/home-folder.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| your flows > are read from ~/.t-flow/flows.yaml, and are called that | server/developers/home-folder/flows-and-settings | They are read from there, and called by that place |
| your flows > are the same in every repository: one you add in the first is there in the second | server/developers/home-folder/flows-and-settings | One that the human adds in a repository is there in the next |
| your flows > are in no file before you add the first, which makes it, for you alone | server/developers/home-folder/flows-and-settings | There is no file for them until the human adds the first, and it is for the human alone |
| your settings > are read from ~/.t-flow/settings.yaml, and t-flow settings prints them from anywhere | server/developers/settings/the-settings-file | They are printed in quietloop/switchyard |
|  | server/developers/settings/the-settings-file | They are printed in quietloop/ledger |
|  | server/developers/settings/the-settings-file | They are printed in a folder that is in no repository |
| your settings > are in force in every repository T-Flow is started in | server/developers/settings/the-settings-file | They are in force in whichever repository T-Flow is started |
| a repository that brings flows and settings of its own > changes nothing for you: T-Flow starts, with your flows and your settings | server/developers/home-folder/flows-and-settings | The flows and the settings of the human hold |
| a repository that brings flows and settings of its own > is told of, a line for each file, with where yours are | server/developers/home-folder/flows-and-settings | T-Flow says of each file that it does not read it, and where the human's is |
| a repository that brings flows and settings of its own > keeps its files as they are: they are not T-Flow’s to change | server/developers/home-folder/flows-and-settings | The files of the repository stay as they are |
| the flows and the settings an earlier version read in a repository > are yours from then on, comments and all, and the files stay where they were | server/developers/home-folder/flows-and-settings | They are the human's from then on, letter for letter, and the files stay where they were |
| the flows and the settings an earlier version read in a repository > are not taken for yours in a repository you did not trust: somebody else may have written them | server/developers/home-folder/flows-and-settings | From a repository that the human did not trust none come along, since anybody may have written them |
| where the folder is > is ~/.t-flow when nothing says otherwise | server/developers/home-folder/where-it-is | It is ".t-flow" in the home of the human when nothing says otherwise |
| where the folder is > is where T_FLOW_HOME says, and then there is none in your home | server/developers/home-folder/where-it-is | Where T_FLOW_HOME names another, there is none in the home of the human |
|  | server/developers/home-folder/where-it-is | With T_FLOW_HOME outside of it, by its whole path |
| where the folder is > may not depend on where you type: a T_FLOW_HOME that is no whole path is refused | server/developers/home-folder/where-it-is | "kept/here" is no whole path, and is refused |
| where the folder is > may not be in the repository, which could then bring what is in it | server/developers/home-folder/where-it-is | A folder in it is refused, and nothing is made there |
| where the folder is > has to be a folder T-Flow can write in: a start that cannot says so, and why | server/developers/home-folder/where-it-is | A start that cannot use it says so, and why, and leaves what is in the way |
| who may read it > is you alone, though you made the folder open to others | server/developers/home-folder/who-may-read-it | T-Flow closes it at its start, though the human had it open to others |

## e2e/test/ui/trust.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the first time a repository is opened > the app asks whether to trust it, and says what that means | web/developers/trust/the-question | The question says what trusting the repository means, and what to do otherwise |
| the first time a repository is opened > it asks on every view, over what is there | web/developers/trust/the-question | It asks on the Flows view too, over what is there |
|  | web/developers/trust/the-question | It asks on the page of work that does not exist too, over what is there |
| the first time a repository is opened > it names each hook and each server by its command | web/developers/trust/what-the-question-shows | Each hook and each MCP server is named with its file and its command |
| the first time a repository is opened > it shows a command as it is written, with what would hide in it | web/developers/trust/what-the-question-shows | A command is shown as it is written, line by line, with what would hide in it by its number |
| the first time a repository is opened > it names a file it could not read | web/developers/trust/what-the-question-shows | A file that could not be read is named, and the repository is not said to bring nothing |
| the first time a repository is opened > it says so when the repository brings nothing | web/developers/trust/what-the-question-shows | Of a repository that brings nothing it says so, and lists nothing of it |
| the first time a repository is opened > it says what T-Flow’s settings let agents do, and where they put them | web/developers/trust/what-the-question-shows | It says what T-Flow's own settings let agents do, and where they put the worktrees |
| until it is answered > nothing can be added, and the question cannot be put away | web/developers/trust/the-question | Until it is answered it cannot be put away, and nothing can be added |
| until it is answered > the focus stays in the question, and does not begin on the button | web/developers/trust/the-question | The focus begins on what there is to read, and not on the button |
|  | web/developers/trust/the-question | The next stop of the focus is the button |
|  | web/developers/trust/the-question | From the button the focus does not leave the question |
| once the human trusts the repository > the question goes, and work can be added | web/developers/trust/the-question | The question goes, and work can be added |
| once the human trusts the repository > a reload does not ask again, and neither does the next start | web/developers/trust/the-question | It does not ask again when the page is loaded again |
|  | web/developers/trust/the-question | It does not ask again after the next start |
| once the human trusts the repository > the work of a board from before is taken up, and the board says so | web/developers/trust/the-question | The work that waited for the answer is taken up, and the board says so |

## e2e/test/ui/key.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a browser that does not have the key > is told how to open T-Flow with it, and is shown no board | web/developers/access/a-browser-without-the-key | On the address of the board it is told how to open T-Flow with the key, and nothing else |
| a browser that does not have the key > is told so on every address of the app | web/developers/access/a-browser-without-the-key | On the address of the work it is told how to open T-Flow with the key, and nothing else |
|  | web/developers/access/a-browser-without-the-key | On the address of the Flows view it is told how to open T-Flow with the key, and nothing else |
| a browser that does not have the key > shows the work by itself once the address with the key was opened in another tab | web/developers/access/a-browser-without-the-key | It shows the board by itself once the address with the key was opened in another tab |
| the address that t-flow start opens > shows the board, and keeps no key in the address | web/developers/access/opening-the-app-with-the-key | The address with the key shows the board, and keeps no key |
| the address that t-flow start opens > is needed once: a reload, and another address, work without it | web/developers/access/opening-the-app-with-the-key | A page that is loaded again shows the board without it |
|  | web/developers/access/opening-the-app-with-the-key | Another address of the app works without it |
| the address that t-flow start opens the browser with > shows the board, though it holds a pass and not the key | web/developers/access/opening-the-app-with-the-key | The browser is opened with a pass in place of the key, which does the same |
| a page that is open > works again after the server restarted | web/developers/access/opening-the-app-with-the-key | An open page works again after T-Flow was gone |
| a page that is open > says that it has no key once the server has another | web/developers/access/a-browser-without-the-key | A page that is open says so once T-Flow has another key |
| a page that is open > says so when an action is refused for want of it | web/developers/access/a-browser-without-the-key | A page that is open says so when what the human does is refused for want of the key |
| the board opened from two repositories in one browser > needs one key: the address that start printed in the first opens it for both | web/developers/access/opening-the-app-with-the-key | It is the key for every repository on the board |

## packages/server/test/access/passes.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a pass > is taken once | server/developers/access/addresses-that-open-the-app | It is taken once |
| a pass > is taken for two minutes, and no longer | server/developers/access/addresses-that-open-the-app | It is taken 119 seconds later |
|  | server/developers/access/addresses-that-open-the-app | It is not taken 120 seconds later |
| a pass > is one of its own each time, and nothing else is taken for it | server/developers/access/addresses-that-open-the-app | Each is another, and nothing that is nearly a pass is taken for one |

## packages/server/test/access/server-key.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a key > matches itself as it was written down, and nothing that is nearly it | server/maintainers/access/keys-as-they-are-written | A key that was written down and read again is the same key |
|  | server/maintainers/access/keys-as-they-are-written | It does not match \<what> |
| a key > is not read from a file that was cut short, or that holds something else | server/maintainers/access/keys-as-they-are-written | No key is read from \<what> |
| a key > has another for turns, which is the same each time and opens nothing of its own | server/maintainers/access/keys-as-they-are-written | It is the same each time, so that a command that waits is let in by the next server too |
|  | server/maintainers/access/keys-as-they-are-written | It is not taken for the key that it came from |
|  | server/maintainers/access/keys-as-they-are-written | That of another key is another |
| the cookies of a browser > show the key of this port alone, among those of others | server/maintainers/access/cookies-of-a-browser | On port 4317, that of the port alone is a key |
| the cookies of a browser > show each of several under the name: one that another server set does not hide the key | server/maintainers/access/cookies-of-a-browser | On port 4317, one that another server set hides none |
| the cookies of a browser > show nothing when there are none | server/maintainers/access/cookies-of-a-browser | On port 4317, an empty text shows none |
|  | server/maintainers/access/cookies-of-a-browser | A browser that shows no cookies shows no key |

## packages/server/test/cli/start.command.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| settings that would come along from the checkout of a repository trusted before > need the same consent as any: with bypass nothing starts, and nothing is copied | server/developers/settings/settings-that-need-a-word | With bypass nothing starts, and nothing comes along |
| settings that would come along from the checkout of a repository trusted before > need the same consent as any: with puppets nothing starts, and nothing is copied | server/developers/settings/settings-that-need-a-word | With puppets nothing starts, and nothing comes along |
| settings that would come along from the checkout of a repository trusted before > need the same consent as any: with what is not valid nothing starts, and nothing is copied | server/developers/settings/settings-that-need-a-word | With what is not valid nothing starts, and nothing comes along |

## packages/server/test/http/free-port.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the port that T-Flow is known by > is left to a program that has it, whichever address of this machine it listens at | server/developers/starting/the-port | Another program listens on it, at the address \<address> |
| the port that T-Flow is known by > is taken when nobody has it | server/developers/starting/the-port | Nobody has it |

## packages/server/test/http/http-server.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a route that changes something > keeps the server from starting when it does not say what: nobody would guard it | server/maintainers/trust/routes-that-change-something | T-Flow does not start with an address that does not say so: POST |
|  | server/maintainers/trust/routes-that-change-something | T-Flow does not start with an address that does not say so: DELETE |
| a route that changes something > is served once it says so, and one that only reads need not | server/maintainers/trust/routes-that-change-something | It starts with one that says so |
|  | server/maintainers/trust/routes-that-change-something | One where something can only be read need not say so |

## packages/server/test/http/own-address.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a request made to the server’s own address > is let in under each name of this machine | server/developers/access/requests-for-another-address | On port 4317, a request for "localhost:4317" is let in when no page sent it |
|  | server/developers/access/requests-for-another-address | On port 4317, a request for "127.0.0.1:4317" is let in when no page sent it |
|  | server/developers/access/requests-for-another-address | On port 4317, a request for "[::1]:4317" is let in when no page sent it |
| a request made to the server’s own address > is let in from the server’s own pages | server/developers/access/requests-for-another-address | On port 4317, a request for "\<host>" is let in when \<page> sent it |
| a request made to the server’s own address > may leave the port out only when the server is on the web’s own port | server/developers/access/requests-for-another-address | On the port of the web a request need not name the port |
|  | server/developers/access/requests-for-another-address | This machine with no port is refused |
| a request meant for somewhere else > is refused when it names another host: a site’s name made to point at this machine | server/developers/access/requests-for-another-address | The name of a site that points here is refused |
|  | server/developers/access/requests-for-another-address | A name that only begins like this one is refused |
| a request meant for somewhere else > is refused when it names another port of this machine | server/developers/access/requests-for-another-address | Another port of this machine is refused |
| a request meant for somewhere else > is refused when it names no host at all | server/developers/access/requests-for-another-address | One that names no host at all is refused |
| a request meant for somewhere else > is refused when a page of another site sent it | server/developers/access/requests-for-another-address | A page of another site is refused |
|  | server/developers/access/requests-for-another-address | A page of another port is refused |
|  | server/developers/access/requests-for-another-address | A page that does not say its site is refused |

## packages/server/test/plugin/plugin.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| T-Flow as a Claude Code plugin > gives Claude Code one skill, the one that starts T-Flow | server/developers/plugin/the-plugin | It gives Claude Code one skill, the one that starts T-Flow |
| T-Flow as a Claude Code plugin > gives it no agent: whether work is reviewed, and by what, is for the developer’s flows to say | server/developers/plugin/the-plugin | It gives Claude Code no agent, since how work is done and reviewed is for the human's flows to say |
| The version of T-Flow as a Claude Code plugin > is named by neither manifest, so every commit reaches those who installed it | server/developers/plugin/the-plugin | It names no version, so that every commit reaches those who installed it |

## packages/server/test/settings/settings-file.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the settings in the home folder > are the defaults where there is no file, and what the file says where there is | server/developers/settings/the-settings-file | With no file all of it is |
|  | server/developers/settings/the-settings-file | What the file says holds, and the rest stays |
| the settings in the home folder > are read through a link, as somebody has it who keeps such files together | server/developers/settings/the-settings-file | They are read through a link, as somebody has it who keeps such files together |
| the settings in the home folder > are not taken for none when they cannot be read: nothing starts on others | server/developers/settings/the-settings-file | Nothing starts with one that nobody may read |
|  | server/developers/settings/the-settings-file | Nothing starts with a link that leads nowhere |
|  | server/developers/settings/the-settings-file | Nothing starts with a folder |

## packages/server/test/settings/start-consent.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| settings that need no word of the person who starts T-Flow > are let through, with nothing to tell | server/developers/settings/settings-that-need-a-word | "auto" needs no word at all |
|  | server/developers/settings/settings-that-need-a-word | "accept-edits" needs no word at all |
|  | server/developers/settings/settings-that-need-a-word | "ask" needs no word at all |
| bypass > is refused unless the person allowed it | server/developers/settings/settings-that-need-a-word | A start that does not say so is refused, with what bypass is and what to type to mean it |
| bypass > is told of once it is allowed, and nothing else is | server/developers/settings/settings-that-need-a-word | With it T-Flow starts, and says once more what that means |
|  | server/developers/settings/settings-that-need-a-word | Where the settings say "\<permissions>" it changes nothing, and T-Flow says nothing of it |
| bypass > is not allowed by the environment | server/developers/settings/settings-that-need-a-word | Nothing in the environment stands for it, though puppets are let in there |
| puppets > are let in by an environment that says 1, and by no other word | server/developers/settings/settings-that-need-a-word | "1" does |
|  | server/developers/settings/settings-that-need-a-word | No other word in the environment lets them in: "\<word>" |
|  | server/developers/settings/settings-that-need-a-word | Outside of them a start is refused |
| puppets > are not let in by the word that allows bypass | server/developers/settings/settings-that-need-a-word | The word that allows bypass does not let them in |

## packages/server/test/server/home-folder.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| where the home folder is > is .t-flow in the home of the developer, also when T_FLOW_HOME is there and empty | server/developers/home-folder/where-it-is | It is ".t-flow" in the home of the human when nothing says otherwise |
|  | server/developers/home-folder/where-it-is | With T_FLOW_HOME empty, it is the usual one |
| where the home folder is > is named by its whole path where it is not in that home, though that begins the same | server/developers/home-folder/where-it-is | With T_FLOW_HOME in their home, it is named from "~" |
|  | server/developers/home-folder/where-it-is | With T_FLOW_HOME beside it, though it begins the same |
| where the home folder is > is refused as anything but a whole path, ~ included: no shell has read it | server/developers/home-folder/where-it-is | "\<path>" is no whole path, and is refused |
| a home folder in a checkout of the repository > is refused, wherever in it, and as the checkout itself | server/developers/home-folder/where-it-is | The folder of the repository is refused, and nothing is made there |
|  | server/developers/home-folder/where-it-is | One called as the usual one is is refused, and nothing is made there |
|  | server/developers/home-folder/where-it-is | One in it that is not there yet is refused, and nothing is made there |
| a home folder in a checkout of the repository > is refused in any other worktree of it, where a commit brings files as well | server/developers/home-folder/where-it-is | Another worktree of the repository is refused, since a commit brings files there as well |
| a home folder in a checkout of the repository > is refused when a link leads there | server/developers/home-folder/where-it-is | A link that leads into the repository is refused |
| a home folder in a checkout of the repository > is let through beside it, though the name begins the same, and around it | server/developers/home-folder/where-it-is | \<where> is let through |
| what is kept in the home folder > is closed to everybody else, but for what a link of the developer’s leads to | server/developers/home-folder/who-may-read-it | T-Flow closes it at its start, though the human had it open to others |
|  | server/developers/home-folder/who-may-read-it | What a link of the human's leads to is theirs to look after |
| what is kept in the home folder > is there whole, for the developer alone, with nothing else beside it | server/maintainers/home-folder/files-of-the-human | A file that T-Flow keeps there is whole, for the human alone, and nothing else is left beside it |
|  | server/maintainers/home-folder/files-of-the-human | There is none in an empty folder |
| what is kept in the home folder > counts a link that leads nowhere: something of that name is there | server/maintainers/home-folder/files-of-the-human | A link that leads nowhere counts: something of that name is there |
| a home folder that a server uses at this moment > is made ready by a second start all the same, though files in it come and go | server/maintainers/home-folder/files-of-the-human | It makes the folder ready all the same, though files in it come and go |
| a home folder that a server uses at this moment > is never taken to have no flows because of an error: those would be written over | server/maintainers/home-folder/files-of-the-human | An error does not count as none, which would have the flows written over |

## packages/server/test/server/running-server.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a repository that a server is asked to open > is waited for as long as it takes: its board may be large, and moves meanwhile | server/maintainers/starting/asking-the-server-that-runs | It waits for as long as that takes |
|  | server/maintainers/starting/asking-the-server-that-runs | The repository is asked for once, by its folder, letter for letter |
| a repository that a server is asked to open > is refused in the words of the server, and a server that went away is said to have | server/maintainers/starting/asking-the-server-that-runs | What it refuses is said in its own words |
|  | server/maintainers/starting/asking-the-server-that-runs | When it has gone away meanwhile, that is said |

## packages/server/test/trust/inventory.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what T-Flow does not know the shape of > is told as it is written: a hook that says more than its command | server/developers/trust/what-a-repository-brings | A hook that says more than its command |
| what T-Flow does not know the shape of > is told as it is written: hooks that are not in lists | server/developers/trust/what-a-repository-brings | Hooks that are not in lists |
| what T-Flow does not know the shape of > is told as it is written: a server that names an address and runs a command | server/developers/trust/what-a-repository-brings | An MCP server that names an address and runs a command as well |
| what T-Flow does not know the shape of > is named: a file that holds JSON of another kind | server/developers/trust/files-that-are-hard-to-read | A file is named, with why it could not be read: a list in place of settings |
|  | server/developers/trust/files-that-are-hard-to-read | A file is named, with why it could not be read: JSON that names no MCP servers |
| a file that was made to be hard to read > is named when it is too large, in the checkout or only in the last commit | server/developers/trust/files-that-are-hard-to-read | One of more than a megabyte is named |
|  | server/developers/trust/files-that-are-hard-to-read | So is one that is that large in the last commit alone |
| a file that was made to be hard to read > is named when it is a folder, and is not there when it is a link to nothing | server/developers/trust/files-that-are-hard-to-read | One that is a folder is named |
|  | server/developers/trust/files-that-are-hard-to-read | A link that leads nowhere is no file, and nothing is said of it |
| the checkout and the last commit > are both told, and what they agree on once | server/developers/trust/what-a-repository-brings | What is in both is told once |
| the folder of the worktrees > is told only when it is outside the repository, by itself or through a link | server/developers/trust/what-a-repository-brings | Of a repository that brings nothing it says just that, and where agents will work |
|  | server/developers/trust/what-a-repository-brings | Of a folder inside of the repository nothing is said |
|  | server/developers/trust/what-a-repository-brings | A folder inside of it that is a link out of it is told by where it leads |

## packages/web/test/stores/trust/trust-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| while the app asks whether to trust the repository > no key does anything, and nothing can be put away | web/developers/trust/answering-the-question | No key does anything meanwhile |
| while the app asks whether to trust the repository > it is not said to bring nothing when one of its files could not be read | web/developers/trust/what-the-question-shows | A file that could not be read is named, and the repository is not said to bring nothing |
|  | web/developers/trust/what-the-question-shows | Of a repository that brings nothing it says so, and lists nothing of it |
| while the app asks whether to trust the repository > it cannot be answered while no server is there to hear it | web/developers/trust/answering-the-question | There is no answer while no T-Flow is there to hear it |
| the answer > goes to the server, and the question goes when the server says it is trusted | web/developers/trust/answering-the-question | The answer goes to T-Flow, and until that has said so the repository is not taken for trusted |
|  | web/developers/trust/answering-the-question | The question goes when T-Flow says that the repository is trusted |
| the answer > that is refused leaves the question, with why | web/developers/trust/answering-the-question | An answer that T-Flow refuses leaves the question, with why |

## packages/web/test/stores/project/permissions-reading.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what agents may do without asking > is a warning under bypass, and under no other setting | web/developers/settings/what-agents-may-do | "\<setting>" is told in words |
| what agents may do without asking > is named by its setting, and told in a sentence of its own for each | web/developers/settings/what-agents-may-do | "\<setting>" is told in words |
