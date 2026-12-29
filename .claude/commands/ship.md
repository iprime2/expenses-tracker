---
description: Run the pre-launch checklist and give a go/no-go decision with a rollback plan
---

Invoke the shipping-and-launch skill and work through its checklist yourself, in this session. Do not start reviewer
agents.

1. **Code:** tests, lint, type check and build pass. Paste the results.
2. **Security:** no secrets in the diff, input validated, auth checked on every page and action that needs it.
3. **Accessibility and performance:** keyboard use, contrast, small screens and Core Web Vitals, where the UI changed.
4. **Infrastructure:** environment variables, migrations and monitoring.
5. **Documentation:** README and changelog, where behavior changed.

Then report:

```markdown
## Ship decision: GO | NO-GO

### Blockers
- [Problem, file:line]

### Known risks
- [Risk and mitigation]

### Rollback plan
- Trigger: [what would prompt a rollback]
- Steps: [exact steps]
```

A rollback plan is required for a GO. The user decides whether to merge or deploy.
