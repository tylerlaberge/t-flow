# Several repositories on one board

Which scenario covers each test of these 19 files. Each row of a test's table counts as a test. A test that several
scenarios cover has a row for each. `npm run parity` checks that nothing here is missing or misspelled.

## e2e/test/api/one-board.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| T-Flow opened from another repository while it runs > is the one that runs: no second server starts, and its address opens the same board | server/developers/repositories/one-board | The address that is printed opens the same board there |
| T-Flow opened from another repository while it runs > has the work of both on the board, each saying which repository it is in | server/developers/repositories/one-board | Each piece of work says which repository it is in |
| T-Flow opened from another repository while it runs > opens in the browser there, by a pass, as a first start does | server/developers/repositories/one-board | The browser opens there by a pass, as at a first start, and is not told the key |
| T-Flow opened from another repository while it runs > tells the app that is open: the repository is there without a reload | server/developers/repositories/one-board | The app that is open is told of it |
|  | web/developers/repositories/the-board-of-all | The work of a repository that joins the board comes to it without a reload |
| T-Flow opened from another repository while it runs > leaves the board as it is when T-Flow refuses that repository | server/developers/repositories/one-board | A repository that T-Flow refuses to open changes nothing on the board |
| two starts at the same moment, in two repositories > make one server: the other start points at it | server/developers/repositories/one-board | Of two starts at the same moment, in two repositories, one starts T-Flow and the other points at it |
| T-Flow started where there is no repository > has all your work, and takes up the agents of every repository | server/developers/repositories/outside-of-any-repository | It takes up the agents of every repository |
| T-Flow started where there is no repository > names no repository as the one you are in, and still counts all of them | server/developers/repositories/outside-of-any-repository | It names no repository as the one that the human is in, and still counts the work of all |
| T-Flow started where there is no repository > takes no work before T-Flow was ever opened in a repository, and says how | server/developers/repositories/outside-of-any-repository | It takes no work, and says how it can |
| new work > goes to the repository it is added to: its branch and its worktree are made there alone | server/developers/repositories/which-one-work-is-in | Its branch and its worktree are made there, from what is there |
| new work > has to say which repository, once there are several | server/developers/repositories/which-one-work-is-in | With several, work that names none is refused, with those that there are |
|  | server/developers/repositories/which-one-work-is-in | Work for one that is not on the board is refused |
| new work > need not say so while there is one: that one it is | server/developers/repositories/which-one-work-is-in | With one repository on the board, work that names none goes there |
| what the agents of all repositories share > the places to run in: work of one waits behind that of another, oldest first | server/developers/queue/shared-by-all-repositories | The places to run in: the work of one repository waits behind that of another, oldest first |
| what the agents of all repositories share > the turns of heavy commands | server/developers/queue/shared-by-all-repositories | The turns of heavy commands |
| what the agents of all repositories share > a limit of your Claude plan: once one agent reaches it, none is started anywhere | server/developers/queue/shared-by-all-repositories | The limits of the Claude plan: once an agent reaches one, none is started in any repository |
| the project, asked about from each repository > is that repository, and counts the agents and the gates of all | server/developers/repositories/one-board | T-Flow counts the agents and the gates of all, from whichever repository it is asked |
| the checks at start-up > of git are of each repository, and tell of the one that cannot have worktrees yet | server/developers/repositories/told-apart | T-Flow says of each whether it can have worktrees yet |
| the checks at start-up > are those of the machine alone where there is no repository | server/developers/repositories/outside-of-any-repository | What it checks at its start is of the machine alone |
| the repositories T-Flow knows > are told with their name, their place, and whether agents may run there | server/developers/repositories/told-apart | T-Flow says of each what it is called, where it is, and whether agents may run there |
| the repositories T-Flow knows > are told apart when their folders have the same name | server/developers/repositories/told-apart | Two whose folders have the same name get two ids |
| the repositories T-Flow knows > are two when one remote was cloned twice, each with its own work | server/developers/repositories/told-apart | One remote that was cloned twice is two repositories, each with its own work |
| the next start, in whichever repository it is typed > takes up the agents of all of them, and says so of all | server/developers/repositories/one-board | The next start takes up the work of all, in whichever repository it is typed |

## e2e/test/api/add-repository.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a repository, put on the board by its folder > is there at once, and not trusted: it takes no work before you say so | server/developers/adding-a-repository/by-its-folder | It is not trusted, and takes no work before the human says so |
| a repository, put on the board by its folder > may be named from your home folder, with a ~ | server/developers/adding-a-repository/by-its-folder | It can be named from the home of the human |
| a repository, put on the board by its folder > is the one that any folder inside of it is in | server/developers/adding-a-repository/by-its-folder | It can be named by any folder that is in it |
| a repository, put on the board by its folder > is there once, however often it is added | server/developers/adding-a-repository/by-its-folder | It is there once, however often it is added, and stays trusted |
| a repository, put on the board by its folder > is refused when it is a folder that is in no repository, with why, and the board stays as it was | server/developers/adding-a-repository/by-its-folder | A folder that is in no repository |
| a repository, put on the board by its folder > is refused when it is a folder that is not there, with why, and the board stays as it was | server/developers/adding-a-repository/by-its-folder | A folder that is not there |
| a repository, put on the board by its folder > is refused when it is a file, with why, and the board stays as it was | server/developers/adding-a-repository/by-its-folder | A file |
| a repository, put on the board by its folder > is refused when it is a folder named from no beginning, with why, and the board stays as it was | server/developers/adding-a-repository/by-its-folder | A folder named from no beginning |
| a repository, put on the board by its folder > takes the key: a program without it adds none | server/developers/adding-a-repository/by-its-folder | A program that does not have the key adds none |
| the repository that a link is of > is told of an issue on GitHub | server/developers/adding-a-repository/found-by-a-link | It is told of an issue on GitHub |
| the repository that a link is of > is told of a pull request | server/developers/adding-a-repository/found-by-a-link | It is told of the files of a pull request |
| the repository that a link is of > is found by its remote: ssh, as git clone writes it | server/developers/adding-a-repository/found-by-a-link | It is found by its remote: by ssh, as git clone writes it |
| the repository that a link is of > is found by its remote: https, without .git | server/developers/adding-a-repository/found-by-a-link | It is found by its remote: by https, without .git |
| the repository that a link is of > is found by its remote: https with a user, in other letters | server/developers/adding-a-repository/found-by-a-link | It is found by its remote: by https with a user, in other letters |
| the repository that a link is of > is found by its remote: a GitLab of your own, in a group of a group | server/developers/adding-a-repository/found-by-a-link | It is found by its remote: on a GitLab of your own, in a group of a group |
| the repository that a link is of > is found by its remote: that GitLab, with a port for ssh | server/developers/adding-a-repository/found-by-a-link | It is found by its remote: on that GitLab, with a port for ssh |
| the repository that a link is of > is your fork too, when that has the repository for another remote | server/developers/adding-a-repository/found-by-a-link | A fork is found too, when it has the repository for another remote |
| the repository that a link is of > is each copy, when you cloned it twice | server/developers/adding-a-repository/found-by-a-link | Each copy is found of a repository that was cloned twice |
| the repository that a link is of > is told when it is not on the board, by the name it has there | server/developers/adding-a-repository/found-by-a-link | One that is not on the board is told by the name that it has there |
| the repository that a link is of > is not one that has the same name on another site | server/developers/adding-a-repository/found-by-a-link | One with the same name on another site is not taken for it |
| the repository that a link is of > is nobody’s to tell from a Jira ticket | server/developers/adding-a-repository/found-by-a-link | A Jira ticket is of no repository that T-Flow could tell |
| the repository that a link is of > is nobody’s to tell from any other page | server/developers/adding-a-repository/found-by-a-link | Any other page is of no repository that T-Flow could tell |
| a link that is looked at before you say which repository the work is for > gets the branch it would have in its own | server/developers/adding-a-repository/found-by-a-link | That is one which is still free there |
| a link that is looked at before you say which repository the work is for > gets none yet when it is of no repository on the board | server/developers/adding-a-repository/found-by-a-link | It has none yet when it is of no repository on the board |

## e2e/test/api/come-back.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a repository that was deleted and cloned again > at the same place: is not trusted, and T-Flow says which of yours it may be | server/developers/coming-back/cloned-again | Cloned again at the same place, it is not trusted, and its work is left alone until the human answers |
| a repository that was deleted and cloned again > at the same place: is the one it was once you say so, with all of its work | server/developers/coming-back/cloned-again | Cloned again at the same place, it is the one it was once the human says so, with all of its work |
| a repository that was deleted and cloned again > somewhere else: is not trusted, and T-Flow says which of yours it may be | server/developers/coming-back/cloned-again | Cloned again somewhere else, it is not trusted, and its work is left alone until the human answers |
| a repository that was deleted and cloned again > somewhere else: is the one it was once you say so, with all of its work | server/developers/coming-back/cloned-again | Cloned again somewhere else, it is the one it was once the human says so, with all of its work |
| a repository that was deleted and cloned again > is another one if you say that instead: the work of the old one stays where it is | server/developers/coming-back/cloned-again | It is another one if the human says that instead, and the work of the old one stays where it was |
| a repository that was deleted and cloned again > is known however the address of its remote is written | server/developers/coming-back/cloned-again | It is known however the address of its remote is written |
| a repository that was deleted and cloned again > is known by its place when it never had a remote | server/developers/coming-back/cloned-again | It is known by its place when neither copy has a remote |
| a stranger’s repository that names the remote of yours > gets none of its work by that, and does not keep it from the real one | server/developers/coming-back/cloned-again | None of the work is of it, and nothing is made in it |
|  | server/developers/coming-back/cloned-again | It does not keep the real one from being known |
| a new repository is not taken for one that it is not > while the copy you have is still there | server/developers/coming-back/cloned-again | While the copy that the human had is still there |
| a new repository is not taken for one that it is not > at the place of one you deleted, when its remote is another | server/developers/coming-back/cloned-again | At the place of the deleted one, when its remote is another |
| a new repository is not taken for one that it is not > and the answer cannot name one that T-Flow did not | server/developers/coming-back/cloned-again | The human's answer cannot name a repository that T-Flow did not |
| unfinished work, once its repository has come back in a new copy > that an agent was on, on a branch nobody pushed: says what is gone, and starts nothing over | server/developers/coming-back/work-in-the-new-copy | Nobody pushed its branch, so there is nothing to go on from |
| unfinished work, once its repository has come back in a new copy > says the same when you retry it: there is nothing to go on from | server/developers/coming-back/work-in-the-new-copy | To retry it then says the same once more |
| unfinished work, once its repository has come back in a new copy > whose branch was pushed: goes on from it when you retry, and its agent is told | server/developers/coming-back/work-in-the-new-copy | Its branch was pushed, so a retry goes on from that, and its agent is told |
| unfinished work, once its repository has come back in a new copy > at a gate: waits there with what was handed over, and says what is gone once an agent is needed | server/developers/coming-back/work-in-the-new-copy | It says that its worktree is gone only once an agent is needed |
| unfinished work, once its repository has come back in a new copy > at a gate: its agent can be asked, in a worktree made from the branch that was pushed | server/developers/coming-back/work-in-the-new-copy | Its agent can be written to, in a worktree that is made from the branch that was pushed |
| unfinished work, once its repository has come back in a new copy > at its last gate: can be marked done, since no agent is needed | server/developers/coming-back/work-in-the-new-copy | At its last gate it can be marked done, since no agent is needed for that |
| unfinished work, once its repository has come back in a new copy > that was queued > and never begun: starts in its turn, on a branch and in a worktree made for it now | server/developers/coming-back/work-in-the-new-copy | Work that no agent has begun starts when its turn comes, on a branch that is made now |
| unfinished work, once its repository has come back in a new copy > whose worktree was outside of the repository > leaves the files in it as they are: they may be the only copy | server/developers/coming-back/work-in-the-new-copy | Its files stay as they are, since they may be the only copy, and a retry makes another worktree |
| a repository whose folder was moved or renamed > is the same one at another place: its work is with it, and T-Flow asks for trust again | server/developers/coming-back/moved | It is on the board once, at its new place, and its work can be approved after the human has trusted it |
| a repository whose folder was moved or renamed > has its worktrees with it: agents go on in them, with what was not committed | server/developers/coming-back/moved | Its agents go on in their worktrees, with what was not committed |
| a repository whose folder has the same name in other letters: switchyard, then Switchyard > is where it was on a disk that takes the two for one: trusted, with its agents at work | server/developers/coming-back/called-something-else | Its agents are at work again once T-Flow starts where the letters are others |
| a worktree that was deleted, while its repository stayed > stops its work with what is gone, and Retry makes it anew from the branch | server/developers/worktrees/made-anew | The work stops with what is gone, and Retry makes its worktree anew with what was committed |

## e2e/test/api/not-there.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the work of a repository that is not there > is still on the board, whole: its session, its history, its handoffs and its files | server/developers/repositories/not-there | All of it is there to read: what was said, what was handed over, and its files |
| the work of a repository that is not there > is told apart by its repository, which says that it is not there, and where it was | server/developers/repositories/not-there | T-Flow says that the repository is not there, and where it was |
| the work of a repository that is not there > is not taken up, and nothing on it can be changed, whatever is asked | server/developers/repositories/not-there | It is not taken up, and whatever is asked of it is refused |
|  | server/developers/repositories/not-there | It takes no new work either, and says where it should be |
| the work of a repository that is not there > can still be taken off the board | server/developers/repositories/not-there | It can still be taken off the board, and its files go with it |
| the rest of the board, while a repository is not there > goes on: what is not there holds no place among the agents, and waits on nobody | server/developers/repositories/not-there | What is not there holds no place among the agents, and waits for nobody |
| the rest of the board, while a repository is not there > counts no gate of it among what needs you | server/developers/repositories/not-there | A gate of it does not count among what needs the human |
| a repository that is deleted while T-Flow runs, even the one it was started in > takes nothing else down: the server stays, and the others go on | server/developers/repositories/not-there | One that is deleted while T-Flow runs takes nothing down, though T-Flow was started in it |
| a repository that is there again, as when its disk is plugged back in > is taken up by the next t-flow start, wherever it is typed, and is still trusted | server/developers/repositories/not-there | A disk is plugged in again before the next "t-flow start", wherever that is typed |

## e2e/test/api/limit-over-repositories.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| boards that arrive with more agents at work than there may be > never have more of them run, at any moment: each goes on when a place comes free, oldest first | server/developers/queue/work-that-comes-together | One agent runs at any moment, and the others go on in the order in which they came to the queue |
| boards that arrive with more agents at work than there may be > tell in the transcript of each that T-Flow restarted, and its agent when its turn comes | server/developers/queue/work-that-comes-together | The session says that T-Flow restarted, and the agent is told so when its turn comes |
| a repository that comes back with agents at work, when others run by now > has them queue, and go on as places come free | server/developers/queue/work-that-comes-together | Its agents queue, and go on as places come free |
| a repository you trust only now, whose board has an agent at work > has it queue while another holds the place | server/developers/queue/work-that-comes-together | Its agent queues while another has the place |
| more questions than there may be agents > all stay in front of you, and who is answered goes on once there is a place for it | server/developers/queue/work-that-comes-together | All of them stay in front of the human |
|  | server/developers/queue/work-that-comes-together | Who is answered goes on only once there is a place for it, and takes no second answer meanwhile |

## e2e/test/api/worktree-anew.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work at a gate, whose worktree was deleted meanwhile > tells its agent what you said at the gate once it has a worktree again | server/developers/worktrees/what-was-said-meanwhile | The human approves with a note, and the agent is told it when they retry the work |
| a message to an agent whose work waits for you, and whose worktree was deleted > has its worktree made anew, and the agent hears of that before it hears you | server/developers/worktrees/what-was-said-meanwhile | There is no Retry at a gate, so a message has the worktree made anew at once |
| a message to an agent whose work waits for you, and whose worktree was deleted > gets one worktree when two come at the same moment, and the agent hears both | server/developers/worktrees/what-was-said-meanwhile | Two messages at the same moment have one made, and the agent hears both |
| a message to an agent whose work waits for you, and whose worktree was deleted > is refused with what is gone when there is no branch either, and nothing is made | server/developers/worktrees/what-was-said-meanwhile | Where the branch is gone too, a message is refused with what is gone, and nothing is made |
| what you said to an agent whose worktree was deleted at that moment > is not lost when it was an answer: the agent hears it with its question, once you retry | server/developers/worktrees/what-was-said-meanwhile | An answer is told with its question, once the human retries the work |
| what you said to an agent whose worktree was deleted at that moment > is not lost when it was a message, whose file is still where the agent may read it | server/developers/worktrees/what-was-said-meanwhile | A message is told with its file, which is where the agent may read it |
| what you said to an agent whose worktree was deleted at that moment > is told once, and not again with whatever comes next | server/developers/worktrees/what-was-said-meanwhile | It is told once, and not again with whatever comes next |
| an agent whose session is gone, while its work waits for you > is told the work anew, and that it waits for you: your step is not given to it | server/agents/sessions/a-message-after-a-restart | It is told what the work is, and that it waits for the human, and is not given their step |
| work whose agent had another branch checked out, when its worktree was deleted > goes on from its own branch when you retry | server/developers/worktrees/made-anew | It is made from the branch of the work, though its agent had another one checked out |
| work that is retried twice at the same moment > gets one worktree, and is set going once | server/developers/worktrees/made-anew | Two clicks on Retry at the same moment make one worktree, and set the agent going once |
| new work with the title of work whose branch is gone > gets a branch of its own, so that the other can still go on from its | server/developers/worktrees/made-anew | New work with the same title gets a branch of its own, so that the other can still go on from its |
| work whose worktree is gone > gives its place to no other: taken off the board, it takes nobody’s worktree with it | server/developers/worktrees/made-anew | The human discards it, and that takes no other worktree along |

## e2e/test/ui/repositories.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the board, while T-Flow knows of one repository > names it on every row, and says where it is | web/developers/repositories/the-board-of-all | It does so with one repository on the board too, and says where that is |
| the board, while T-Flow knows of one repository > names it on the work that is done too | web/developers/repositories/the-board-of-all | A row of finished work does so too |
| a row of work that is done, which is one line > has room for the name in a window 1440 wide: nothing is drawn over anything | web/developers/repositories/the-board-of-all | Nothing is drawn over anything in a window 1440 wide |
| a row of work that is done, which is one line > has room for the name in a window 1200 wide: nothing is drawn over anything | web/developers/repositories/the-board-of-all | Nothing is drawn over anything in a window 1200 wide |
| a row of work that is done, which is one line > has room for the name in a window 1000 wide: nothing is drawn over anything | web/developers/repositories/the-board-of-all | Nothing is drawn over anything in a window 1000 wide |
| the board, opened in one of several repositories > shows the work of all, each with the name of its repository | web/developers/repositories/the-board-of-all | All work is there when T-Flow is opened in switchyard |
| the board, opened in one of several repositories > draws every name the same, that of the repository you are in and that of any other | web/developers/repositories/the-board-of-all | The names have one color, that of the repository which T-Flow is opened in too: \<folder> |
| the board, opened in one of several repositories > names both when it is opened in the other | web/developers/repositories/the-board-of-all | All work is there when T-Flow is opened in ledger |
| the board, opened in one of several repositories > stays in that repository from view to view, and after a reload | web/developers/repositories/the-one-t-flow-was-opened-in | From view to view |
|  | web/developers/repositories/the-one-t-flow-was-opened-in | After the page was loaded again, on another view than the first |
|  | web/developers/repositories/the-one-t-flow-was-opened-in | The work of the others keeps the name of its own |
| the board, opened in one of several repositories > shows work of a repository that was opened elsewhere since, without a reload | web/developers/repositories/the-board-of-all | The work of a repository that joins the board comes to it without a reload |
| the board, opened in no repository > names the repository on every row, and none as the one you are in | web/developers/repositories/the-board-of-all | All work is there when T-Flow is opened in no repository, and the top bar names none |
| the board, opened in no repository > says how to begin while T-Flow knows of no repository | web/developers/repositories/no-repository-yet | The board says that there is no repository, and what puts one there |
| what needs you > is counted over all repositories, and the list names the repository of what is elsewhere | web/developers/repositories/work-that-is-elsewhere | The list of what waits names the repository of what is elsewhere, and of nothing else |
| a piece of work, opened > says which repository it is in and where that is, whichever you are in | web/developers/repositories/work-that-is-elsewhere | Work in \<folder>, with T-Flow opened in \<opened in> |
| adding work, with several repositories > goes to the repository you are in, unless you pick another | web/developers/repositories/where-new-work-goes | It has that one, and the others are there to pick |
|  | web/developers/repositories/where-new-work-goes | The work goes there |
|  | web/developers/repositories/where-new-work-goes | The work goes to another that the human picked |
| adding work, with several repositories > asks which one when you are in none: nothing starts before you pick it | web/developers/repositories/where-new-work-goes | T-Flow is opened in no repository: the form asks for one, whatever else is filled in |
|  | web/developers/repositories/where-new-work-goes | The work goes to the one that is picked then |
| adding work, with several repositories > offers only the repositories that are there, and that you trust | web/developers/repositories/where-new-work-goes | One that is gone and one that is not trusted are left out |
| a repository you have not trusted yet, on a board with others > is asked about when you open T-Flow in it, and Not now leaves you your board | web/developers/repositories/not-trusted-yet | It asks about the repository that T-Flow is opened in |
|  | web/developers/repositories/not-trusted-yet | "Not now" leaves the human their board, and the repository as it was |
|  | web/developers/repositories/not-trusted-yet | "Not trusted yet" in the top bar asks again |
|  | web/developers/repositories/where-new-work-goes | T-Flow is opened in one that the human does not trust yet: that one is not offered |
| a repository you have not trusted yet, on a board with others > is not asked about from elsewhere: its work is on hold, and asks for the trust it needs | web/developers/repositories/not-trusted-yet | Its work is on hold, and none of it counts as waiting on the human |
|  | web/developers/repositories/not-trusted-yet | The row of its work has a button that asks about that repository |
|  | web/developers/repositories/not-trusted-yet | Its work goes on once the human trusts it |
| a repository that is not there > has its work on hold, with where it was, and the work can be read | web/developers/repositories/not-there-in-the-app | Its work alone is on hold |
|  | web/developers/repositories/not-there-in-the-app | Its work can still be read |

## e2e/test/ui/add-repository.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the Add work form, while T-Flow knows of one repository > says which one the work goes to, and offers to add another | web/developers/adding-a-repository/from-the-add-work-form | With one repository on the board, the form names it and offers to add another |
| adding a repository from the form > asks for its folder, and begins next to the repository you are in | web/developers/adding-a-repository/from-the-add-work-form | The box for the folder begins with where the repository is that T-Flow is opened in |
| adding a repository from the form > asks whether you trust it, and then has it picked: the work goes there | web/developers/adding-a-repository/from-the-add-work-form | The human is asked first whether they trust it |
|  | web/developers/adding-a-repository/from-the-add-work-form | Once they do, the form has it picked, with what was written there |
|  | web/developers/adding-a-repository/from-the-add-work-form | The work is started there, and nowhere else |
| adding a repository from the form > picks one that is on the board already, and trusted, without asking again | web/developers/adding-a-repository/from-the-add-work-form | One that is on the board already, and trusted, is picked at once |
| adding a repository from the form > says why a folder is not taken, and lets you put it right | web/developers/adding-a-repository/from-the-add-work-form | It is in no repository |
|  | web/developers/adding-a-repository/from-the-add-work-form | The human puts it right in the same box |
| adding a repository from the form > Cancel leaves the form as it was, and adds nothing | web/developers/adding-a-repository/from-the-add-work-form | "Cancel" adds nothing |
| adding a repository from the form > Escape shuts the question alone, and not the form under it | web/developers/adding-a-repository/from-the-add-work-form | The Escape key shuts the question for the folder alone, and the form after that |
| adding a repository from the form > Not now leaves it on the board untrusted, and the form where it was | web/developers/adding-a-repository/from-the-add-work-form | "Not now" leaves the repository on the board, not trusted, and the work where it was |
| the board while T-Flow knows of no repository > offers to add one, and takes work once you trust it | web/developers/repositories/no-repository-yet | Once a repository is added and trusted, it takes work |

## e2e/test/ui/come-back.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the question about a repository that may be one of yours, come back > says which, with what waits there; when it is the same one, its work is under Needs you | web/developers/coming-back/is-it-the-one-they-had | It says which one this may be, where that was and what waits there, and why the human should be sure |
|  | web/developers/coming-back/is-it-the-one-they-had | It has an answer for each case, and no other that gives trust |
|  | web/developers/coming-back/is-it-the-one-they-had | It is the one they had: its work goes on in the new copy |
| the question about a repository that may be one of yours, come back > says which, with what waits there; when it is another, its work is under On hold | web/developers/coming-back/is-it-the-one-they-had | It says which one this may be, where that was and what waits there, and why the human should be sure |
|  | web/developers/coming-back/is-it-the-one-they-had | It has an answer for each case, and no other that gives trust |
|  | web/developers/coming-back/is-it-the-one-they-had | It is another: the work stays with the one that is gone, on hold |
| work whose worktree is gone > says so on its row and on its page, with Retry when its branch is there to go on from | web/developers/coming-back/work-without-its-worktree | Its row says so, and has Retry |
|  | web/developers/coming-back/work-without-its-worktree | Its page says so too, and the work can go on from there |
|  | web/developers/coming-back/work-without-its-worktree | With Retry the work goes on, and its session still tells what happened |

## packages/server/test/repositories/come-back.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a new copy of a repository > may be one the human trusted, and never one they did not: that may be a stranger’s | server/developers/coming-back/which-one-it-may-be | One that they did not trust may be a stranger's, and is not named |
| a new copy of a repository > may be the one that was at its place, or else the one where most is unfinished | server/developers/coming-back/which-one-it-may-be | In the folder "\<folder>" it may be "\<id>" |
| a new copy of a repository > is none of them when it brought work of its own: that is not mixed with another’s | server/developers/coming-back/which-one-it-may-be | A new copy that brought work of its own is none of them, so that nothing gets mixed |
| a new copy of a repository > may be one that never had a remote only at its place, and when it has none either | server/developers/coming-back/which-one-it-may-be | At another place it is not named |
|  | server/developers/coming-back/which-one-it-may-be | At its place it is named once the new copy has no remote either |
| a new copy of a repository > may be one that got its remote long after T-Flow was opened in it | server/developers/coming-back/which-one-it-may-be | One that got its remote long after T-Flow was opened in it is known by that |
| a new copy of a repository > is not said to be one whose disk may only be slow, nor taken for it | server/maintainers/repositories/a-disk-that-does-not-answer | A new copy is not said to be the one on that disk, nor taken for it |
| the answer that a new copy is one of the board > gives it all that one had, and nothing before it | server/developers/coming-back/the-humans-answer | The new copy gets all that the old one had |
| the answer that a new copy is one of the board > is believed of the copy that is there when it comes, not of the one that was shown | server/developers/coming-back/the-humans-answer | It is not believed of another repository that has come to the place of the new copy |
| the answer that a new copy is one of the board > is not believed once the copy that was gone is at its place again | server/developers/coming-back/the-humans-answer | It is not believed once the old copy is at its place again, and T-Flow asks something else then |
| the answer that a new copy is one of the board > is for one copy alone, though two are said to be it at the same moment | server/maintainers/coming-back/answers-at-the-same-moment | Of two copies that are said to be the same repository, one is |
| the answer that a new copy is one of the board > and the other answer, given at the same moment, are not both taken | server/maintainers/coming-back/answers-at-the-same-moment | The first answer about a copy is the only one, and whoever opens T-Flow there meanwhile gets that repository |
| the answer that a new copy is one of the board > leaves everything as it was when it cannot be kept | server/maintainers/coming-back/answers-at-the-same-moment | The disk is full when a new copy is said to be one of the board |
| the answer that a new copy is one of the board > makes a stranger of the old copy, should that turn up again | server/developers/coming-back/the-humans-answer | The old copy is a stranger, should it turn up again |
| a repository whose place is called something else now > by the case of its letters alone > is trusted there as it was, and its agents go on in their worktrees | server/developers/coming-back/called-something-else | The case of its letters: its agents go on where their worktrees are now |
| a repository whose place is called something else now > by the case of its letters alone > is not put on the board twice, when T-Flow is opened there at once | server/developers/coming-back/called-something-else | The case of its letters: it is not put on the board twice when T-Flow is opened there at once |
| a repository whose place is called something else now > by the case of its letters alone > is found so by a server that starts | server/developers/coming-back/called-something-else | The case of its letters: the next server finds it so, and none of its agents is lost |
| a repository whose place is called something else now > since a link leads to where it was moved > is trusted there as it was, and its agents go on in their worktrees | server/developers/coming-back/called-something-else | A link leads to where it was: its agents go on where their worktrees are now |
| a repository whose place is called something else now > since a link leads to where it was moved > is not put on the board twice, when T-Flow is opened there at once | server/developers/coming-back/called-something-else | A link leads to where it was: it is not put on the board twice when T-Flow is opened there at once |
| a repository whose place is called something else now > since a link leads to where it was moved > is found so by a server that starts | server/developers/coming-back/called-something-else | A link leads to where it was: the next server finds it so, and none of its agents is lost |
| a repository whose place is called something else now > and was never trusted, is one repository all the same, and still not trusted | server/developers/coming-back/called-something-else | One that was never trusted is one repository all the same, and still not trusted |
| a repository whose place is called something else now > is not called by the name of another on the board, though a link leads there | server/developers/coming-back/called-something-else | Each stays what it is called, and whoever opens T-Flow by the link gets the one that it leads to |
| a repository whose place is called something else now > gets one worktree when its work is retried, and not one more each time | server/developers/coming-back/called-something-else | Its work gets one worktree when it is made anew, and not one more each time |
| a repository whose folder was moved > is known by its mark. Nothing in it is changed before it is trusted there | server/developers/coming-back/moved | What git has of a worktree is mended only then |
| a repository whose folder was moved > has its worktrees outside of it with it too, and none of another repository | server/developers/coming-back/moved | git is told where it is now of each worktree of its own, and nothing is changed in any other |
| a repository whose folder was moved > is itself wherever the human trusted it: a copy of the folder is another repository | server/developers/coming-back/moved | While the first is there, a copy of its folder is another repository |
|  | server/developers/coming-back/moved | While the first is on a disk that is not plugged in, a copy is taken for it, until that is back |
| a repository whose folder was moved > is known once its old disk has been silent for long, and holds up no start until then | server/maintainers/repositories/a-disk-that-does-not-answer | A repository that was moved from there is known once the disk says that it is gone, and holds up no start |
| a repository whose folder was moved > is not put in two places, when the human says it is another copy as it is opened | server/maintainers/coming-back/answers-at-the-same-moment | It is said to be a new copy at the moment that T-Flow is opened where it was moved to |
| a repository whose folder was moved > goes nowhere while T-Flow refuses to open it there | server/developers/coming-back/moved | It stays where the board has it while T-Flow refuses to open it at the new place |
| a repository whose folder was moved > is trusted there by the mark it has, so that a kill in between loses nothing | server/maintainers/coming-back/answers-at-the-same-moment | The server is killed when a repository is trusted at the place that it was moved to |
| a repository whose folder was moved before there was one board > has the worktrees that moved along again, once the human trusts it there | server/developers/coming-back/moved-before-one-board | They are found where they moved along, and nothing in them is touched before |
| a repository whose folder was moved before there was one board > takes nothing that git does not have as that very worktree | server/developers/coming-back/moved-before-one-board | Files that git does not have as that very worktree are not taken for it |
| a repository whose folder was moved before there was one board > lays no hand on a worktree of another repository, though its board names that | server/developers/coming-back/moved-before-one-board | No hand is laid on the worktree of another repository, though a stranger's board names that |

## packages/server/test/repositories/repositories.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a repository on the board > is the copy that was trusted: a new clone in its place is another one | server/developers/repositories/which-copy-it-is | A new clone in its place is another repository, and is not trusted |
| a repository on the board > is not another copy that was put in its place, though that has a mark of its own | server/developers/repositories/which-copy-it-is | So is another copy that the human trusts, when that is put in its place |
| a repository on the board > is taken up once it is there again, and its agents were let go when it went | server/maintainers/repositories/as-they-come-and-go | The agents of one that goes are let go once, and its work is taken up when it is back |
| a repository on the board > is seen from its main checkout when the worktree it was opened in is gone | server/developers/repositories/which-copy-it-is | From its main checkout, once the worktree is gone that T-Flow was opened in |
| a repository on the board > is seen from any other checkout there is, when it has no main one: a bare repository | server/developers/repositories/which-copy-it-is | From any other there is, when it is a bare repository and has no main checkout |
| a repository on the board > is never seen from the worktree of an agent, whoever types t-flow start in it | server/developers/repositories/which-copy-it-is | Never from the worktree of an agent, though somebody opens T-Flow in it |
| a repository on the board > is one repository, however the letters of its folder are typed | server/developers/repositories/which-copy-it-is | The human types its name in other letters, where the disk takes the two for one |
| a repository on the board > gives new trust one mark, though it is said twice at the same moment | server/developers/repositories/which-copy-it-is | To say it several times at the same moment is to say it once |
| a folder that is asked for > is in no repository when it is not there, or is a file. One that is closed to us is an error | server/maintainers/repositories/errors-are-no-answer | What comes of asking for the repository of a folder |
| a passing error > is not taken for another copy: the repository is not put on the board twice | server/maintainers/repositories/errors-are-no-answer | A repository whose mark cannot be read now is not taken for another copy |
| a passing error > is not taken for a repository that had no board: that would be left behind | server/maintainers/repositories/errors-are-no-answer | A repository whose old board cannot be read now is not opened without it |
| a repository with something that only looks like a file > is opened without waiting for it, and what T-Flow writes there is a file | server/maintainers/repositories/errors-are-no-answer | Pipes lie where T-Flow reads and writes files of its own |
| a folder whose .git leads into a repository of the developer’s > is none of its checkouts: that repository is still seen from its own | server/developers/repositories/which-copy-it-is | Nor from a folder that only says that it is one of its checkouts |
| a disk that does not answer > for a few seconds fails no agent that was to start: it starts once the disk is back | server/maintainers/repositories/a-disk-that-does-not-answer | An agent that is to start there waits, and starts once the disk answers |
|  | server/maintainers/repositories/a-disk-that-does-not-answer | Where the repository goes meanwhile, nothing fails, and the agent is put off |
| a disk that does not answer > while git looks at a worktree fails no agent either: git is asked again | server/maintainers/repositories/a-disk-that-does-not-answer | git is asked again when it takes too long over a worktree |
| a disk that does not answer > has been silent for as long as somebody looked, and not for the night that a Mac slept | server/maintainers/repositories/a-disk-that-does-not-answer | The seconds count in which somebody looked, and not the night that a Mac slept |
| a disk that does not answer > to git alone is an error after a few times: an agent does not wait for ever | server/maintainers/repositories/a-disk-that-does-not-answer | Where git alone does not answer, that is an error after a few times, and no agent waits for ever |
| a disk that does not answer > holds up neither the others nor its own agents, and takes nothing new meanwhile | server/maintainers/repositories/a-disk-that-does-not-answer | The other repositories go on, and it keeps its agents, but may not be changed |
| whose work is shown as it stands > is that of what is trusted and there. While nothing is, it is that of the rest | server/maintainers/repositories/as-they-come-and-go | Work is on hold unless its repository is there and trusted, or agents run in none |
| two folders whose names differ in nothing but their letters’ case > get two ids that no disk takes for one: agents read the files of their own alone | server/maintainers/repositories/ids | Names that differ only in the case of their letters get a number |
| a folder with no words for a name in it > still has an id that is one word in an address | server/maintainers/repositories/ids | Whatever is no letter and no number is a hyphen, and a name that is nothing else is "repository" |

## packages/server/test/repositories/typed-folder.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a folder that was typed into the app > is the whole path that it stands for: /code/ledger | server/developers/adding-a-repository/a-folder-as-it-is-typed | "/code/ledger" is /code/ledger |
| a folder that was typed into the app > is the whole path that it stands for: ~/code/ledger | server/developers/adding-a-repository/a-folder-as-it-is-typed | "~/code/ledger" is /home/dana/code/ledger |
| a folder that was typed into the app > is the whole path that it stands for: ~ | server/developers/adding-a-repository/a-folder-as-it-is-typed | "~" is /home/dana |
| a folder that was typed into the app > is the whole path that it stands for: /code/~/ledger | server/developers/adding-a-repository/a-folder-as-it-is-typed | "/code/~/ledger" is /code/~/ledger |
| a folder that was typed into the app > is refused where it could be any folder, or none: "" | server/developers/adding-a-repository/a-folder-as-it-is-typed | What could be any folder, or none, is refused: nothing at all |
| a folder that was typed into the app > is refused where it could be any folder, or none: "code/ledger" | server/developers/adding-a-repository/a-folder-as-it-is-typed | What could be any folder, or none, is refused: a path from no beginning |
| a folder that was typed into the app > is refused where it could be any folder, or none: "./ledger" | server/developers/adding-a-repository/a-folder-as-it-is-typed | What could be any folder, or none, is refused: a path from this folder, wherever |
| a folder that was typed into the app > is refused where it could be any folder, or none: "~sam/ledger" | server/developers/adding-a-repository/a-folder-as-it-is-typed | What could be any folder, or none, is refused: the home of somebody else |
| a folder that was typed into the app > is refused where it could be any folder, or none: "$HOME/ledger" | server/developers/adding-a-repository/a-folder-as-it-is-typed | What could be any folder, or none, is refused: a variable of a shell |
| a folder that was typed into the app > is refused where it could be any folder, or none: "/code/led\u0000ger" | server/developers/adding-a-repository/a-folder-as-it-is-typed | What could be any folder, or none, is refused: a path that ends in the middle |

## packages/server/test/repositories/workplaces.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| where an agent that is to start works > is the worktree of its work, for as long as that is there | server/developers/worktrees/where-an-agent-works | It goes to the worktree of its work, for as long as that is there |
| where an agent that is to start works > is one made for it now, when no agent was ever on it and there is none | server/developers/worktrees/where-an-agent-works | Work that no agent has begun gets a worktree now, from the current commit of the repository |
| where an agent that is to start works > is nowhere while its repository is not there: nothing is made then | server/developers/worktrees/where-an-agent-works | It is put off while its repository is not there, and nothing is made |
| work at a gate, whose agent the human writes to > has its worktree made anew for that, as failed work has for a Retry | server/developers/worktrees/where-an-agent-works | It is made anew only when it is gone |
| work at a gate, whose agent the human writes to > is all that is looked at: other work says itself what is gone, and has Retry | server/developers/worktrees/where-an-agent-works | A message has nothing made for it: the work says itself what is gone, and has Retry |
| work at a gate, whose agent the human writes to > is not told to use Retry, which there is none of at a gate | server/developers/worktrees/where-an-agent-works | Whoever is to start there is told so, and not to use Retry |
| failed work that is tried again > goes on where it was, or anew from its branch, or not at all | server/developers/worktrees/where-an-agent-works | It goes on where it was, or in a worktree made anew |
|  | server/developers/worktrees/where-an-agent-works | It does not go on when its branch is gone too |
| failed work that is tried again > says where its branch is checked out, when that is in the developer’s own way | server/developers/worktrees/where-an-agent-works | It does not go on while the human has its branch checked out, and says where |
| failed work that is tried again > says what git says when it cannot be made | server/developers/worktrees/where-an-agent-works | It says what git says, when git cannot make it |
| failed work that is tried again > is not looked at unless it has failed: nothing is made for a Retry that is refused | server/developers/worktrees/where-an-agent-works | Its agent is at work |
| agents that an earlier server left at work > are lost where their worktree is, and no others are | server/developers/worktrees/where-an-agent-works | Those are lost that were at work or asked, and whose worktree is gone |

## packages/server/test/repositories/change-guard.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a request that changes something > about work asks the repository of that, and no other | server/maintainers/repositories/what-a-request-may-change | One that changes a piece of work |
| a request that changes something > about repository asks the repository of that, and no other | server/maintainers/repositories/what-a-request-may-change | One that changes something in the repository |
| a request that changes something > about work-to-remove asks the repository of that, and no other | server/maintainers/repositories/what-a-request-may-change | One that changes the board, to take a piece of work off it |
| a request that changes something > about anywhere asks the repository of that, and no other | server/maintainers/repositories/what-a-request-may-change | One that changes nothing in any repository |
| a request that changes something > about work or a repository that is not on the board is refused | server/maintainers/repositories/what-a-request-may-change | One that names what is not on the board is refused |

## packages/server/test/workspace/worktree-keeper.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what is at the path of a worktree > is ours only when it is a worktree of this very repository | server/maintainers/worktrees/places-of-worktrees | What T-Flow makes of a place |
| two repositories whose worktrees go to one folder > never get the same path, though they ask for it at the same moment | server/maintainers/worktrees/places-of-worktrees | Several repositories may have their worktrees in one folder, and ask for the same one at the same moment |
| work whose worktree is gone > gets it anew from its branch, with what was committed there | server/developers/worktrees/from-its-branch | It is where it was, with what was committed on the branch |
| work whose worktree is gone > gets it from the branch as it was pushed, and none when that is nowhere | server/developers/worktrees/from-its-branch | In a new clone it is made from the branch as that was pushed |
|  | server/developers/worktrees/from-its-branch | Where the branch is nowhere there is nothing to make it from |
| work whose worktree is gone > gets it from its branch too when its agent had another one checked out there | server/developers/worktrees/from-its-branch | The agent had another branch checked out, which stays as it is |
| work whose worktree is gone > gets one beside it when it was on no branch: git alone still leads to what was committed there | server/developers/worktrees/what-is-left-of-the-old-one | So does the way to a commit that is on no branch, which git alone knows by the old worktree |
| work whose worktree is gone > gets one beside it when the developer had git lock it, as for a disk that comes and goes | server/developers/worktrees/what-is-left-of-the-old-one | So does a worktree that the human had git lock, as for a disk that comes and goes |
| work whose worktree is gone > gets it when its branch was being rebased there | server/developers/worktrees/from-its-branch | The agent was in the middle of a rebase of its branch, which git still knows by the old worktree |
| work whose worktree is gone > is in nobody’s way: new work gets a worktree though git still has the deleted one there | server/maintainers/worktrees/places-of-worktrees | A deleted worktree is in nobody's way, though git still has it on its list |
| work whose worktree is gone > leaves alone whatever lies at its place, and gets another | server/developers/worktrees/what-is-left-of-the-old-one | Files that still lie at its place stay as they are |
| work whose worktree is gone > takes nothing from a worktree on a disk that is not plugged in: it is all there once that is back | server/developers/worktrees/what-is-left-of-the-old-one | What was on a disk that is not plugged in is all there once that is back |
| work whose worktree is gone > does not go to where its branch is checked out by the developer: they work there | server/developers/worktrees/from-its-branch | The human has the branch checked out in \<where> |
|  | server/developers/worktrees/from-its-branch | The agent of other work has it checked out |
| work whose worktree is gone > gets back the one that was made for it when nobody could say so any more | server/developers/worktrees/from-its-branch | A server made it, and was cut off before the board could say so |
|  | server/developers/worktrees/from-its-branch | T-Flow is asked for it twice at the same moment |
| what other work on the board has > is not given out again while it is gone: a branch, or a place | server/maintainers/worktrees/places-of-worktrees | The branch and the place of other work are not given out again while they are gone |
| the files of a worktree whose repository was deleted > are cut off, also when git has another worktree by the name they had | server/maintainers/worktrees/places-of-worktrees | Files of a repository that was deleted are cut off, though git has another worktree by their name |

## packages/server/test/workspace/remote-address.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| two remotes > lead to the same repository, however each is written | server/developers/coming-back/addresses-of-remotes | "\<address>" leads to quietloop/switchyard on GitHub |
| two remotes > lead to different ones when the host, the owner or the name is another | server/developers/coming-back/addresses-of-remotes | "\<address>" does not, since \<why> |
| two remotes > that are paths lead to the folder they name, from the repository that has them | server/developers/coming-back/addresses-of-remotes | "\<one>" in \<its repository>, and "\<other>" in \<the other>: \<they are> |

## packages/server/test/workspace/repository.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the git folder of a repository > is what git says it is, spaces and all | server/maintainers/repositories/errors-are-no-answer | It has a space in its name |
| the git folder of a repository > is not guessed under a git too old to say it: such a git prints the option back | server/maintainers/repositories/errors-are-no-answer | git is too old to say it, and prints back what it was asked |
| a folder of no repository > is known by git’s saying so, and by no other failure of git | server/maintainers/repositories/errors-are-no-answer | git fails with "\<words>" |

## packages/web/test/stores/add-repository/add-repository-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the folder of a repository to add > begins next to the repository you are in, or in your home when there is none | web/developers/adding-work/repository-takes-no-work | The form offers to add it, and looks for it next to the repository that T-Flow is in |
|  | web/developers/repositories/no-repository-yet | It asks for the folder of a repository, beginning in the home of the human |
| the folder of a repository to add > is sent without the space around it, and not while there is nothing in the box | web/developers/adding-a-repository/what-comes-of-adding-one | The space around it is left out |
|  | web/developers/adding-a-repository/what-comes-of-adding-one | Nothing is sent while there is no folder in the box |
| a repository that was added > leaves the tab in the one it was in, though that was only the only one | web/developers/adding-a-repository/from-the-add-work-form | Once they do, the form has it picked, with what was written there |
| a repository that was added > is told of before anything else, when its board was moved or a file is not read | web/developers/adding-a-repository/what-comes-of-adding-one | The work goes to the repository once the human has read what T-Flow says of it |
| a repository that was added > is told of no flow that is missing: the form and the board say so themselves | web/developers/adding-a-repository/what-comes-of-adding-one | That no flow is for the repository is not told there: the form says so itself |
| a repository that was added > changes nothing in the form when the question was shut meanwhile, and is on the board | web/developers/adding-a-repository/what-comes-of-adding-one | The repository is on the board all the same |
| a repository that was added for the work being written > is where it goes, though it turns out to be one of the board that has come back | web/developers/adding-a-repository/what-comes-of-adding-one | It does so where the repository turns out to be one of the board that has come back |
| a repository that was added for the work being written > stays picked: once its folder is gone the work goes nowhere, and not back | web/developers/adding-a-repository/what-comes-of-adding-one | It stays picked: the work goes nowhere when it is gone, and not back to where it was |
| a repository that was added for the work being written > is not waited for after Not now, though it is trusted elsewhere meanwhile | web/developers/adding-a-repository/what-comes-of-adding-one | After "Not now" it is waited for no more, though the human trusts it elsewhere meanwhile |
| the keys, while a repository is being added over the form > are for the question on top | web/developers/adding-a-repository/from-the-add-work-form | The Escape key shuts the question for the folder alone, and the form after that |

## packages/web/test/stores/repositories/several-repositories.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the repository the app was opened in > is taken out of the address, and nothing else of that is | web/developers/repositories/the-one-t-flow-was-opened-in | The repository is taken out of the address, and nothing else is |
| the repository the app was opened in > is none when it is one the server does not know, and there are several | web/developers/repositories/the-one-t-flow-was-opened-in | One that T-Flow does not know is as good as none |
| the repository the app was opened in > keeps what was read of it when everybody is told how the board stands | web/developers/repositories/the-one-t-flow-was-opened-in | What T-Flow tells of the board as a whole leaves what the app knows of its own repository |
| work of a repository that is not there > is on hold from when it goes until it is back: no agent works, and nothing can be done | web/developers/repositories/not-there-in-the-app | It goes and comes back while the board is open |
| work of a repository that is not there > can be taken off the board from its page, and that is all | web/developers/repositories/not-there-in-the-app | It can be discarded meanwhile, which work in a repository that is not trusted cannot |
| the question whether to trust > is left for later and asked again, where there is another repository | web/developers/repositories/not-trusted-yet | "Not now" leaves the human their board, and the repository as it was |
|  | web/developers/repositories/not-trusted-yet | "Not trusted yet" in the top bar asks again |
| the question whether to trust > of a repository elsewhere is answered for that one | web/developers/repositories/not-trusted-yet | The row of its work has a button that asks about that repository |
|  | web/developers/repositories/not-trusted-yet | Its work goes on once the human trusts it |
| a repository that may be one of the board, come back in a new copy > is asked about with what waits in the other one | web/developers/coming-back/is-it-the-one-they-had | The unfinished work of the other one is counted: \<count> |
| a repository that may be one of the board, come back in a new copy > is trusted as one of its own, or as the other one: only that answer names it | web/developers/coming-back/is-it-the-one-they-had | Only the answer that it is the other one names that one to T-Flow: \<answer> |
| a repository that may be one of the board, come back in a new copy > is the other one from then on, in this tab and after a reload of it | web/developers/coming-back/is-it-the-one-they-had | The tab is in the other one from then on, and after it was loaded again |
| flows that are for some repositories alone > are offered for work there, the default first or else the first of the file | web/developers/repositories/flows-of-each | The default is followed where it is for the repository, or else the first that is |
|  | web/developers/repositories/flows-of-each | A flow that the human picked is not taken along to a repository that it is not for |
|  | web/developers/flows/flows-for-some-repositories | The empty board draws the flow that work here would follow |
| flows that are for some repositories alone > leave a repository with none: nothing starts there, and it is said why | web/developers/repositories/flows-of-each | The form opens for the sake of the others, and work can start once one of them is picked |
|  | web/developers/flows/flows-for-some-repositories | The empty board says so, and offers to add one, as when there is none at all |
| flows that are for some repositories alone > keep the form shut where none is for any repository that takes work | web/developers/repositories/flows-of-each | The form does not open where no repository that takes work has a flow |
| flows that are for some repositories alone > are said to be so, with the names that T-Flow knows no repository by | web/developers/repositories/flows-of-each | A name that T-Flow does not know may be misspelled, or still to come |
| new work > goes to the repository it is opened in, or to the one that is picked | web/developers/repositories/where-new-work-goes | It has that one, and the others are there to pick |
|  | web/developers/repositories/where-new-work-goes | It is the one that is checked out there, and not where T-Flow is opened |
|  | web/developers/repositories/where-new-work-goes | The work goes to another that the human picked |
| new work > waits for one to be picked where the app was opened in none that takes work | web/developers/repositories/where-new-work-goes | T-Flow is opened in one that the human does not trust yet: that one is not offered |
| new work > tells two repositories of the same name apart by their ids | web/developers/repositories/where-new-work-goes | Two of the same name are told apart by what T-Flow calls them |
