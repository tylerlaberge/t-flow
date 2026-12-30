# Flows

Which scenario covers each test of these twelve files: the flows file, what a flow takes, which repositories
it is for, and the app without any flow. A test that several scenarios cover has a row for each.

## e2e/test/api/flows.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the flows a developer configures > are listed in the order of the file | server/developers/flows/what-a-file-holds | Each flow has stages of its own, whatever their number |
|  | server/developers/flows/what-a-file-holds | They are in that order though the id of one is a number |
| the flows a developer configures > each has its stages in order, whatever their number | server/developers/flows/what-a-file-holds | Each flow has stages of its own, whatever their number |
| the flows a developer configures > each stage has its steps, and who does each | server/developers/flows/what-a-file-holds | The steps come in the order of the file, each with who does it and what is said of it |
| the flows a developer configures > a stage may be the agent’s alone, the human’s alone, or several steps of the agent | server/developers/flows/what-a-file-holds | The steps come in the order of the file, each with who does it and what is said of it |
| the flows a developer configures > each step carries the guidance written for it | server/developers/flows/what-a-file-holds | The steps come in the order of the file, each with who does it and what is said of it |
| the flows a developer configures > one flow is the default: the one that is marked | server/developers/flows/what-a-file-holds | The default is the one that is marked |
| the flows a developer configures > with none marked, the first flow is the default | server/developers/flows/what-a-file-holds | The default is the first of the file, if none is so |
| the flows a developer configures > says which file they come from | server/developers/flows/what-a-file-holds | It names the file, and whether anything is wrong with it |
| where a request for changes returns to > a gate returns to the stage its flow names | server/developers/flows/where-changes-return-to | To the stage that the gate names, or else the one of its flow. "none" never sends it back |
| where a request for changes returns to > a gate can name a stage of its own | server/developers/flows/where-changes-return-to | To the stage that the gate names, or else the one of its flow. "none" never sends it back |
| where a request for changes returns to > a step can be one that never goes back | server/developers/flows/where-changes-return-to | To the stage that the gate names, or else the one of its flow. "none" never sends it back |
| where a request for changes returns to > an agent’s step has nowhere to return to: only a human asks for changes | server/developers/flows/where-changes-return-to | To the stage that the gate names, or else the one of its flow. "none" never sends it back |
| editing the flows file while T-Flow runs > a saved change is read without a restart | server/developers/flows/editing-the-file | A change of a flow |
| editing the flows file while T-Flow runs > a file that is not valid changes nothing, and its problems are told | server/developers/flows/editing-the-file | The flows stay as they were, and T-Flow says what is wrong |
| editing the flows file while T-Flow runs > the problem goes away once the file is valid again | server/developers/flows/editing-the-file | The problem is gone once the file is valid again |
| a developer with no flows yet > has none, and nothing is wrong with that | server/developers/flows/no-flows | There are none, and nothing is wrong |
| a developer with no flows yet > takes no work: there is no flow for it to follow | server/developers/flows/no-flows | No work can be added |
| a developer with no flows yet > reads a flows file written by hand, without a restart | server/developers/flows/editing-the-file | The first flow, written by hand |
| a flows file with no flows in it > is the same as none, and T-Flow starts | server/developers/flows/no-flows | T-Flow starts just the same on a file that says it has none |
| a flows file with no flows in it > so is one that is deleted while T-Flow runs: its flows are gone, and nothing is wrong | server/developers/flows/editing-the-file | The file is deleted, and its flows are gone with it |
| a flows file with no flows in it > work on the board keeps the flow it was added with | server/developers/flows/editing-the-file | It keeps it though the file is deleted |
| a flows file that is not valid stops the start > a file that is not YAML | server/developers/flows/files-that-are-not-valid | A file that is not YAML |
| a flows file that is not valid stops the start > a flow with no stages | server/developers/flows/flows-that-are-not-valid | A flow with no stages |
| a flows file that is not valid stops the start > a stage with no steps | server/developers/flows/flows-that-are-not-valid | A stage with no steps |
| a flows file that is not valid stops the start > a step done by neither the agent nor the human | server/developers/flows/flows-that-are-not-valid | A file is not valid that has a step of neither's |
| a flows file that is not valid stops the start > an agent’s step with no guidance | server/developers/flows/flows-that-are-not-valid | A file is not valid that has an agent's step with no guidance |
| a flows file that is not valid stops the start > a step with no name | server/developers/flows/flows-that-are-not-valid | A file is not valid that has a step with no name |
| a flows file that is not valid stops the start > two stages with the same id | server/developers/flows/flows-that-are-not-valid | Two stages with one id: both have it written |
| a flows file that is not valid stops the start > changes returned to a stage that does not exist | server/developers/flows/flows-that-are-not-valid | Changes that return to a stage that is not there |
| a flows file that is not valid stops the start > changes returned to a stage that comes after the gate | server/developers/flows/flows-that-are-not-valid | Changes that return to a stage after the gate, which the gate names |
| a flows file that is not valid stops the start > two flows marked as the default | server/developers/flows/files-that-are-not-valid | Two flows marked as the default |
| a flows file that is not valid stops the start > every problem is named at once | server/developers/flows/files-that-are-not-valid | What a flow lacks, and a rule that it breaks |
| how little a flows file needs > a flow with one stage and one step is enough | server/developers/flows/what-a-file-holds | One stage with one step is enough, and gets its ids from the names |
| how little a flows file needs > a stage without an id gets one from its name | server/developers/flows/what-a-file-holds | One stage with one step is enough, and gets its ids from the names |

## e2e/test/api/flow-input.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what a flow takes > is a link or a description, and a description when the file does not say | server/developers/flows/what-work-is-given-as | A flow takes a link or a description, and a description when it does not say |
| what a flow takes > any other word makes the file invalid, and the two it takes are named | server/developers/flows/what-work-is-given-as | Any other word is a problem, which names the two that a flow can take |
| what a flow takes > work keeps the input of its flow as it was when the work was added | server/developers/flows/editing-the-file | It keeps it as it was, whatever is changed in the file |
| a flow that takes a description > takes work described in words | server/developers/flows/what-work-is-given-as | "One-off task" takes a description |
| a flow that takes a description > refuses a link, and says what the flow takes | server/developers/flows/what-work-is-given-as | "One-off task" takes no link |
| a flow that takes a description > a refused link leaves nothing behind: no work, no branch, no worktree | server/developers/flows/what-work-is-given-as | "One-off task" takes no link |
| a flow that takes a link > takes work from an issue | server/developers/flows/what-work-is-given-as | "From an issue" takes a link, be it of a GitHub issue |
| a flow that takes a link > refuses a description, and says what the flow takes | server/developers/flows/what-work-is-given-as | "From an issue" takes no description |
| a flow that takes a link > refuses a description just the same when it is the default flow and none is named | server/developers/flows/what-work-is-given-as | The default flow refuses it just the same when no flow is named |
| a flow that names no input > takes work described in words | server/developers/flows/what-work-is-given-as | "Chore" takes a description |
| a flow that names no input > refuses a link | server/developers/flows/what-work-is-given-as | "Chore" takes no link |
| a flow that says `input: issue`, as flows did before > takes a link, whichever it is | server/developers/flows/what-work-is-given-as | "Triage" takes a link, be it of a Jira ticket |

## e2e/test/api/flow-repositories.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the repositories a flow is for > are the ones it names, and every one when it names none | server/developers/flows/names-of-repositories | T-Flow says of each flow which repositories it is for, and of one that names none, nothing |
| the repositories a flow is for > no name in the list makes the file invalid, and the problem says what to write | server/developers/flows/names-of-repositories | The names are a list, with one at least: a list of none is a problem |
| the repositories a flow is for > a name that is not in a list makes the file invalid, and the problem says what to write | server/developers/flows/names-of-repositories | The names are a list, with one at least: a name without a list is a problem |
| the repositories a flow is for > an address in place of a name makes the file invalid, and the problem says what to write | server/developers/flows/names-of-repositories | Addresses, paths and numbers are none: each is a problem that says where it is and what to write |
| a flow that names its repositories > is followed by work in the one it names, as switchyard | server/developers/flows/flows-for-some-repositories | Work follows a flow that names its repository as "switchyard" |
| a flow that names its repositories > is followed by work in the one it names, as quietloop/switchyard | server/developers/flows/flows-for-some-repositories | Work follows a flow that names its repository as "quietloop/switchyard" |
| a flow that names its repositories > is followed by work in the one it names, as QuietLoop/Switchyard | server/developers/flows/flows-for-some-repositories | Work follows a flow that names its repository as "QuietLoop/Switchyard" |
| a flow that names its repositories > is refused for work in any other, with what it is for, and nothing is made | server/developers/flows/flows-for-some-repositories | Work on a flow for another repository is refused, and nothing is made of it |
| a flow that names its repositories > is not for a repository that has only a part of the name, or another owner | server/developers/flows/flows-for-some-repositories | Work on a flow for a part of its name is refused, and nothing is made of it |
|  | server/developers/flows/flows-for-some-repositories | Work on a flow for the switchyard of somebody is refused, and nothing is made of it |
| the flow that work follows when it names none > is the default, where that is for the repository | server/developers/flows/flows-for-some-repositories | It follows the default, where that is for it |
| the flow that work follows when it names none > is else the first in the file that is for the repository | server/developers/flows/flows-for-some-repositories | It follows else the first that is, in the file |
| the flow that work follows when it names none > is none where no flow is for the repository: work is refused, and start says so | server/developers/flows/flows-for-some-repositories | Where no flow is for the repository, work is refused |
|  | server/developers/flows/flows-for-some-repositories | T-Flow says so as it starts there |
| two repositories on the board > have flows and a default of their own, out of the one file | server/developers/flows/flows-for-some-repositories | Work in "\<repository>" that names no flow follows "\<flow>" |
|  | server/developers/flows/flows-for-some-repositories | The flow of one is refused in the other |
| a flow that Claude writes > names a repository only when you say so: Claude is told how, and which one you are in | server/agents/flows/repositories-told-to-claude | How a flow names repositories, only when to do so, and which one the human is in |
| a flow that Claude writes > is told of the repository you ask from, where there are several | server/agents/flows/repositories-told-to-claude | Where there are several, Claude is told of that one |
| a flow that Claude writes > keeps the repositories it names, in the draft and in the file | server/developers/flows/adding-to-the-file | The draft says so before it is added |
|  | server/developers/flows/adding-to-the-file | So does the flow, once it is added |

## e2e/test/api/flow-repositories-later.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| work goes on with its flow when that is for another repository from then on | server/developers/flows/flows-for-some-repositories | New work is refused by a flow that is for another repository from then on |
|  | server/developers/flows/flows-for-some-repositories | Work that is on it goes on to its end, through a restart and a request for changes |
| a repository that is not trusted yet is not named to Claude: somebody else may have chosen the name | server/agents/flows/repositories-told-to-claude | One that the human does not trust yet is not named: somebody else may have chosen its name |
|  | server/agents/flows/repositories-told-to-claude | Where there are several, Claude is told of that one |

## e2e/test/ui/flows.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the Flows view > is reached from the top bar | web/developers/flows/the-flows-view | It is reached from the top bar |
| the Flows view > lists every configured flow, in the order of the file, and marks the default | web/developers/flows/the-flows-view | They are in the order of the file, and the default one is marked |
| the Flows view > sums up each flow’s shape and says what it is for | web/developers/flows/a-flow-drawn | Its shape is summed up in a line |
|  | web/developers/flows/a-flow-drawn | One of seven stages is drawn whole |
|  | web/developers/flows/the-flows-view | Of "\<flow>" it says what it is for, and what its work is given as |
| the Flows view > says how much work is on each flow now | web/developers/flows/the-flows-view | It says how much work is on each flow now, and does not count what is finished |
| a flow, drawn > as a timeline of its stages and steps, with who does each | web/developers/flows/a-flow-drawn | The drawing has its stages, and its steps with who does each |
| a flow, drawn > with a legend for the two shapes | web/developers/flows/a-flow-drawn | A legend says which of the two shapes is whose |
| a flow, drawn > a seven-stage flow is drawn whole | web/developers/flows/a-flow-drawn | One of seven stages is drawn whole |
| a flow, tabled > has a row for each step: its stage, who does it, and what the agent is told | web/developers/flows/a-flow-drawn | The table has what the agent is told at each step, or what the human judges |
| a flow, tabled > a gate’s row says what the human judges and where changes return | web/developers/flows/a-flow-drawn | The table has what the agent is told at each step, or what the human judges |
| a flow, tabled > a step that never goes back says so | web/developers/flows/a-flow-drawn | The table has what the agent is told at each step, or what the human judges |
| a flow, tabled > a gate with a stage of its own names it | web/developers/flows/a-flow-drawn | The row of the gate "\<gate>" says "\<where>" |
| a flow, tabled > sums up where changes return, in a line | web/developers/flows/a-flow-drawn | Where every gate sends work back to one stage, a line says so |
| the flows file > is named, with how to change a flow | web/developers/flows/the-flows-file | It names the file, and says how many flows it has and how to change one |
| the flows file > Copy path copies where it is on disk | web/developers/flows/the-flows-file | "Copy path" copies where the file is on the disk |
| the flows file > a saved change shows without a reload | web/developers/flows/the-flows-file | A change is there as soon as it is saved |
| the flows file > a saved file that is not valid is told, and the last valid flows stay | web/developers/flows/the-flows-file | A file that is not valid is told of, and the last valid flows stay |

## e2e/test/ui/flow-input.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a flow that takes a link > asks for the link, and has no box to describe the work in | web/developers/flows/what-the-form-asks-for | A flow that takes a link asks for the link, ready to be typed in |
| a flow that takes a link > starts the work from it | web/developers/flows/what-the-form-asks-for | From a link |
| a flow that takes a description > asks for the description, and has no box for a link | web/developers/flows/what-the-form-asks-for | "One-off task" takes a description, and asks for that |
| a flow that takes a description > starts the work as described, on that flow | web/developers/flows/what-the-form-asks-for | As it was described, on the flow that was picked |
| a flow that names no input > asks for a description | web/developers/flows/what-the-form-asks-for | "Chore" takes a description, and asks for that |
| the form > has no tabs to pick between a link and a description: the flow decides | web/developers/flows/what-the-form-asks-for | There is no button to pick between a link and a description |
| the form > says what each flow takes, where the flow is picked | web/developers/flows/what-the-form-asks-for | Each flow says what it takes, where it is picked |
| changing the flow in the form > keeps what was typed, for when its flow is picked again | web/developers/flows/what-the-form-asks-for | It is there again when its flow is picked again |
| changing the flow in the form > Start work goes by the box in view, not by one filled in before | web/developers/flows/what-the-form-asks-for | Work cannot start while the box in view is empty |
| the Flows view > says what each flow takes | web/developers/flows/the-flows-view | Of "\<flow>" it says what it is for, and what its work is given as |

## e2e/test/ui/flow-repositories.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the Flows view > shows every flow, and which repositories it is for when it names any | web/developers/flows/flows-for-some-repositories | It names the repositories of a flow that is for some alone |
| the Flows view > says when T-Flow knows no repository of a name, which may be misspelled or still to come | web/developers/flows/flows-for-some-repositories | It says when T-Flow knows no repository of a name: it may be misspelled, or still to come |
| the Add work form > offers the flows for the repository, with the first of them picked if the default is not | web/developers/flows/flows-for-some-repositories | The first of them is picked where the default is not for the repository |
| the Add work form > offers others when you pick another repository, and work follows the one shown | web/developers/flows/flows-for-some-repositories | Another repository has others |
|  | web/developers/flows/flows-for-some-repositories | The work follows the flow that is shown, in the repository that was picked |
| the Add work form > says so when no flow is for the repository you pick, and starts nothing | web/developers/flows/flows-for-some-repositories | The Add work form says so of the repository that is picked |
| the empty board > draws the flow that work here would follow | web/developers/flows/flows-for-some-repositories | The empty board draws the flow that work here would follow |
| the empty board > says that no flow is for this repository, and offers to add one, as when there is none at all | web/developers/flows/flows-for-some-repositories | The empty board says so, and offers to add one, as when there is none at all |
| a flow that Claude wrote for one repository > says so before it is added | web/developers/flows/flows-for-some-repositories | A flow that Claude wrote for one repository says so before it is added |

## e2e/test/ui/no-flows.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the board of a repository with no flows yet > says that there are none, what a flow is, and offers to add one | web/developers/flows/no-flows-yet | It says that there are none, and what a flow is |
| the board of a repository with no flows yet > does not say how to begin work yet: there is no flow to draw | web/developers/flows/no-flows-yet | It does not say how to begin work, since there is no flow for it to follow |
| the board of a repository with no flows yet > still shows the checks made at start-up | web/developers/flows/no-flows-yet | The checks made at start-up are there all the same |
| the board of a repository with no flows yet > Add work is off, by its button and by its key, and says that a flow comes first | web/developers/flows/no-flows-yet | "Add work" is off, and says that a flow comes first |
|  | web/developers/flows/no-flows-yet | The key for "Add work" does nothing either |
| the board of a repository with no flows yet > its button opens the Add a flow form | web/developers/flows/no-flows-yet | Its button opens the Add a flow form, ready to be typed in |
| the board of a repository with no flows yet > once a flow is added, says how to begin, with that flow drawn as the default | web/developers/flows/no-flows-yet | Once a flow is added, it says how to begin, with that flow as the default |
| the board of a repository with no flows yet > a flows file written by hand shows without a reload | web/developers/flows/no-flows-yet | A flows file that is written by hand is there without a reload |
| the Flows view of a repository with no flows yet > says that there are none, and that describing one adds it | web/developers/flows/no-flows-yet | It says that there are none, and that describing one adds it |
| the Flows view of a repository with no flows yet > names the flows file, and says when it is written | web/developers/flows/no-flows-yet | It names the flows file, and says when that is written |
| the Flows view of a repository with no flows yet > shows the first flow as soon as it is added | web/developers/flows/no-flows-yet | The first flow is there as soon as it is added |

## packages/server/test/flows/flow-course.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| moving through a flow > its steps are in the order of its stages | server/developers/flows/the-way-through-a-flow | The steps are taken stage by stage, in the order of each |
| moving through a flow > the step after one is the next of its stage, then the first of the next stage | server/developers/flows/the-way-through-a-flow | After "\<step>" comes "\<next>": \<why> |
| moving through a flow > nothing comes after the last step | server/developers/flows/the-way-through-a-flow | Nothing comes after the last step |
| moving through a flow > a request for changes leads to the first step of the stage the gate names | server/developers/flows/the-way-through-a-flow | A request for changes leads to the first step of the stage that the gate names |
| moving through a flow > a step that never goes back leads nowhere | server/developers/flows/the-way-through-a-flow | No request for changes leads anywhere from \<where> |

## packages/server/test/flows/flow-is-for.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a flow and a repository > go together when the flow names it whole, or by the last part, in any case | server/developers/flows/names-of-repositories | "\<named>" names quietloop/switchyard |
| a flow and a repository > do not when it names a part of the name, another owner, or more than there is | server/developers/flows/names-of-repositories | "\<named>" does not name quietloop/switchyard: it is \<what> |
|  | server/developers/flows/names-of-repositories | A repository with no remote goes by the name of its folder: "\<named>" names \<which> |
| a flow and a repository > always do when it names none | server/developers/flows/names-of-repositories | A flow that names none is for every repository |
| a flow and a repository > are compared by their letters, however a disk writes these | server/developers/flows/names-of-repositories | A name is compared by its letters, however a disk writes them |
| the repositories a flow may name > are names as GitHub gives them, and as folders have them | server/developers/flows/names-of-repositories | These are names |
| the repositories a flow may name > are no addresses, paths or numbers: the problem says where, and what to write | server/developers/flows/names-of-repositories | Addresses, paths and numbers are none: each is a problem that says where it is and what to write |
| work that was added before flows named repositories follows one that is for every one | server/developers/flows/names-of-repositories | So is the flow of work that was added before a flow could name any |

## packages/server/test/flows/flows-file.integration.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a link that leads nowhere in the place of the file > is a problem, and not taken for having no flows | server/developers/flows/files-that-are-not-valid | A link that leads nowhere, in the place of the file |
| writing a flow into the file > leaves nothing else in the folder, and the file as open to others as it was | server/developers/flows/adding-to-the-file | The file stays as open to others as it was, and nothing is left beside it |
| writing a flow into the file > replaces a link that stands in its place, and writes nothing where it leads | server/developers/flows/adding-to-the-file | A link in the place of the file is replaced, and what it leads to stays as it was |
| writing a flow into the file > goes after the others when its id is a number, and does not become the default | server/developers/flows/adding-to-the-file | A flow whose id is a number goes after the others too, and does not become the default |
| writing a flow into the file > two that come at once are both there | server/developers/flows/adding-to-the-file | Two that are added in the same moment are both there |
| a file that is there and cannot be read > is a problem, and not a repository with no flows | server/developers/flows/editing-the-file | A file that cannot be read is no file without flows |
| the flows that one repository had for itself > come along whatever their ids are, a number too | server/developers/flows/flows-that-come-along | They come along whatever their ids are, a number too |
| the flows that one repository had for itself > are told one by one where they cannot be written: nothing here throws | server/developers/flows/flows-that-come-along | Each flow that cannot be written is reported, and the human's file stays as it was |
| the flows that one repository had for itself > are for it from then on, whatever it is called: T-Flow takes the names it gives itself | server/developers/flows/flows-that-come-along | Whatever the repository is called: \<what> |
|  | server/developers/flows/flows-that-come-along | So they are when its name has 360 characters |

## packages/server/test/flows/flows-reader.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| a valid flows file > one flow with one stage and one step is enough | server/developers/flows/what-a-file-holds | One stage with one step is enough, and gets its ids from the names |
| a valid flows file > a stage and a step with no id get one from their name | server/developers/flows/what-a-file-holds | One stage with one step is enough, and gets its ids from the names |
| a valid flows file > a gate returns to its own stage, else to its flow’s, else to the first stage | server/developers/flows/where-changes-return-to | To the stage that the gate names, or else the one of its flow. "none" never sends it back |
|  | server/developers/flows/where-changes-return-to | To the first stage of the flow, where neither names one |
| a valid flows file > a flow takes the input it names, and a description when it names none | server/developers/flows/what-work-is-given-as | A flow takes a link or a description, and a description when it does not say |
| a valid flows file > an input of the time when a GitHub issue was the only link is a link | server/developers/flows/what-work-is-given-as | A flow takes a link or a description, and a description when it does not say |
| a valid flows file > an input that is neither a link nor a description is a problem, named where it is | server/developers/flows/what-work-is-given-as | Any other word is a problem, which names the two that a flow can take |
| a valid flows file > the first flow is the default unless another is marked | server/developers/flows/what-a-file-holds | The default is \<which> |
| the flows of a file > are in the order they are written in, though the id of one is a number | server/developers/flows/what-a-file-holds | They are in that order though the id of one is a number |
| a flows file with no flows > an empty file is valid, and holds none | server/developers/flows/no-flows | T-Flow starts just the same on an empty file |
| a flows file with no flows > one with only comments is valid, and holds none | server/developers/flows/no-flows | T-Flow starts just the same on a file with only a comment |
| a flows file with no flows > one that says so is valid, and holds none | server/developers/flows/no-flows | T-Flow starts just the same on a file that says it has none |
| a flows file with no flows > one with nothing after the word is valid, and holds none | server/developers/flows/no-flows | T-Flow starts just the same on a file with nothing after "flows" |
| a flows file that is not valid > is told as not valid YAML when it does not parse | server/developers/flows/files-that-are-not-valid | A file that is not YAML |
| a flows file that is not valid > names each problem by where it is in the file | server/developers/flows/files-that-are-not-valid | Several steps that are not valid |
| a flows file that is not valid > names every problem at once, of its shape and of its rules | server/developers/flows/files-that-are-not-valid | What a flow lacks, and a rule that it breaks |
| a flows file that is not valid > refuses a gate that would send work forward | server/developers/flows/flows-that-are-not-valid | Changes that return to a stage after the gate, which \<who> names |
| a flows file that is not valid > refuses two stages that come to the same id | server/developers/flows/flows-that-are-not-valid | Two stages with one id: \<how> |
| a flows file that is not valid > says so when what it holds is not under the word flows | server/developers/flows/files-that-are-not-valid | A file that does not have its flows under the word "flows" |
