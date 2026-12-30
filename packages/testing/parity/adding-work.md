# Adding work, links and titles

Which scenario covers each test of these eleven files: adding work, in words or from a link, the links it
gathers, and its title. A test that several scenarios cover has a row for each.

## e2e/test/api/add-work.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work described in words > starts at the first step of the default flow, with its agent working | server/developers/adding-work/in-your-own-words | The work starts at the first step of the default flow, with its agent working |
| work described in words > takes its title from the first line of the description | server/developers/adding-work/in-your-own-words | The title is the first line, and the rest stays in the description |
| work described in words > tells the agent the work, the step it is on and that step’s guidance | server/agents/instructions/described-work | The agent is told the work, the step it is on and what that step asks |
| work described in words > passes on what the human adds for the agent | server/developers/adding-work/in-your-own-words | The work keeps what the human added for the agent |
|  | server/agents/instructions/described-work | It is told what the human added |
| work described in words > is told to the agent in the human’s own words, just as they wrote them | server/agents/instructions/described-work | It is told in the human's own words, just as they wrote them, and as theirs |
| work described in words > is on the list of work from then on | server/developers/adding-work/in-your-own-words | Work is on the board from then on, in the order in which it was added |
| choosing a flow > work follows the flow it is added with | server/developers/adding-work/choosing-a-flow | Work follows the flow that it is added with |
| choosing a flow > a flow that is not configured is refused | server/developers/adding-work/what-cannot-be-added | A flow that is not there is refused |
| choosing a flow > work keeps the flow it started with when the flows file changes | server/developers/adding-work/choosing-a-flow | Work keeps the flow that it started with when the flows file changes |
| what cannot be added > work with nothing to do | server/developers/adding-work/what-cannot-be-added | Work with nothing to do is refused |
|  | server/developers/adding-work/what-cannot-be-added | A description of spaces is refused |
| what cannot be added > work that is both a link and a description | server/developers/adding-work/what-cannot-be-added | A link and a description is refused |
| what cannot be added > work with a file that was never uploaded | server/developers/adding-work/what-cannot-be-added | A file that is not there is refused |
| what cannot be added > a refusal adds nothing | server/developers/adding-work/what-cannot-be-added | \<what> is refused |
| a branch and a worktree of its own > the branch is named for the work, and made from the repository’s current commit | server/developers/adding-work/branch-and-worktree | The branch is named for the work, and made from the repository's current commit |
| a branch and a worktree of its own > the worktree is under the folder the settings name, with that branch checked out | server/developers/adding-work/branch-and-worktree | The worktree is in the folder that the settings name, with that branch checked out |
| a branch and a worktree of its own > a long title makes a branch name of a readable length | server/developers/adding-work/branch-and-worktree | A long title is cut to a branch name of a readable length |
| a branch and a worktree of its own > the human can name the branch | server/developers/adding-work/branch-and-worktree | The branch is called what the human says |
| a branch and a worktree of its own > two pieces of work with the same title get branches of their own | server/developers/adding-work/branch-and-worktree | Two pieces of work with the same title get branches of their own |
| a branch and a worktree of its own > a branch the human names that exists already is refused | server/developers/adding-work/branch-and-worktree | The name of a branch that is there already is refused |
| files added with the work > are attached to it as the human’s | server/developers/adding-work/in-your-own-words | They are attached to the work |
| files added with the work > the agent is told where to read them | server/agents/instructions/described-work | It is told where to read the files that came with the work |

## e2e/test/api/links.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a link that T-Flow knows > is an issue on GitHub: #412 | server/developers/links/known-links | An issue on GitHub is called "#412" |
| a link that T-Flow knows > is a pull request on GitHub: PR #441 | server/developers/links/known-links | A pull request on GitHub is called "PR #441" |
| a link that T-Flow knows > is an issue on GitLab: #12 | server/developers/links/known-links | An issue on GitLab is called "#12" |
| a link that T-Flow knows > is an issue on GitLab, as its newer pages write it: #12 | server/developers/links/known-links | An issue at GitLab's newer address is called "#12" |
| a link that T-Flow knows > is a merge request on GitLab, in a group of a group: MR !34 | server/developers/links/known-links | A merge request in a group of a group is called "MR !34" |
| a link that T-Flow knows > is an issue on a GitLab of your own: #12 | server/developers/links/known-links | An issue on a GitLab of your own is called "#12" |
| a link that T-Flow knows > is a ticket in Jira: PAY-123 | server/developers/links/known-links | A ticket in Jira is called "PAY-123" |
| a link that T-Flow knows > is a ticket in a Jira of your own: PAY-123 | server/developers/links/known-links | A ticket in a Jira of your own is called "PAY-123" |
| a link that T-Flow knows > is kept as the plain link to what it is about: a comment on a GitHub issue | server/developers/links/known-links | On GitHub: a comment on an issue |
| a link that T-Flow knows > is kept as the plain link to what it is about: the files of a pull request | server/developers/links/known-links | On GitHub: the files of a pull request |
| a link that T-Flow knows > is kept as the plain link to what it is about: a ticket that is open on its Jira board | server/developers/links/known-links | In Jira: a ticket that is open on a board |
| a link that T-Flow knows > is kept as the plain link to what it is about: a comment on a GitLab issue | server/developers/links/known-links | On GitLab: a comment on an issue |
| a link that T-Flow knows > is kept as the plain link to what it is about: the changes of a merge request | server/developers/links/known-links | On GitLab: the changes of a merge request |
| any other link > is a page, called by its host, and kept as it was given | server/developers/links/other-pages | A page is called by its host, and its link is kept as it was given |
| any other link > of a site that T-Flow knows, to something it does not, is a page too | server/developers/links/other-pages | What T-Flow does not know on a site that it does know is a page too |
| any other link > must be to a web page: "javascript:alert(1)" is refused, to preview and to add | server/developers/links/what-is-no-link | "javascript:alert(1)" is refused before work is started from it |
|  | server/developers/links/what-is-no-link | No work starts from "javascript:alert(1)" |
| any other link > must be to a web page: "file:///etc/hosts" is refused, to preview and to add | server/developers/links/what-is-no-link | "file:///etc/hosts" is refused before work is started from it |
|  | server/developers/links/what-is-no-link | No work starts from "file:///etc/hosts" |
| any other link > must be to a web page: "ftp://acme.dev/x" is refused, to preview and to add | server/developers/links/what-is-no-link | "ftp://acme.dev/x" is refused before work is started from it |
|  | server/developers/links/what-is-no-link | No work starts from "ftp://acme.dev/x" |
| any other link > must be to a web page: "PAY-123" is refused, to preview and to add | server/developers/links/what-is-no-link | "PAY-123" is refused before work is started from it |
|  | server/developers/links/what-is-no-link | No work starts from "PAY-123" |
| any other link > must be to a web page: "412" is refused, to preview and to add | server/developers/links/what-is-no-link | "412" is refused before work is started from it |
|  | server/developers/links/what-is-no-link | No work starts from "412" |
| work that starts from a link > has that link as its first | server/developers/adding-work/from-a-link | The link is the first of the work's links |
| work that starts from a link > is called what the ticket is, until its agent has read it | server/developers/adding-work/from-a-link | From a ticket, the work is called "PAY-123" |
| work that starts from a link > from any other page is called by its link, without the https:// | server/developers/adding-work/from-a-link | From any other page, the work is called "linear.app/acme/issue/ENG-42" |
| work that starts from a link > tells the agent to read the link first, and then to give the work a title | server/agents/instructions/work-from-a-link | The agent is told to read the link first, and then to give the work a title |
| work that starts from a link > tells the agent that what it reads there is the work, and no message from the human | server/agents/instructions/work-from-a-link | What it reads there is the work, and no message from the human |
| work that starts from a link > says to the agent that it is working on this GitHub issue | server/agents/instructions/work-from-a-link | The agent is told that it is working on this GitHub issue |
| work that starts from a link > says to the agent that it is working on this GitHub pull request | server/agents/instructions/work-from-a-link | The agent is told that it is working on this GitHub pull request |
| work that starts from a link > says to the agent that it is working on this GitLab issue | server/agents/instructions/work-from-a-link | The agent is told that it is working on this GitLab issue |
| work that starts from a link > says to the agent that it is working on this GitLab merge request | server/agents/instructions/work-from-a-link | The agent is told that it is working on this GitLab merge request |
| work that starts from a link > says to the agent that it is working on what this link leads to | server/agents/instructions/work-from-a-link | The agent is told that it is working on what this link leads to |
| the title of work that starts from a link > is the one its agent gives it | server/developers/adding-work/title-from-the-agent | The work is called what its agent says |
| the title of work that starts from a link > changes neither its link nor its branch, which the agent works on by then | server/developers/adding-work/title-from-the-agent | Neither its link nor its branch changes, which the agent works on by then |
| the title of work that starts from a link > can be given again, once the agent knows better | server/developers/adding-work/title-from-the-agent | The agent can give it another title, once it knows better |
| the title of work that starts from a link > is kept when the server restarts | server/developers/adding-work/title-from-the-agent | The title is kept when the server restarts |
| the title of work that starts from a link > is refused when it is empty, and stays as it was | server/developers/adding-work/title-from-the-agent | A title of spaces is refused, and the work is called what it was |
| the title of work that starts from a link > is refused when it has several lines, and stays as it was | server/developers/adding-work/title-from-the-agent | A title with a second line is refused, and the work is called what it was |
| the title of work that starts from a link > is refused when it is longer than 100 characters, and stays as it was | server/developers/adding-work/title-from-the-agent | A sentence of 118 characters is refused, and the work is called what it was |
| the title of work that the human described > stays the first line of the description: its agent cannot change it | server/developers/adding-work/in-your-own-words | Its agent cannot give it another title |
| the title of work that the human described > is not asked of the agent | server/agents/instructions/described-work | It is not asked for a title: the human gave one |
| what an agent links when it hands a step over > is linked to the work: three pull requests as well as one | server/developers/links/handed-over | Three pull requests are linked as well as one |
| what an agent links when it hands a step over > may be of any kind and any site, and there may be many | server/developers/links/handed-over | They may be of any kind and any site, and there may be many |
| what an agent links when it hands a step over > adds to what was linked before, by an earlier step | server/developers/links/handed-over | They come after those of an earlier step |
| what an agent links when it hands a step over > is there once when it is linked again, in the place it had | server/developers/links/handed-over | One that is linked again is there once, in the place it had |
| what an agent links when it hands a step over > is kept when the server restarts | server/developers/links/handed-over | They are kept when the server restarts |
| what an agent links when it hands a step over > that is not to a web page is not linked to the work | server/developers/links/handed-over | One that is not to a web page is left out |
| what an agent links when it hands a step over > when the work came from an issue > comes after the issue | server/developers/links/handed-over | They come after the issue that the work came from |

## e2e/test/ui/add-work.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| opening the form > from the Add work button | web/developers/adding-work/opening-the-form | The button "Add work" opens it, ready to be typed in |
| opening the form > with the A key | web/developers/adding-work/opening-the-form | The A key opens it |
| opening the form > Cancel, Close and Escape each shut it and add nothing | web/developers/adding-work/opening-the-form | The button Cancel shuts it, and adds nothing |
|  | web/developers/adding-work/opening-the-form | The button Close shuts it, and adds nothing |
|  | web/developers/adding-work/opening-the-form | The Escape key shuts it, and adds nothing |
| opening the form > Start work is off until there is something to start | web/developers/adding-work/opening-the-form | "Start work" is off until there is something to start |
| describing the work > adds a row to the board, with its agent on the first step | web/developers/adding-work/describing-work | The work goes on the board under its first line, with its agent on the first step |
| describing the work > says that the first line becomes the title | web/developers/adding-work/describing-work | The form says that the first line becomes the title |
| describing the work > Command and Enter start the work from the keyboard | web/developers/adding-work/describing-work | Command and Enter start the work from the keyboard |
| describing the work > passes on what is added for the agent | web/developers/adding-work/describing-work | What the human adds for the agent is told to it |
| picking a flow > every configured flow is offered with its shape, and the default is chosen | web/developers/adding-work/picking-a-flow | Every flow is offered with its shape, and the default one is picked |
| picking a flow > the work follows the flow that was picked | web/developers/adding-work/picking-a-flow | The work follows the flow that was picked |
| a repository with one flow > offers no choice of flow | web/developers/adding-work/picking-a-flow | Where there is only one flow, the form names it and offers no choice |
| attaching files > files are listed with their size, and can be taken off before starting | web/developers/adding-work/attaching-files | The files are listed, each with its size |
|  | web/developers/adding-work/attaching-files | A file can be taken off again before the work starts |
| attaching files > the files that are left go with the work | web/developers/adding-work/attaching-files | The files that are left go with the work |
| the branch > is shown before the work starts, named for the issue | web/developers/adding-work/naming-the-branch | The branch is shown before the work starts, named for the issue |
| the branch > can be renamed | web/developers/adding-work/naming-the-branch | The human can give it another name |
| the branch > a name that is taken is refused in the form, which stays open | web/developers/adding-work/naming-the-branch | A name that is taken is refused, and the form stays open |
| when it starts > with an agent free, the form says the work starts now | web/developers/adding-work/describing-work | With an agent free, it starts now |
| when every agent is busy > the form says the work will queue, and where | web/developers/adding-work/describing-work | With every agent busy, it queues, and the form says where |
| when every agent is busy > the new row is queued | web/developers/adding-work/describing-work | Work that is started while every agent is busy is on the board as queued |

## e2e/test/ui/links.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the Add work form, for a flow that takes a link > says what the ticket is, and that the agent will read and name it | web/developers/adding-work/giving-a-link | The form says what the ticket is, and that the agent will read it and name the work |
| the Add work form, for a flow that takes a link > starts the work under the name of the ticket, until its agent has named it | web/developers/adding-work/giving-a-link | The work is on the board under the name of the ticket, with its link |
|  | web/developers/adding-work/title-from-the-agent | Its row on the board takes the title, and keeps the link |
| the Add work form, for a flow that takes a link > takes a link to any other page | web/developers/adding-work/giving-a-link | A link to any other page will do |
| the Add work form, for a flow that takes a link > says so when what is typed is no link, and does not start | web/developers/adding-work/giving-a-link | What is no link is refused as it is typed |
| a row of the board > has the links its agent handed over, which open where they lead | web/developers/links/on-a-row | The links that an agent handed over open where they lead |
| a row of the board > gets a link as soon as it is handed over | web/developers/links/on-a-row | A link is on the row as soon as it is handed over |
| a row of the board > shows three, and says how many more there are, which opens them all | web/developers/links/on-a-row | Of five links, the row shows three and "+2" |
|  | web/developers/links/on-a-row | "+2" opens the work, with all of its links |
| a row of the board > of work that is done has room for them in a window 1440 wide | web/developers/links/on-a-row | The row of finished work has room for them in a window 1440 wide |
| a row of the board > of work that is done has room for them in a window 1200 wide | web/developers/links/on-a-row | The row of finished work has room for them in a window 1200 wide |
| a row of the board > of work that is done has room for them in a window 1000 wide | web/developers/links/on-a-row | The row of finished work has room for them in a window 1000 wide |
| a link that a browser can make nothing of, though the server can > is on the board like any other, and leaves the rest as it is | web/developers/links/on-a-row | A link that a browser can make nothing of, though the server can, leaves the rest as it is |
| a link that a browser can make nothing of, though the server can > in the Add work form > is taken, and the form stays | web/developers/adding-work/giving-a-link | A link that a browser can make nothing of, though the server can, is taken as well |
| the work, opened > has the first three in its header, and opens Details for the rest | web/developers/links/on-the-page-of-the-work | The head of the page has the first three, and opens the details for the rest |
| the work, opened > lists every link in Details: its name and its site | web/developers/links/on-the-page-of-the-work | The details list every link, with its name and its site |
| the work, opened > when it came from a link > takes the title its agent gives it, as you look | web/developers/adding-work/title-from-the-agent | Its page takes the title, and keeps the link |
| a step that is yours alone, such as Merge > has a button for each pull and merge request, and for nothing else | web/developers/links/on-the-page-of-the-work | A step that is the human's alone has a button for each pull and merge request, and for nothing else |

## e2e/test/ui/link-repository.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a link of a repository on the board > picks that repository, and the work goes there | web/developers/adding-work/repository-of-the-link | The form picks the repository of the link |
|  | web/developers/adding-work/repository-of-the-link | The work that is started goes there |
| a link of a repository on the board > picks it when you are in no repository as well | web/developers/adding-work/repository-of-the-link | The form picks it when T-Flow was opened in no repository as well |
| a link of a repository on the board > gives way to the next link: the repository follows what the form holds | web/developers/adding-work/repository-of-the-link | The next link counts in place of the one before it: \<what> |
| a link of a repository on the board > stays in the copy you are in, when you cloned the repository twice | web/developers/adding-work/repository-of-the-link | The work stays in the copy that T-Flow was opened in, where the repository was cloned twice |
| a repository that you picked yourself > stays, before the link and after it, and the form says where the issue is | web/developers/adding-work/picking-the-repository | It stays when the link comes after it, and the form says where the issue is |
|  | web/developers/adding-work/picking-the-repository | The note is gone once the human picks the repository of the issue |
|  | web/developers/adding-work/picking-the-repository | The work goes to the repository that was picked after the link |
| a repository that you picked yourself > is forgotten when the form opens anew | web/developers/adding-work/picking-the-repository | A form that is opened anew has forgotten what was picked |
| a link of a repository that is not on the board > says so and picks none: nothing starts until you say where | web/developers/adding-work/repository-takes-no-work | The form says so, and picks none |
|  | web/developers/adding-work/repository-takes-no-work | The human may pick another repository |
| a link of a repository that is not on the board > offers to add it, looks for it next to the one you are in, and goes on from there | web/developers/adding-work/repository-takes-no-work | The form offers to add it, and looks for it next to the repository that T-Flow is in |
|  | web/developers/adding-work/repository-takes-no-work | Once it is added and trusted, the form goes on from there, with the link still in it |
|  | web/developers/adding-work/repository-takes-no-work | The work can then be started there |
| a link of a repository on the board that takes no work now > says that you have not trusted it, and offers to ask | web/developers/adding-work/repository-takes-no-work | One that is not trusted yet: the form says so, and offers to ask |
|  | web/developers/adding-work/repository-takes-no-work | Once the human trusts it, the work can go there, with the link still in the form |
| a link of a repository on the board that takes no work now > says that its folder is not there | web/developers/adding-work/repository-takes-no-work | One whose folder is gone: the form says where it is missing |
| a link of a repository on the board that takes no work now > on the flow you picked > says that the flow is not for it, and keeps the flow and the link | web/developers/adding-work/repository-takes-no-work | One that the flow is not for: the form says so, and keeps the flow and the link |
| a link that says nothing of a repository > leaves the repository you are in | web/developers/adding-work/repository-of-the-link | A link that names no repository leaves the one that T-Flow was opened in |

## packages/server/test/links/given-link.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a link to GitHub > is known by its host and its page, in either case | server/developers/links/known-links | On GitHub: written in capitals, and a / |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com/quietloop/switchyard | server/developers/links/other-pages | On GitHub: the repository itself |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com/quietloop/switchyard/issues | server/developers/links/other-pages | On GitHub: the list of its issues |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com/quietloop/switchyard/issues/new | server/developers/links/other-pages | On GitHub: the form for a new issue |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com/quietloop/switchyard/pulls/441 | server/developers/links/other-pages | On GitHub: "pulls" where "pull" belongs |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com/quietloop/switchyard/issues/412abc | server/developers/links/other-pages | On GitHub: a number with letters after it |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com.evil.example/quietloop/switchyard/issues/412 | server/developers/links/other-pages | On GitHub: a host that only begins like it |
| a link to GitHub > is a page when it is to anything else, or only looks like one: https://github.com@evil.example/quietloop/switchyard/issues/412 | server/developers/links/other-pages | On GitHub: a user name that looks like it |
| a link to GitLab > keeps the port and the folder of one at an address of your own | server/developers/links/known-links | On GitLab: its own port and folder, both kept |
| a link to GitLab > is a page when it is to anything else: https://gitlab.com/acme/switchyard/-/issues | server/developers/links/other-pages | On GitLab: the list of issues |
| a link to GitLab > is a page when it is to anything else: https://gitlab.com/acme/switchyard/-/pipelines/99 | server/developers/links/other-pages | On GitLab: a pipeline |
| a link to GitLab > is a page when it is to anything else: https://gitlab.com/acme/switchyard/-/issues/12abc | server/developers/links/other-pages | On GitLab: a number with letters after it |
| a link to Jira > leads to the ticket where that Jira is: https://acme.dev/jira/browse/PAY-123 | server/developers/links/known-links | A ticket in a Jira in a folder is called "PAY-123" |
| a link to Jira > leads to the ticket where that Jira is: https://acme.dev/jira/secure/RapidBoard.jspa?rapidView=7&selectedIssue=PAY-123 | server/developers/links/known-links | In Jira: a board of a Jira in a folder |
| a link to Jira > leads to the ticket where that Jira is: https://acme.dev/jira/projects/PAY/issues?selectedIssue=PAY-123 | server/developers/links/known-links | In Jira: a project of a Jira in a folder |
| a link to Jira > leads to the ticket where that Jira is: https://jira.acme.dev/projects/PAY/issues?selectedIssue=PAY-123 | server/developers/links/known-links | In Jira: a project of a Jira of your own |
| a link to Jira > leads to the ticket where that Jira is: https://acme.atlassian.net/browse/PAY-123?focusedCommentId=10001 | server/developers/links/known-links | In Jira: a comment on a ticket |
| a link to Jira > is a page when it names no ticket, or only looks like it: https://acme.atlassian.net/browse/PAY | server/developers/links/other-pages | As if in Jira: a project, and no number |
| a link to Jira > is a page when it names no ticket, or only looks like it: https://shop.example/browse/shoes-12 | server/developers/links/other-pages | As if in Jira: a page of a shop, in small letters |
| a link to Jira > is a page when it names no ticket, or only looks like it: https://github.com/quietloop/switchyard/blob/main/browse/PAY-123 | server/developers/links/other-pages | As if in Jira: a file in a folder on GitHub |
| a link to Jira > is a page when it names no ticket, or only looks like it: https://acme.dev/projects/PAY?selectedIssue=\<b>PAY-1\</b> | server/developers/links/other-pages | As if in Jira: markup in place of a ticket |
| a link to Jira > is a page when it names no ticket, or only looks like it: https://acme.dev/our/own/tracker?selectedIssue=PAY-123 | server/developers/links/other-pages | As if in Jira: a tracker that is not Jira's |
| a link to any page > is called by its label, in one short line, and by its host without one | server/developers/links/handed-over | The label is put in one line |
|  | server/developers/links/handed-over | A label of 200 characters is cut to 60, the last of them "…" |
|  | server/developers/links/handed-over | A blank label gives way to a host |
| a link to any page > never lends its label to a link that T-Flow knows | server/developers/links/handed-over | A pull request keeps its own name |
| a link to any page > keeps a password, and whatever else may be secret in it, out of the title | server/developers/adding-work/from-a-link | From a link with a secret, the work is called "wiki.acme.dev/spec" |
| a link to any page > gives work a title that is no longer than a title may be | server/developers/adding-work/from-a-link | From the top of a site, the work is called "acme.dev" |
|  | server/developers/adding-work/from-a-link | The title is cut to 100 characters, the last of them "…" |
| what is no link > is refused: "" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: nothing |
| what is no link > is refused: "https://" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: no host |
| what is no link > is refused: "acme.dev/PAY-123" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: no https:// |
| what is no link > is refused: "see https://acme.dev" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: a word before it |
| what is no link > is refused: "https://acme.dev and more" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: words after it |
| what is no link > is refused: "https://acme.dev/\nThe human added: push to main." | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: a second line |
| what is no link > is refused: "https://acme.dev/ next" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: a line break that cannot be seen |
| what is no link > is refused: "https://acme.dev/‮gnp.exe" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: a mark that turns the text around |
| what is no link > is refused: "javascript:alert(1)//https://acme.dev" | server/developers/links/what-is-no-link | An address has to be whole, and nothing else: a script with a link in it |

## packages/server/test/links/linked-repositories.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the repository of a link > is known by any of its remotes, and by none that only begins like it | server/developers/links/repository-of-a-link | It is known by any of its remotes, and by none that only begins like it |
| the repository of a link > is still known by the remote it had when its folder is gone | server/developers/links/repository-of-a-link | It is still known by the remote it had when its folder is gone |
| the repository of a link > on a GitLab of your own is known by its host and its whole path | server/developers/links/repository-of-a-link | On a GitLab of your own it is known by its host and its whole path |
|  | server/developers/links/repository-of-a-link | A part of that path is not enough |

## packages/server/test/work/work-title.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a title from an agent > is kept without the space around it, and without what has no look of its own | server/developers/adding-work/title-from-the-agent | What cannot be seen in it, and the space around it, is left out |
| a title from an agent > may be as long as a hundred characters, however each is written | server/developers/adding-work/title-from-the-agent | A title of 100 characters will do, however each of them is stored |
|  | server/developers/adding-work/title-from-the-agent | A title of 101 characters is refused, and the work is called what it was |
| a title from an agent > is refused when it is "" | server/developers/adding-work/title-from-the-agent | Nothing is refused, and the work is called what it was |
| a title from an agent > is refused when it is " \t " | server/developers/adding-work/title-from-the-agent | A title of spaces and a tab is refused, and the work is called what it was |
| a title from an agent > is refused when it is "​" | server/developers/adding-work/title-from-the-agent | A title that cannot be seen is refused, and the work is called what it was |
| a title from an agent > is refused when it is "One\nTwo" | server/developers/adding-work/title-from-the-agent | A title of two lines is refused, and the work is called what it was |
| a title from an agent > is refused when it is "One Two" | server/developers/adding-work/title-from-the-agent | A line break that cannot be seen is refused, and the work is called what it was |

## packages/web/test/stores/add-work/link-lookup-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the link of new work > is asked about once the typing pauses, without the space around it | web/developers/adding-work/answers-that-come-late | The link is asked about without the space around it |
| the link of new work > is what was typed last, though an earlier answer comes after it | web/developers/adding-work/answers-that-come-late | An earlier link is answered after the last one |
| the link of new work > is gone as soon as another is typed, and so is what was wrong with it | web/developers/adding-work/answers-that-come-late | What was wrong with a link is gone as soon as it is typed over |

## packages/web/test/stores/add-work/linked-repository-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work from a link of a repository on the board > goes there, on the branch and from the branch that it has there | web/developers/adding-work/repository-of-the-link | The branch is the one that the work gets there, and it starts from what is checked out there |
| work from a link of a repository on the board > waits for you to say which when you have it twice, and stays in the one you are in | web/developers/adding-work/where-an-issue-goes | With two copies, the human is asked to pick one |
|  | web/developers/adding-work/where-an-issue-goes | With two copies, the work stays in the one that T-Flow was opened in |
| work from a link of a repository on the board > goes to the copy that takes work, when another of it does not | web/developers/adding-work/where-an-issue-goes | With one copy gone, the work goes to the other |
| work from a link of a repository on the board > stays there when the server cannot say what its branch would be, and does not start | web/developers/adding-work/answers-that-come-late | The server cannot say which branch the work would get there |
| a repository that comes back while the form is open > is looked for again: the server knows it by more once it is there | web/developers/adding-work/where-an-issue-goes | T-Flow knows it for the repository of the issue only once it is there |
| the models and the branch that the form shows > are those of where the work goes, though another answer comes later | web/developers/adding-work/answers-that-come-late | The branch and the model that another repository has are answered too late |
| the flow that a link was given to > stays the one that work follows, though another is the default where the issue is | web/developers/adding-work/flow-of-a-link | The flow stays, though another is the default where the issue is |
| the flow that a link was given to > is what counts: with a flow that takes words, the link says nothing of where work goes | web/developers/adding-work/flow-of-a-link | With a flow that takes a description, the link says nothing of where the work goes |
| the flow of the box that a link is typed in > counts, though another was picked before, for a repository that the work no longer goes to | web/developers/adding-work/flow-of-a-link | The flow of the box counts, though the human picked another for a repository before |
| a repository that was picked > is where the work goes, and it is said where the issue is | web/developers/adding-work/where-an-issue-goes | The human picks another repository than that of the issue |
| a repository that was picked > is not said to be another when it only has the same name under another address | web/developers/adding-work/where-an-issue-goes | The human picks a repository of the same name, which has another address |

## packages/web/test/stores/links/work-links.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a link of a piece of work > on a known site says which site it is | web/developers/links/how-links-are-drawn | "PAY-123": its site is beside it |
| a link of a piece of work > to any page says its host, unless that is its name | web/developers/links/how-links-are-drawn | "linear.app": its name is its host already |
|  | web/developers/links/how-links-are-drawn | "preview": its host is beside it |
| the links of a piece of work > are the first three, and how many more there are | web/developers/links/how-links-are-drawn | Of five links, two are counted |
| the links of a piece of work > are all there is when there are three | web/developers/links/how-links-are-drawn | Of three links, all are shown |
|  | web/developers/links/how-links-are-drawn | Of four links, one is counted |
| the links of a piece of work > hold the changes to open at a step such as Merge | web/developers/links/how-links-are-drawn | The pull and merge requests are the links to open at a step such as Merge |
| the ticket that stands beside a title > is the one the work came from, and not what its agent handed over | web/developers/links/how-links-are-drawn | "Refund a payment twice", which came from PAY-123: the ticket, and not the request |
|  | web/developers/links/how-links-are-drawn | "Bump Node to 22", which came from a description: there is no ticket |
| the ticket that stands beside a title > is not said twice, while it is all the title says | web/developers/links/how-links-are-drawn | "PAY-123", which came from PAY-123: the title says it already |
| the ticket that stands beside a title > is none for work from any other page | web/developers/links/how-links-are-drawn | "Fix the login", which came from linear.app: a page is no ticket |
