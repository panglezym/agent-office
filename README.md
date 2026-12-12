# Agent Office

Run a small reporting team locally. Follow each handoff, correct a faulty input and see which steps have to run again.

**[Live demo](https://panglezym.github.io/agent-office/)** · [Download offline](https://github.com/panglezym/agent-office/releases/download/v0.1.1/agent-office.html) · [Input example](examples/brief.json)

![A reviewer finds a refund discrepancy and holds the report](docs/preview.png)

## Follow a correction

The fictional brief uses five November orders from [Ask My Data v0.1.0](https://github.com/panglezym/ask-my-data/blob/v0.1.0/examples/orders.csv#L6-L10). The reported refund amount was deliberately set to $700. The rows sum to $2,500. The target is a separate scenario assumption.

1. Open **Inspect 5 source orders**. The team flags the discrepancy and withholds the draft.
2. Choose **Use $2,500 and rerun**. Four steps run again. Four retain their earlier outputs. The final memo reports $17,300 in net sales, $700 below the $18,000 target.
3. Choose **Edit inputs** and set the target to 17000. Only planning and writing run again. Select an earlier run to compare handoffs or replay the steps.
4. Download the trace for any run. Import it into [Agent Autopsy](https://panglezym.github.io/agent-autopsy/) and compare it with the next run. **History** saves every brief in the session for replay here.

## Execution model

| Role | Responsibility |
| --- | --- |
| Lead | Capture the requested deliverable. |
| Research | Read reference orders and independently check both submitted amounts. |
| Planning | Supply the target from the brief. |
| Analyst | Compute net sales from the submitted amounts. |
| Reviewer | Check both components and the net amount. Equal and opposite mistakes still block delivery. |
| Writer | Produce a local text draft only after the review clears. |

The [engine](web/engine.js) has an ordered dependency graph. Each step declares its input fields and parent steps. A revision executes a step when a declared field changes or a parent reruns. Unaffected outputs retain object identity. The engine freezes each run. Imported histories contain inputs and are recomputed from scratch. They provide reproducibility, not authentication.

The browser uses deterministic roles. It makes no model calls and never sends a draft. It cannot establish whether the supplied ledger is authentic or complete. JSON downloads can contain your source references and amounts. Use sanitized data and save history before closing the tab. Imports support up to 1 MiB, 1,000 rows per brief and 40 revisions within that size limit.

## Local CLI and model adapters

Use Node.js 24+ with no packages. Commands write Agent Autopsy JSON to standard output and execution counts to standard error. Exit status 0 means cleared, 2 means held and 1 means invalid input or a failed adapter.

~~~sh
node cli.js examples/brief.json > held.json
node cli.js examples/brief.json --revise examples/corrected.json > cleared.json
node cli.js examples/brief.json --extract examples/worker.js > checked.json
node cli.js office-history.json --history > latest.json
~~~

The optional extractor is a trusted Node program selected on the command line. It receives a JSON task and order rows on standard input and must return a JSON object with integer paid and refund fields on standard output. The included [worker](examples/worker.js) is a deterministic integration fixture. You can supply a model adapter with the same interface. A proposed extraction still passes through the reviewer.

An adapter runs with your local permissions, inherits the process environment and may access the network. Only run trusted code and data you are authorized to process. Briefs and histories cannot specify an executable. The browser never launches a process.

Run `node --test tests/*.test.js` to check invalidation, validation, history and CLI behavior. Run `python3 -B tools/build.py` with Python 3.9+ to regenerate the offline page.

## License

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Commercial use requires separate permission from [panglezym](https://github.com/panglezym). [Request a commercial license](https://github.com/panglezym/agent-office/issues/new?title=Commercial%20license%20inquiry) with a brief, non-confidential description of the intended use.

## More from the same author

[Inspect a failed run](https://panglezym.github.io/agent-autopsy/) · [Follow @panglezym on GitHub](https://github.com/panglezym)
