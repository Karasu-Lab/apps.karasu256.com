# CLAUDE.md

## Rules

- Do not create commits, push, or open pull requests unless explicitly instructed.
- Do not report why a commit, push, or pull request was not created.

## Error rules

Errors are defined in `packages/contract/src/errors.ts`.

### Error codes

Never assign an error code directly. `encodeErrorCode` computes it from three parts:

`(fatal << 18) ^ (status << 8) ^ kind`

| Part     | Bits | Meaning                                 |
| -------- | ---- | --------------------------------------- |
| `fatal`  | 18   | `1` for a fatal error, otherwise `0`    |
| `status` | 8-17 | The underlying HTTP status code         |
| `kind`   | 0-7  | The error kind, numbered by `ErrorKind` |

### Adding an error

1. Append the kind to the end of `ErrorKind`. Kinds are numbered sequentially from 0 and are part of the error code sent to clients, so never reorder, insert, or remove them.
2. Add a subclass of `AppError` that passes its definition object to the constructor, and list it in `toAppError`.
3. If the UI shows a message for it, add it to `errors.codes` in both `en` and `ja` under `apps/frontend/src/i18n/locales`, keyed by the error code in hexadecimal.
