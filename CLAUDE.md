# CLAUDE.md

## Rules

- Do not create commits, push, or open pull requests unless explicitly instructed.
- Do not report why a commit, push, or pull request was not created.
- Report the result of a type check only when it fails.
- Report only what was changed. Do not add unnecessary reporting.

## Error rules

`AppError` is defined in `packages/contract/src/errors.ts`. Derived errors are managed only in `packages/contract/src/derived-errors.ts`.

### Error codes

Never assign an error code directly. `encodeErrorCode` computes it from three parts:

`(fatal << 18) ^ (status << 8) ^ kind`

| Part     | Bits | Meaning                              |
| -------- | ---- | ------------------------------------ |
| `fatal`  | 18   | `1` for a fatal error, otherwise `0` |
| `status` | 8-17 | The underlying HTTP status code      |
| `kind`   | 0-7  | The derived error number, from 0     |

### Adding an error

1. Add a subclass of `AppError` that sets the static `kind` and `status`, plus `fatal` or `loggable` when they differ from the defaults, and list it in `toAppError`. Take the next `kind` number. It is part of the error code sent to clients, so never change or reuse one.
2. If the UI shows a message for it, add it to `errors.codes` in both `en` and `ja` under `apps/frontend/src/i18n/locales`, keyed by the error code in hexadecimal.
