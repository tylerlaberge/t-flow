# Adding a flow

Which scenario covers each test of the flow that the human describes and Claude writes, and of the form for
it. A test that several scenarios cover has a row for each.

## e2e/test/api/add-flow.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| describing a flow > answers with the flow Claude wrote from it, read as a flow of the file is | server/developers/adding-a-flow/describing-a-flow | The draft says what the flow is called, what it is for and what it takes |
|  | server/developers/adding-a-flow/describing-a-flow | The draft has the stages and steps, and says who does each |
| describing a flow > the draft carries what the agent is told at each step, and where changes return | server/developers/adding-a-flow/describing-a-flow | The draft says what the agent is told at each step, and where changes return |
| describing a flow > the draft is also the flow as it would be written in the file | server/developers/adding-a-flow/describing-a-flow | The draft is also written out, as it would stand in the flows file |
| describing a flow > says what the flow takes, and a flow that names nothing takes a description | server/developers/adding-a-flow/describing-a-flow | A flow that says "input: link" takes a link |
|  | server/developers/adding-a-flow/describing-a-flow | A flow that names no input takes a description |
| describing a flow > waits for Claude, and is answered when Claude is | server/developers/adding-a-flow/describing-a-flow | The draft is there when Claude has written it |
| describing a flow > saves nothing: a draft is not a flow yet | server/developers/adding-a-flow/describing-a-flow | A draft is not a flow yet: nothing is saved |
| what Claude is asked > is the description, word for word | server/agents/adding-a-flow/what-claude-is-told | The description, word for word |
| what Claude is asked > comes with the format of a flow, so that Claude needs to know nothing else | server/agents/adding-a-flow/what-claude-is-told | How a flow is written, so that Claude needs to know nothing else |
| what Claude is asked > names the flows there are already, so that the new one is told apart | server/agents/adding-a-flow/what-claude-is-told | The flows there are already, so that the new one is told apart |
| an answer of Claude’s that is not a flow T-Flow can run > goes back to Claude with every problem and where it is, and the next answer is the draft | server/developers/adding-a-flow/flows-that-cannot-run | Claude is told every problem and where it is, and its next answer is the draft |
| an answer of Claude’s that is not a flow T-Flow can run > so does one that is not YAML | server/developers/adding-a-flow/flows-that-cannot-run | Claude writes again after text that is not YAML |
| an answer of Claude’s that is not a flow T-Flow can run > so does one that breaks a rule of flows | server/developers/adding-a-flow/flows-that-cannot-run | Claude writes again after a flow that sends changes to a stage it does not have |
| an answer of Claude’s that is not a flow T-Flow can run > so does one that holds two flows where one was asked for | server/developers/adding-a-flow/flows-that-cannot-run | Claude writes again after two flows |
| an answer of Claude’s that is not a flow T-Flow can run > an answer with words around the flow is read for the flow alone | server/developers/adding-a-flow/flows-that-cannot-run | An answer with words around the flow is read for the flow alone |
| an answer of Claude’s that is not a flow T-Flow can run > Claude is asked three times at most, and then the refusal tells the last problems | server/developers/adding-a-flow/flows-that-cannot-run | Claude is asked three times at most, and then the human is told what was wrong last |
| when Claude cannot be asked > the refusal says why, and Claude is not asked again | server/developers/adding-a-flow/describing-a-flow | When Claude cannot be asked, the human is told why, and Claude is not asked again |
| when Claude cannot be asked > a caller that goes away is not waited for | server/developers/adding-a-flow/describing-a-flow | Claude is not kept at it for a human who has gone away |
| a description > with nothing in it is refused, and Claude is not asked | server/developers/adding-a-flow/describing-a-flow | A description with nothing in it is refused, and Claude is not asked |
| a description > of spaces alone is refused, and Claude is not asked | server/developers/adding-a-flow/describing-a-flow | A description of spaces alone is refused, and Claude is not asked |
| a description > longer than 4,000 characters is refused, and Claude is not asked | server/developers/adding-a-flow/describing-a-flow | A description longer than 4,000 characters is refused, and Claude is not asked |
| a description > of 4,000 characters is taken | server/developers/adding-a-flow/describing-a-flow | A description of 4,000 characters is taken |
| changing a draft > has Claude write it again, told the draft and what to change in it | server/developers/adding-a-flow/changing-a-draft | Claude writes the flow again, and the draft is the new one |
|  | server/agents/adding-a-flow/what-claude-is-told | For a change, the description, the draft as it is and what to change in it |
| changing a draft > is refused with nothing to change, and Claude is not asked | server/developers/adding-a-flow/changing-a-draft | A change with nothing in it is refused, and Claude is not asked again |
| adding a draft > puts the flow in the file, after the flows that are there | server/developers/adding-a-flow/adding-a-draft | The new flow is the last, and the default stays the default |
| adding a draft > keeps every word the file had, its comments too | server/developers/adding-a-flow/adding-a-draft | Everything that the file said stays, a comment too |
| adding a draft > work can follow the flow at once, and its agent is told the first step | server/developers/adding-a-flow/adding-a-draft | Work can follow it, and its agent is told the first step |
| adding a draft > tells whoever listens, as a saved file does | server/developers/adding-a-flow/adding-a-draft | The app is told, as when the file is saved by hand |
| adding a draft > gives the flow an id from its name, and another when that one is taken | server/developers/adding-a-flow/adding-a-draft | The new flow is the last, and the default stays the default |
|  | server/developers/adding-a-flow/adding-a-draft | A second flow of the same name gets an id of its own |
| adding a draft > never takes the default from the flow that has it, whatever Claude wrote | server/developers/adding-a-flow/adding-a-draft | It never takes the default from the flow that has it, whatever Claude wrote |
| adding a draft > survives a restart, being in the file | server/developers/adding-a-flow/adding-a-draft | It is still there after a restart |
| what cannot be added > a flow T-Flow cannot run is refused with what is wrong, and the file is as it was | server/developers/adding-a-flow/adding-a-draft | It is refused to add a flow whose stage has no steps |
| what cannot be added > what is not YAML is refused with what is wrong, and the file is as it was | server/developers/adding-a-flow/adding-a-draft | It is refused to add text that is not YAML |
| what cannot be added > two flows at once is refused with what is wrong, and the file is as it was | server/developers/adding-a-flow/adding-a-draft | It is refused to add two flows |
| what cannot be added > nothing is added while the flows file is not valid: it is to be put right first | server/developers/adding-a-flow/adding-a-draft | Nothing is added while the flows file is not valid: it is to be put right first |
| the first flow of all > makes the flows file, with how a flow is written above it | server/developers/adding-a-flow/the-first-flow | It makes the flows file, with how a flow is written above it |
| the first flow of all > is the default, being the only one | server/developers/adding-a-flow/the-first-flow | It is the default, being the only one |
| the first flow of all > lets work be added, which follows it | server/developers/adding-a-flow/the-first-flow | Work can be added, and follows it |
| the first flow of all > Claude is told that there are no flows yet | server/agents/adding-a-flow/what-claude-is-told | That there are no flows yet, when there are none |
| in a repository that is not trusted yet > Claude is asked for nothing, and nothing is added | server/developers/adding-a-flow/who-may-add-a-flow | In a repository that is not trusted yet, \<what> is refused |
| a caller without the key > gets no draft and adds no flow | server/developers/adding-a-flow/who-may-add-a-flow | Without the key, \<what> is refused |
|  | server/developers/adding-a-flow/who-may-add-a-flow | Without the key, nobody can answer in the place of Claude, as only the tests of T-Flow do |

## e2e/test/ui/add-flow.e2e.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| opening the form > from the Flows view, with the box ready to type in | web/developers/adding-a-flow/opening-the-form | The box has the focus, and the form says what to write in it |
| opening the form > Cancel, Close and Escape each shut it, and Claude is asked nothing | web/developers/adding-a-flow/opening-the-form | The button "\<button>" shuts it, and Claude is asked for nothing |
|  | web/developers/adding-a-flow/opening-the-form | The key Escape shuts it, and Claude is asked for nothing |
| opening the form > Write the flow is off until something is described | web/developers/adding-a-flow/describing-a-flow | It is off while the box is empty |
|  | web/developers/adding-a-flow/describing-a-flow | It is on once something is described |
| the examples > are a flow for a GitHub issue and one for a one-off task | web/developers/adding-a-flow/describing-a-flow | One is for a GitHub issue, and one for a one-off task |
| the examples > one puts its description in the box, to send as it is or to change first | web/developers/adding-a-flow/describing-a-flow | The example "GitHub issue" fills the box, to send as it is or to change first |
| the examples > the other describes a task in words, with one look at the end | web/developers/adding-a-flow/describing-a-flow | The example "One-off task" fills the box, to send as it is or to change first |
| the examples > Claude is asked what the box says, the example’s words and what was typed after them | web/developers/adding-a-flow/describing-a-flow | An example, and what the human typed after it |
| while Claude writes > the form says so, holds the description still, and offers nothing to add | web/developers/adding-a-flow/describing-a-flow | It says so, holds the description still and has nothing to add |
| while Claude writes > Cancel leaves the form, Claude is not waited for, and no flow is added | web/developers/adding-a-flow/describing-a-flow | Cancel leaves it, and Claude is not kept at a flow that nobody waits for |
| the flow Claude wrote > is shown with its name, what it is for and what it takes | web/developers/adding-a-flow/the-flow-claude-wrote | It says what the flow is for, what it takes, and its shape in a line |
| the flow Claude wrote > sums up its shape in a line | web/developers/adding-a-flow/the-flow-claude-wrote | It says what the flow is for, what it takes, and its shape in a line |
| the flow Claude wrote > is drawn as a timeline of its stages and steps, with who does each | web/developers/adding-a-flow/the-flow-claude-wrote | Its stages and steps are drawn as a timeline, with who does each |
| the flow Claude wrote > is tabled, with what the agent is told at each step and where changes return | web/developers/adding-a-flow/the-flow-claude-wrote | A table has what the agent is told at each step, and where changes return |
| the flow Claude wrote > is not a flow yet: leaving the form adds nothing | web/developers/adding-a-flow/adding-the-flow | Leaving the form adds nothing |
| the flow Claude wrote > Add flow puts it in the file, shuts the form and shows it among the flows | web/developers/adding-a-flow/adding-the-flow | The form shuts, and the flow is on the Flows view and in the flows file |
| the flow Claude wrote > the new flow can be picked for work at once | web/developers/adding-a-flow/adding-the-flow | It can be picked for work at once |
| the flow Claude wrote > Add flow says so when the flows file is not valid, and keeps the draft | web/developers/adding-a-flow/adding-the-flow | The form says so when it is not, and keeps the flow |
| What to change > Rewrite it is off with nothing to change | web/developers/adding-a-flow/changing-the-flow | "Rewrite it" is off with nothing to change |
|  | web/developers/adding-a-flow/changing-the-flow | "Rewrite it" is on once a change is typed |
| What to change > has Claude write the flow again, and shows the new one in place of the old | web/developers/adding-a-flow/changing-the-flow | The new flow is shown in place of the old, and the box is empty again |
|  | web/developers/adding-a-flow/changing-the-flow | The form says that Claude is writing, and both buttons are off |
| What to change > Claude is told the flow as it stands, and the change | web/developers/adding-a-flow/changing-the-flow | Claude is told the flow as it stands, and the change |
| What to change > Add flow then adds the flow as it was last written | web/developers/adding-a-flow/adding-the-flow | After a change it is the flow as Claude wrote it last |
| What to change > a rewrite that fails keeps the flow there was | web/developers/adding-a-flow/changing-the-flow | A rewrite that fails keeps the flow there was, and what to change in it |
| What to change > Start over goes back to the description, as it was written | web/developers/adding-a-flow/changing-the-flow | "Start over" goes back to the description, as it was written |
| when it goes wrong > Claude cannot be asked: the form says why, and keeps the description to try again | web/developers/adding-a-flow/when-it-goes-wrong | Claude cannot be asked |
| when it goes wrong > Claude writes no flow T-Flow can run: the form says so, with what was wrong | web/developers/adding-a-flow/when-it-goes-wrong | Claude writes no flow that T-Flow can run, and the form names what was wrong with the last |
| when it goes wrong > trying again asks Claude anew, and the problem goes away | web/developers/adding-a-flow/when-it-goes-wrong | Trying again asks Claude anew, and the problem goes away |
| the form, opened again > starts empty: a draft that was left is gone | web/developers/adding-a-flow/opening-the-form | A draft that was left is gone when the form is opened again |

## packages/server/test/flows/flow-answer.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the flow in an answer of Claude’s > is the whole answer when it is the YAML alone | server/maintainers/adding-a-flow/the-flow-in-an-answer | An answer that is the YAML alone is the flow |
| the flow in an answer of Claude’s > is what a block of code holds, whatever is said around it | server/maintainers/adding-a-flow/the-flow-in-an-answer | The flow is what a block of code holds, whatever is said around it |
| the flow in an answer of Claude’s > is the block that holds flows, when another comes first | server/maintainers/adding-a-flow/the-flow-in-an-answer | Of several blocks of code, the flow is the one that holds flows |
| the flow in an answer of Claude’s > keeps a block of code that stands inside a step’s guidance | server/maintainers/adding-a-flow/the-flow-in-an-answer | A block of code inside what the agent is told at a step stays in the flow |
| the flow in an answer of Claude’s > begins at the word flows when there are words before it and no block | server/maintainers/adding-a-flow/the-flow-in-an-answer | With words before it and no block of code, the flow begins at the word "flows" |
| the flow in an answer of Claude’s > is the whole answer when nothing in it looks like a flow | server/maintainers/adding-a-flow/the-flow-in-an-answer | An answer with nothing in it that looks like a flow is taken whole |

## packages/server/test/flows/flow-request.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| what Claude is told of flows > names no agent and no skill of T-Flow’s: there is none for a step to use | server/agents/adding-a-flow/what-claude-is-told | No agent and no skill of T-Flow's is named: there is none for a step to use |
| what Claude is told of flows > shows no flow with a review by an agent, which not every developer wants | server/agents/adding-a-flow/what-claude-is-told | No review by an agent is shown, which not every developer wants |
| what Claude is told of flows > says which repository the person is in, in one line whatever that calls itself | server/agents/adding-a-flow/what-claude-is-told | By its name, for a flow that is to be for this repository alone |
|  | server/agents/adding-a-flow/what-claude-is-told | Nothing is said of a repository when the human is in none |
|  | server/agents/adding-a-flow/what-claude-is-told | In one short line, whatever a repository calls itself |
| what Claude is told of flows > says to name an agent or a skill only when the description does | server/agents/adding-a-flow/what-claude-is-told | A step may name an agent or a skill only when the description does |

## packages/server/test/flows/flows-text.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| putting a flow into a flows file > goes after the last flow, a line between them, and changes nothing before it | server/developers/adding-a-flow/the-place-in-the-file | There is a line between them, and nothing before it changes |
| putting a flow into a flows file > is as far in as the flows that are there | server/developers/adding-a-flow/the-place-in-the-file | It is as far in as the flows that are there |
| putting a flow into a flows file > keeps the lines of a long text, an empty one among them | server/developers/adding-a-flow/the-place-in-the-file | What the agent is told keeps its lines, an empty one among them |
| putting a flow into a flows file > stays among the flows when something else comes after them | server/developers/adding-a-flow/the-place-in-the-file | It stays among the flows when something else comes after them |
| putting a flow into a flows file > a file that does not end its last line is no trouble | server/developers/adding-a-flow/the-place-in-the-file | A file whose last line does not end is no trouble |
| putting a flow into a flows file > flows written in braces stay, and so do the comments | server/developers/adding-a-flow/the-place-in-the-file | Flows that are written in braces stay, and so do the comments |
| the first flow of a flows file > with no file, how a flow is written stands above it | server/developers/adding-a-flow/the-place-in-the-file | With no flows file, how a flow is written stands above it |
| the first flow of a flows file > with an empty file, how a flow is written stands above it | server/developers/adding-a-flow/the-place-in-the-file | With a flows file with an empty line alone, how a flow is written stands above it |
| the first flow of a flows file > with only comments, the comments that were there stay above it | server/developers/adding-a-flow/the-place-in-the-file | The human's own comments stay above it, in a file with nothing more |
| the first flow of a flows file > with flows: {}, the comments that were there stay above it | server/developers/adding-a-flow/the-place-in-the-file | The human's own comments stay above it, in a file with "flows: {}" |
| the first flow of a flows file > with nothing after the word flows, the comments that were there stay above it | server/developers/adding-a-flow/the-place-in-the-file | The human's own comments stay above it, in a file with "flows:" |

## packages/server/test/flows/lone-flow.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the id of a flow that is added > comes from its name, whatever Claude called it | server/developers/adding-a-flow/how-a-flow-is-kept | The flow "Bug fix" gets the id "bug-fix": it comes from the name |
| the id of a flow that is added > gets a number when another flow has it, and the next when that is taken too | server/developers/adding-a-flow/how-a-flow-is-kept | The flow "Bug fix" gets the id "bug-fix-2": another flow has that |
|  | server/developers/adding-a-flow/how-a-flow-is-kept | The flow "Bug fix" gets the id "bug-fix-3": others have both of those |
| the id of a flow that is added > is the one Claude gave it when its name has no letter an id may hold | server/developers/adding-a-flow/how-a-flow-is-kept | The flow "修正" gets the id "fix": the name has no letter that an id may hold |
|  | server/developers/adding-a-flow/how-a-flow-is-kept | The flow "修正" gets the id "flow": neither has one |
| a flow that one repository had for itself > names that one from then on, on a line of its own below what it is called | server/developers/adding-a-flow/flows-of-one-repository | It names its repository from then on, on a line below what it is called |
| a flow that one repository had for itself > stays as it is when it names some already | server/developers/adding-a-flow/flows-of-one-repository | One that names repositories already stays as it is |
| a flow that one repository had for itself > is told from the same flow for every repository | server/developers/adding-a-flow/flows-of-one-repository | It is not taken for the same flow for every repository |
| a draft > is the default only when it would be the first flow | server/developers/adding-a-flow/the-first-flow | It is the default, being the only one |
|  | server/developers/adding-a-flow/describing-a-flow | The draft says what the flow is called, what it is for and what it takes |
| a draft > is never written as the default, though Claude wrote it so | server/developers/adding-a-flow/the-first-flow | The file never names it as the default, though Claude wrote it so |
| a draft > is written so that reading it again gives the same flow | server/developers/adding-a-flow/how-a-flow-is-kept | Read again, it is the same draft |
|  | server/developers/adding-a-flow/adding-a-draft | What is added is the flow that the human saw |
| a draft > writes a text that is shared by two steps out twice, and not as a link between them | server/developers/adding-a-flow/how-a-flow-is-kept | What two steps share is written out twice, and not as a link between them |
| what is not one flow > no flow is refused as not being one | server/developers/adding-a-flow/how-a-flow-is-kept | A file of no flows is refused as not being one flow |
| what is not one flow > nothing at all is refused as not being one | server/developers/adding-a-flow/how-a-flow-is-kept | Nothing at all is refused as not being one flow |
| what is not one flow > only a comment is refused as not being one | server/developers/adding-a-flow/how-a-flow-is-kept | A comment alone is refused as not being one flow |

## packages/web/test/stores/add-flow/add-flow-store.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| an example > fills an empty box, and takes the place of another example | web/developers/adding-a-flow/describing-a-flow | The example "\<example>" fills the box, to send as it is or to change first |
|  | web/developers/adding-a-flow/describing-a-flow | One example takes the place of the other |
| an example > never takes the place of the human’s own words | web/developers/adding-a-flow/describing-a-flow | No example takes the place of the human's own words |
| a request that is let go of > ends when the form is shut, and an answer that still comes changes nothing | web/developers/adding-a-flow/an-answer-that-comes-too-late | The request ends when the form is shut, and an answer that still comes changes nothing |
| a request that is let go of > says nothing of its end in the form that was opened since | web/developers/adding-a-flow/an-answer-that-comes-too-late | The form that was opened since says nothing of how the request ended |
| a click beside the form > shuts it while there is nothing to lose | web/developers/adding-a-flow/opening-the-form | Before Claude is asked, it shuts |
| a click beside the form > does nothing while Claude writes, nor once there is a draft | web/developers/adding-a-flow/opening-the-form | While Claude writes, it stays |
|  | web/developers/adding-a-flow/opening-the-form | Once there is a draft, it stays, and so does the draft |
| command and Enter > ask for the flow, then add it | web/developers/adding-a-flow/describing-a-flow | Command and Enter ask as well as the button does |
|  | web/developers/adding-a-flow/adding-the-flow | Command and Enter add it as well as the button does |
| command and Enter > have it changed, and do not add it, when a change is typed | web/developers/adding-a-flow/changing-the-flow | With a change typed, Command and Enter have the flow changed, and do not add it |
| what cannot be done > asking twice at once, or adding a flow while Claude writes the next | web/developers/adding-a-flow/changing-the-flow | The form says that Claude is writing, and both buttons are off |
|  | web/developers/adding-a-flow/changing-the-flow | Command and Enter do nothing either |
| what cannot be done > anything while the server is out of reach | web/developers/adding-a-flow/when-it-goes-wrong | The form does not open |
|  | web/developers/adding-a-flow/when-it-goes-wrong | A flow that is described cannot be written |
|  | web/developers/adding-a-flow/when-it-goes-wrong | A flow that Claude wrote cannot be changed or added |
| what went wrong > is told in the server’s words, with each thing that was wrong | web/developers/adding-a-flow/when-it-goes-wrong | Claude writes no flow that T-Flow can run, and the form names what was wrong with the last |
| what went wrong > is that the server is out of reach when nothing answered | web/developers/adding-a-flow/when-it-goes-wrong | The form says so when it happens while Claude writes |

## packages/web/test/stores/add-flow/flow-examples.unit.ts

| Test | Feature | Scenario |
| --- | --- | --- |
| the examples of the Add a flow form > ask for no review by an agent: a developer who wants one says so, and brings it | web/developers/adding-a-flow/describing-a-flow | The example "\<example>" asks for no review by an agent: who wants one says so |
