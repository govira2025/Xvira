# Security Spec

## Data Invariants
- A user document must match the authenticated user's ID.
- A project document must belong to the authenticated user creating or updating it (userId matches request.auth.uid).
- `createdAt` is immutable.
- Timestamps must match server time.

## Dirty Dozen Payloads (Conceptual)
1. Unauthenticated write to /users.
2. User A writes to /users/UserB.
3. User writes to /projects with mismatched userId.
4. User updates another user's project.
5. User modifies `createdAt` during update.
6. User creates project with fake `createdAt` timestamp.
7. User creates project with extra fields (schema violation).
8. User modifies project ID variable with a huge 2MB string.
9. User updates project with a non-string `name`.
10. Unauthenticated read of /projects list.
11. Authenticated user lists all projects (without where userId == auth.uid).
12. User updates project with missing required fields (e.g. no `updatedAt`).
